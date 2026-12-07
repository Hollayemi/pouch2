import { API_ROUTES } from "../config/apiRoutes";
import type {
  ApiSuccess,
  CreateDepositRequest,
  Deposit,
  DepositDetail,
  FundPocketRequest,
  FundPocketResponse,
  PouchOverview,
} from "../types";
import baseApi, { MONEY_TAGS } from "./baseApi";

/**
 * Pouch — the one balance deposits land in, and the only source pockets are funded from.
 *
 *  GET  /pouch                   getPouch
 *  POST /pouch/deposits          createDeposit   (always into the Pouch, never a pocket)
 *  GET  /pouch/deposits/:id      getDeposit      (poll while pending)
 *  POST /pouch/allocate          fundPocket      (Pouch → pocket)
 *
 * A deposit is credited by the payment provider's webhook, not by the app, so the
 * confirmation page polls getDeposit until it is confirmed or failed.
 */
export const pouchApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPouch: builder.query<ApiSuccess<PouchOverview>, void>({
      query: () => ({ url: API_ROUTES.pouch.balance, method: "GET" }),
      providesTags: ["Pouch"],
    }),

    createDeposit: builder.mutation<ApiSuccess<Deposit>, CreateDepositRequest>({
      query: (body) => ({ url: API_ROUTES.pouch.deposits, method: "POST", data: body }),
      invalidatesTags: ["Transactions", "Deposit"],
    }),

    getDeposit: builder.query<ApiSuccess<DepositDetail>, string>({
      query: (id) => ({ url: API_ROUTES.pouch.deposit(id), method: "GET" }),
      providesTags: (result, error, id) => [{ type: "Deposit", id }],
    }),

    fundPocket: builder.mutation<ApiSuccess<FundPocketResponse>, FundPocketRequest>({
      query: (body) => ({ url: API_ROUTES.pouch.fundPocket, method: "POST", data: body }),
      invalidatesTags: [...MONEY_TAGS],
    }),
  }),
});

export const {
  useGetPouchQuery,
  useCreateDepositMutation,
  useGetDepositQuery,
  useFundPocketMutation,
} = pouchApi;
