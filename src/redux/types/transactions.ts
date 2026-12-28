import type { Allocation, BankAccount, Deposit, LedgerLine, RefundRequest, Release } from "../../domain/types";
import type { HistoryItem, HistoryKind } from "../../domain/selectors";

export type { HistoryItem, HistoryKind };

export type ListTransactionsRequest = {
  /** Comma-separated kinds, e.g. "deposit,funding". Omit for everything. */
  kinds?: string;
  /** Only this pocket's activity. */
  pocketId?: string;
  limit?: number;
};

export type ListTransactionsResponse = {
  items: HistoryItem[];
};

export type TransactionLedgerLine = LedgerLine & { ref: string; memo: string };

export type TransactionDetail = {
  item: HistoryItem;
  lines: TransactionLedgerLine[];
  deposit?: Deposit;
  release?: Release;
  refund?: RefundRequest;
  allocation?: Allocation;
  bank?: BankAccount;
};
