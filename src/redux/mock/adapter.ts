import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { db } from "./db";
import { registerHandlers } from "./handlers";
import { failure, HttpError, match, success, unauthorized } from "./router";

registerHandlers();

/** Pretend the network takes a moment, so loading states are visible and tested. */
const LATENCY_MS = 150;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const parseBody = (data: unknown): Record<string, unknown> => {
  if (typeof data === "string" && data) {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
};

const respond = (config: InternalAxiosRequestConfig, status: number, body: unknown) => ({
  data: JSON.parse(JSON.stringify(body)) as unknown,
  status,
  statusText: status < 400 ? "OK" : "Error",
  headers: {},
  config,
  request: {},
});

/**
 * An axios adapter that answers requests on the device instead of over the network.
 * Same paths, same bodies, same `{ success, data }` / `{ error, errorDetails }` envelope as the real
 * backend, so axiosBaseQuery and every slice behave identically in demo mode.
 */
export const mockAdapter: AxiosAdapter = async (config) => {
  await wait(LATENCY_MS);

  const method = (config.method ?? "get").toUpperCase();
  const pathname = (config.url ?? "").split("?")[0];

  const reject = (status: number, messages: string[]) => {
    const response = respond(config, status, failure(status, messages, pathname));
    return Promise.reject(new AxiosError(messages[0], status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, {}, response));
  };

  const found = match(method, pathname);
  if (!found) return reject(404, [`Cannot ${method} ${pathname}`]);

  try {
    if (!found.route.public) {
      const token = AxiosHeaders.from(config.headers as never).get("Authorization");
      if (!token) throw unauthorized();
    }

    db.tick();
    const query = (config.params ?? {}) as Record<string, string | undefined>;
    const data = await found.route.handler({ params: found.params, query, body: parseBody(config.data) });
    return respond(config, 200, success(data ?? null));
  } catch (error) {
    if (error instanceof HttpError) return reject(error.status, error.messages);
    return reject(500, ["Something went wrong on our side. Please try again."]);
  }
};

