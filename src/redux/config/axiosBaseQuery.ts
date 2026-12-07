import axios, { type AxiosRequestConfig } from "axios";
import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import { isApiFailure, isApiSuccess, toApiError } from "./errors";
import { mockAdapter } from "../mock/adapter";
import type { ApiError, ApiSuccess } from "../types";

/**
 * Set EXPO_PUBLIC_API_URL to the NestJS server (e.g. https://api.pouch.app) to use a real backend.
 * Leave it unset for demo mode: requests are answered on the device by the mock backend in ../mock,
 * which speaks the same paths and the same response envelope, so nothing above this file changes.
 */
const BASE_URL = process.env.EXPO_PUBLIC_API_URL;

export const IS_MOCK_API = !BASE_URL;

export const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  ...(IS_MOCK_API ? { adapter: mockAdapter } : {}),
  // No default Content-Type — axios sets it per request.
  // JSON → application/json. FormData → multipart/form-data; boundary=...
});

export type AxiosBaseQueryArgs = {
  url: string;
  method?: AxiosRequestConfig["method"];
  data?: AxiosRequestConfig["data"];
  params?: AxiosRequestConfig["params"];
  headers?: Record<string, string | undefined>;
};

const axiosBaseQuery = (): BaseQueryFn<AxiosBaseQueryArgs, unknown, ApiError> =>
  async ({ url, method = "GET", data, params, headers }, { getState, signal }) => {
    const token = (
      getState() as { session?: { accessToken?: string | null } }
    ).session?.accessToken;

    try {
      const response = await axiosInstance.request({
        url,
        method,
        data,
        params,
        signal,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
      });

      const body: unknown = response.data;

      if (isApiFailure(body)) return { error: toApiError(body) };
      if (isApiSuccess(body)) return { data: body };

      const fallback: ApiSuccess<unknown> = {
        success: true,
        message: "",
        data: body ?? null,
      };
      return { data: fallback };
    } catch (error) {
      return { error: toApiError(error) };
    }
  };

export default axiosBaseQuery;
