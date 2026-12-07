import { createApi } from "@reduxjs/toolkit/query/react";
import axiosBaseQuery from "../config/axiosBaseQuery";

/**
 * The single RTK Query API. Feature files (authApi.ts, pocketsApi.ts, ...) add
 * their endpoints to it with injectEndpoints(), so there is one reducer and
 * one middleware in the store.
 */
const baseApi = createApi({
  reducerPath: "api",
  baseQuery: axiosBaseQuery(),
  tagTypes: [
    "Me",
    "Overview",
    "BankAccounts",
    "Banks",
    "Pouch",
    "Deposit",
    "Pockets",
    "Schedules",
    "Refunds",
    "RefundEligibility",
    "Transactions",
    "Notifications",
    "DevState",
  ],
  endpoints: () => ({}),
});

/**
 * Anything that moves money changes balances, history and notifications on several pages at once.
 * Mutations that do invalidate these so every open page refetches.
 */
export const MONEY_TAGS = [
  "Overview",
  "Pouch",
  "Pockets",
  "Schedules",
  "Refunds",
  "RefundEligibility",
  "Transactions",
  "Notifications",
  "Deposit",
  "Me",
] as const;

export default baseApi;
