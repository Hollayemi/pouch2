import type { RefundReason, RefundRequest } from "../../domain/types";

export type { RefundReason, RefundRequest };

/** `holderId` is a pocket id, or `"main"` for the Pouch itself. */
export type RefundSummary = {
  refund: RefundRequest;
  holderName: string;
};

export type ListRefundsResponse = {
  refunds: RefundSummary[];
};

export type RefundDetail = RefundSummary;

export type CreateRefundRequest = {
  holderId: string;
  /** Refund against a cancelled schedule instead of the unscheduled balance. */
  allocationId?: string;
  amountKobo: number;
  reason: RefundReason;
  details: string;
};

export type RefundEligibilityRequest = {
  holderId: string;
  allocationId?: string;
};

export type RefundEligibility = {
  refundableKobo: number;
};
