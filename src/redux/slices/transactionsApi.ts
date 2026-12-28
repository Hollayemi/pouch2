import { API_ROUTES } from "../config/apiRoutes";
import type {
  ApiSuccess,
  ListTransactionsRequest,
  ListTransactionsResponse,
  TransactionDetail,
} from "../types";
import baseApi from "./baseApi";

/**
 * Transactions — the Activity page. Every deposit, allocation, fee, release and
 * refund, each with its own reference and the ledger lines behind it.
 *
 *  GET /transactions         listTransactions   (filter by kind or pocket)
 *  GET /transactions/:ref    getTransaction
 */
export const transactionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listTransactions: builder.query<ApiSuccess<ListTransactionsResponse>, ListTransactionsRequest | void>({
      query: (params) => ({
        url: API_ROUTES.transactions.list,
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["Transactions"],
    }),

    getTransaction: builder.query<ApiSuccess<TransactionDetail>, string>({
      query: (ref) => ({ url: API_ROUTES.transactions.detail(ref), method: "GET" }),
      providesTags: ["Transactions"],
    }),
  }),
});

export const { useListTransactionsQuery, useGetTransactionQuery } = transactionsApi;
