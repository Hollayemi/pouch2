/** Prototype-only. These routes exist in demo mode so every flow can be tried by hand. Production backends omit them. */

export type DevState = {
  failNextPayout: boolean;
  /** Always 0 when the ledger balances. */
  ledgerImbalance: number;
  /** Milliseconds the demo clock has been moved forward. */
  clockOffsetMs: number;
};

export type AdvanceTimeRequest = { ms: number };

export type DepositWebhookRequest = {
  outcome: "success" | "failure";
  reason?: string;
};

export type ReviewRefundRequest = {
  decision: "start_review" | "approve" | "reject";
};
