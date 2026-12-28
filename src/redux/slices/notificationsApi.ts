import { API_ROUTES } from "../config/apiRoutes";
import type { ApiSuccess, ListNotificationsResponse } from "../types";
import baseApi from "./baseApi";

/**
 * Notifications.
 *
 *  GET   /notifications              listNotifications
 *  PATCH /notifications/:id/read     markNotificationRead
 *  POST  /notifications/read-all     markAllNotificationsRead
 */
export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listNotifications: builder.query<ApiSuccess<ListNotificationsResponse>, void>({
      query: () => ({ url: API_ROUTES.notifications.list, method: "GET" }),
      providesTags: ["Notifications"],
    }),

    markNotificationRead: builder.mutation<ApiSuccess<null>, string>({
      query: (id) => ({ url: API_ROUTES.notifications.read(id), method: "PATCH" }),
      invalidatesTags: ["Notifications", "Overview", "Me"],
    }),

    markAllNotificationsRead: builder.mutation<ApiSuccess<null>, void>({
      query: () => ({ url: API_ROUTES.notifications.readAll, method: "POST" }),
      invalidatesTags: ["Notifications", "Overview", "Me"],
    }),
  }),
});

export const {
  useListNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
