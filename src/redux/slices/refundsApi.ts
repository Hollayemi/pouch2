import { API_ROUTES } from "../config/apiRoutes";
import type {
  ApiSuccess,
  CreateRefundRequest,
  ListRefundsResponse,
  RefundDetail,
  RefundEligibility,
  RefundEligibilityRequest,
} from "../types";
import baseApi, { MONEY_TAGS } from "./baseApi";

/**
 * Refunds — exceptional refunds only (ordinary withdrawals are not available).
 *
 *  GET  /refunds               listRefunds
 *  GET  /refunds/eligibility   getRefundEligibility   (how much can be asked for from a pocket or the Pouch)
 *  POST /refunds               createRefund
 *  GET  /refunds/:id           getRefund
 */
export const refundsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listRefunds: builder.query<ApiSuccess<ListRefundsResponse>, void>({
      query: () => ({ url: API_ROUTES.refunds.list, method: "GET" }),
      providesTags: ["Refunds"],
    }),

    getRefundEligibility: builder.query<ApiSuccess<RefundEligibility>, RefundEligibilityRequest>({
      query: (params) => ({ url: API_ROUTES.refunds.eligibility, method: "GET", params }),
      providesTags: ["RefundEligibility"],
    }),

    createRefund: builder.mutation<ApiSuccess<RefundDetail>, CreateRefundRequest>({
      query: (body) => ({ url: API_ROUTES.refunds.create, method: "POST", data: body }),
      invalidatesTags: [...MONEY_TAGS],
    }),

    getRefund: builder.query<ApiSuccess<RefundDetail>, string>({
      query: (id) => ({ url: API_ROUTES.refunds.detail(id), method: "GET" }),
      providesTags: ["Refunds"],
    }),
  }),
});

export const {
  useListRefundsQuery,
  useGetRefundEligibilityQuery,
  useCreateRefundMutation,
  useGetRefundQuery,
} = refundsApi;
