import { API_ROUTES } from "../config/apiRoutes";
import type {
  ActivateScheduleRequest,
  ActivateScheduleResponse,
  ApiSuccess,
  ListSchedulesRequest,
  ListSchedulesResponse,
  PreviewScheduleRequest,
  PreviewScheduleResponse,
  ScheduleDetail,
} from "../types";
import baseApi, { MONEY_TAGS } from "./baseApi";

/**
 * Schedules — a pocket's money released to the user's bank on a fixed plan.
 *
 *  GET  /schedules           listSchedules
 *  POST /schedules/preview   previewSchedule   (dates, amounts, fee and any problems; moves no money)
 *  POST /schedules           activateSchedule  (fixed once activated)
 *  GET  /schedules/:id       getSchedule       (every release and its payout state)
 */
export const schedulesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listSchedules: builder.query<ApiSuccess<ListSchedulesResponse>, ListSchedulesRequest | void>({
      query: (params) => ({
        url: API_ROUTES.schedules.list,
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["Schedules"],
    }),

    /** A POST because the inputs are a body, but it is a read: cached per input, never invalidating. */
    previewSchedule: builder.query<ApiSuccess<PreviewScheduleResponse>, PreviewScheduleRequest>({
      query: (body) => ({ url: API_ROUTES.schedules.preview, method: "POST", data: body }),
      providesTags: ["Pockets"],
    }),

    activateSchedule: builder.mutation<ApiSuccess<ActivateScheduleResponse>, ActivateScheduleRequest>({
      query: (body) => ({ url: API_ROUTES.schedules.create, method: "POST", data: body }),
      invalidatesTags: [...MONEY_TAGS],
    }),

    getSchedule: builder.query<ApiSuccess<ScheduleDetail>, string>({
      query: (id) => ({ url: API_ROUTES.schedules.detail(id), method: "GET" }),
      providesTags: ["Schedules"],
    }),
  }),
});

export const {
  useListSchedulesQuery,
  usePreviewScheduleQuery,
  useActivateScheduleMutation,
  useGetScheduleQuery,
} = schedulesApi;
