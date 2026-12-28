import type { ApiFailure, ApiSuccess } from "../types";
import type { Outcome } from "../../domain/types";
import { db } from "./db";

/** A failure the mock backend raises on purpose. The adapter turns it into the NestJS failure envelope. */
export class HttpError extends Error {
  constructor(
    public status: number,
    public messages: string[],
  ) {
    super(messages[0]);
  }
}

export const badRequest = (...messages: string[]) => new HttpError(400, messages);
export const notFound = (message = "We couldn't find what you were looking for.") => new HttpError(404, [message]);
export const unauthorized = () => new HttpError(401, ["Please sign in to continue."]);

export const success = <T>(data: T, message = ""): ApiSuccess<T> => ({ success: true, message, data });

export const failure = (status: number, messages: string[], path: string): ApiFailure => ({
  error: true,
  errorDetails: { statusCode: status, timestamp: new Date().toISOString(), path, message: messages.length === 1 ? messages[0] : messages },
});

/** Applies an engine result to the database, or raises the engine's message as a 400. */
export function commit<T>(outcome: Outcome<T>): T {
  if (!outcome.ok) throw badRequest(outcome.error);
  db.set(outcome.state);
  return outcome.value;
}

export type RouteContext = {
  params: Record<string, string>;
  query: Record<string, string | undefined>;
  body: Record<string, unknown>;
};

export type Handler = (ctx: RouteContext) => unknown | Promise<unknown>;

type Route = { method: string; segments: string[]; handler: Handler; public: boolean };

const routes: Route[] = [];

/** Register a handler. `path` is written with API_ROUTES, e.g. API_ROUTES.pockets.detail(":id"). */
export function route(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, handler: Handler, options: { public?: boolean } = {}) {
  routes.push({ method, segments: path.split("/").filter(Boolean), handler, public: !!options.public });
}

export function match(method: string, pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  for (const r of routes) {
    if (r.method !== method || r.segments.length !== parts.length) continue;
    const params: Record<string, string> = {};
    const ok = r.segments.every((seg, i) => {
      if (seg.startsWith(":")) {
        params[seg.slice(1)] = decodeURIComponent(parts[i]);
        return true;
      }
      return seg === parts[i];
    });
    if (ok) return { route: r, params };
  }
  return null;
}

export const str = (v: unknown) => (typeof v === "string" ? v : "");
export const int = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : 0);
