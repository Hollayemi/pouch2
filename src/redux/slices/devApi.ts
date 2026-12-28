import { API_ROUTES } from "../config/apiRoutes";
import type {
  AdvanceTimeRequest,
  ApiSuccess,
  DepositWebhookRequest,
  DevState,
  ReviewRefundRequest,
} from "../types";
import baseApi, { MONEY_TAGS } from "./baseApi";

/**
 * Developer tools. Prototype-only: served by the mock backend in demo mode so every
 * flow (a late payout, a failed payout, a refund review, a deposit webhook) can be tried by hand.
 *
 *  GET  /dev/state                    getDevState
 *  POST /dev/advance                  advanceTime
 *  POST /dev/reset                    resetDemo
 *  POST /dev/fail-next-payout         toggleFailNextPayout
 *  POST /dev/refunds/:id/review       reviewRefund
 *  POST /dev/deposits/:id/webhook     simulateDepositWebhook   (stands in for the payment provider)
 */
export const devApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDevState: builder.query<ApiSuccess<DevState>, void>({
      query: () => ({ url: API_ROUTES.dev.state, method: "GET" }),
      providesTags: ["DevState"],
    }),

    advanceTime: builder.mutation<ApiSuccess<DevState>, AdvanceTimeRequest>({
      query: (body) => ({ url: API_ROUTES.dev.advance, method: "POST", data: body }),
      invalidatesTags: [...MONEY_TAGS, "DevState"],
    }),

    resetDemo: builder.mutation<ApiSuccess<DevState>, void>({
      query: () => ({ url: API_ROUTES.dev.reset, method: "POST" }),
      invalidatesTags: [...MONEY_TAGS, "BankAccounts", "DevState"],
    }),

    toggleFailNextPayout: builder.mutation<ApiSuccess<DevState>, void>({
      query: () => ({ url: API_ROUTES.dev.failNextPayout, method: "POST" }),
      invalidatesTags: ["DevState"],
    }),

    reviewRefund: builder.mutation<ApiSuccess<null>, ReviewRefundRequest & { id: string }>({
      query: ({ id, ...body }) => ({ url: API_ROUTES.dev.reviewRefund(id), method: "POST", data: body }),
      invalidatesTags: [...MONEY_TAGS],
    }),

    simulateDepositWebhook: builder.mutation<ApiSuccess<null>, DepositWebhookRequest & { id: string }>({
      query: ({ id, ...body }) => ({ url: API_ROUTES.dev.depositWebhook(id), method: "POST", data: body }),
      invalidatesTags: [...MONEY_TAGS],
    }),
  }),
});

export const {
  useGetDevStateQuery,
  useAdvanceTimeMutation,
  useResetDemoMutation,
  useToggleFailNextPayoutMutation,
  useReviewRefundMutation,
  useSimulateDepositWebhookMutation,
} = devApi;
