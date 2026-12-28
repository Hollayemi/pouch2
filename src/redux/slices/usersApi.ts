import { API_ROUTES } from "../config/apiRoutes";
import type { ApiSuccess, Me } from "../types";
import baseApi from "./baseApi";

/**
 * Users — the signed-in person. Backs the Profile page and anything that
 * needs to know who is signed in or whether they are verified.
 *
 *  GET /users/me   getMe
 */
export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMe: builder.query<ApiSuccess<Me>, void>({
      query: () => ({ url: API_ROUTES.users.me, method: "GET" }),
      providesTags: ["Me"],
    }),
  }),
});

export const { useGetMeQuery } = usersApi;
