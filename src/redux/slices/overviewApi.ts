import { API_ROUTES } from "../config/apiRoutes";
import type { ApiSuccess, Overview } from "../types";
import baseApi from "./baseApi";

/**
 * Overview — the Home page in one request: the Pouch, pocket totals, setup
 * progress, the next release, active schedules and recent activity.
 *
 *  GET /overview   getOverview
 */
export const overviewApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getOverview: builder.query<ApiSuccess<Overview>, void>({
      query: () => ({ url: API_ROUTES.overview.summary, method: "GET" }),
      providesTags: ["Overview"],
    }),
  }),
});

export const { useGetOverviewQuery } = overviewApi;
