import { API_ROUTES } from "../config/apiRoutes";
import type { ApiSuccess, SubmitKycRequest, SubmitKycResponse } from "../types";
import baseApi, { MONEY_TAGS } from "./baseApi";

/**
 * KYC — one-time identity verification (BVN or NIN). Required before money can move.
 *
 *  POST /kyc/identity   submitKyc
 */
export const kycApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    submitKyc: builder.mutation<ApiSuccess<SubmitKycResponse>, SubmitKycRequest>({
      query: (body) => ({ url: API_ROUTES.kyc.identity, method: "POST", data: body }),
      invalidatesTags: [...MONEY_TAGS, "BankAccounts"],
    }),
  }),
});

export const { useSubmitKycMutation } = kycApi;
