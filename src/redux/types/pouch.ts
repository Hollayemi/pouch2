import type { Deposit, DepositMethod, PouchBalances } from "../../domain/types";
import type { PocketSummary } from "./pockets";

export type { Deposit, DepositMethod };

/** The user's Pouch: the single balance that deposits land in and pockets are funded from. */
export type PouchOverview = {
  balances: PouchBalances;
};

/** A deposit always funds the Pouch. There is deliberately no pocket on this request. */
export type CreateDepositRequest = {
  amountKobo: number;
  method: DepositMethod;
};

export type DepositTransferDetails = {
  bankName: string;
  accountNumber: string;
  accountName: string;
};

export type DepositDetail = {
  deposit: Deposit;
  pouch: PouchBalances;
  /** Where to send a bank transfer. Present for bank-transfer deposits that are still pending. */
  transfer?: DepositTransferDetails;
};

/** Pouch to pocket. The only way a pocket receives money. */
export type FundPocketRequest = {
  pocketId: string;
  amountKobo: number;
};

export type FundPocketResponse = {
  ref: string;
  pouch: PouchBalances;
  pocket: PocketSummary;
};
