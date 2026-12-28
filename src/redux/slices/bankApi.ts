import { API_ROUTES } from "../config/apiRoutes";
import type {
  AddBankAccountRequest,
  ApiSuccess,
  Bank,
  BankAccount,
  ResolveAccountRequest,
  ResolveAccountResponse,
} from "../types";
import baseApi from "./baseApi";

/**
 * Bank — payout destinations. Releases only go to verified accounts in the user's own name.
 *
 *  GET  /banks                     listBanks
 *  GET  /bank-accounts             listBankAccounts
 *  POST /bank-accounts/resolve     resolveAccount   (name lookup, checked against the user's identity)
 *  POST /bank-accounts             addBankAccount
 */
export const bankApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listBanks: builder.query<ApiSuccess<{ banks: Bank[] }>, void>({
      query: () => ({ url: API_ROUTES.bank.banks, method: "GET" }),
      providesTags: ["Banks"],
    }),

    listBankAccounts: builder.query<ApiSuccess<{ accounts: BankAccount[] }>, void>({
      query: () => ({ url: API_ROUTES.bank.accounts, method: "GET" }),
      providesTags: ["BankAccounts"],
    }),

    /** A mutation rather than a query: it is a one-off lookup the user triggers, never cached. */
    resolveAccount: builder.mutation<ApiSuccess<ResolveAccountResponse>, ResolveAccountRequest>({
      query: (body) => ({ url: API_ROUTES.bank.resolve, method: "POST", data: body }),
    }),

    addBankAccount: builder.mutation<ApiSuccess<BankAccount>, AddBankAccountRequest>({
      query: (body) => ({ url: API_ROUTES.bank.accounts, method: "POST", data: body }),
      invalidatesTags: ["BankAccounts", "Overview", "Me"],
    }),
  }),
});

export const {
  useListBanksQuery,
  useListBankAccountsQuery,
  useResolveAccountMutation,
  useAddBankAccountMutation,
} = bankApi;
