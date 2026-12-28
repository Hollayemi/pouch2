/**
 * Domain model for Pouch, following the MVP PRD (v2.0, sections 4, 6, 7 and 10).
 * Amounts are integer kobo. Timestamps are ISO strings (UTC instants). Calendar dates are
 * YYYY-MM-DD keys in Africa/Lagos, and release times are HH:mm in Africa/Lagos.
 */

export const TIMEZONE = 'Africa/Lagos' as const;

export type KycStatus = 'not_started' | 'pending' | 'verified' | 'rejected';

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  kycStatus: KycStatus;
  kycIdType?: 'BVN' | 'NIN';
  kycFailureReason?: string;
  createdAt: string;
};

export type BankAccount = {
  id: string;
  userId: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  verificationStatus: 'verified' | 'rejected' | 'pending';
  createdAt: string;
};

/**
 * A pocket: a named purpose (Feeding, Wifi, Rent) that money is allocated into from the user's Pouch.
 * The type keeps its original name, `Pouch`, so ids and routes stay stable; in the product, "Pouch" is the
 * user's single funded balance (see `MAIN_POUCH_ID` in ledger.ts) and these are its pockets.
 */
export type Pouch = {
  id: string;
  userId: string;
  name: string;
  category: string;
  createdAt: string;
};

export type DepositMethod = 'bank_transfer' | 'card';
export type DepositStatus = 'pending' | 'confirmed' | 'failed';

/** A deposit always funds the user's Pouch. It can never target a pocket directly. */
export type Deposit = {
  id: string;
  ref: string;
  amountKobo: number;
  method: DepositMethod;
  providerReference: string;
  status: DepositStatus;
  failureReason?: string;
  createdAt: string;
  confirmedAt?: string;
};

export type Frequency = 'daily' | 'weekly';
export type ReleasePattern = 'every_day' | 'weekdays_only';

/** PRD section 7. Independent of balance classification and payout state. */
export type ScheduleStatus = 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'EXCEPTION' | 'CANCELLED';

export type PayoutStatus =
  | 'SCHEDULED'
  | 'PROCESSING'
  | 'PENDING_CONFIRMATION'
  | 'SUCCESSFUL'
  | 'FAILED'
  | 'REVIEW_REQUIRED'
  | 'REVERSED';

export type Allocation = {
  id: string;
  pouchId: string;
  allocatedAmountKobo: number;
  frequency: Frequency;
  pattern: ReleasePattern;
  startDate: string;
  endDate: string;
  releaseTime: string;
  timezone: typeof TIMEZONE;
  releaseCount: number;
  destinationAccountId: string;
  feeKobo: number;
  status: ScheduleStatus;
  createdAt: string;
  activatedAt: string;
};

/** A scheduled release together with its payout lifecycle. */
export type Release = {
  id: string;
  allocationId: string;
  pouchId: string;
  index: number;
  scheduledAt: string;
  amountKobo: number;
  status: PayoutStatus;
  attemptCount: number;
  idempotencyKey: string;
  payoutRef: string;
  providerReference?: string;
  submittedAt?: string;
  settledAt?: string;
  failedAt?: string;
  failureReason?: string;
  upcomingNotified?: boolean;
};

export type RefundStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type RefundReason = 'emergency' | 'sent_in_error' | 'legal' | 'other';

export type RefundRequest = {
  id: string;
  ref: string;
  pouchId: string;
  allocationId?: string;
  amountKobo: number;
  reason: RefundReason;
  details: string;
  status: RefundStatus;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
};

export type LedgerLine = { account: string; amountKobo: number };

export type TransactionKind = 'DEPOSIT' | 'POCKET_FUNDING' | 'RESERVATION' | 'FEE' | 'PAYOUT' | 'PAYOUT_REVERSAL' | 'REFUND' | 'REVERSAL' | 'ADJUSTMENT';

/**
 * A balanced group of ledger lines. The sum of `lines` is always zero.
 * `pouchId` is the pocket the entry belongs to, or `MAIN_POUCH_ID` for entries on the Pouch itself.
 */
export type Transaction = {
  ref: string;
  kind: TransactionKind;
  pouchId: string;
  at: string;
  memo: string;
  relatedId?: string;
  lines: LedgerLine[];
};

export type NotificationType =
  | 'deposit'
  | 'pocket_funding'
  | 'schedule'
  | 'upcoming_release'
  | 'payout'
  | 'refund'
  | 'completed'
  | 'security';

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  readAt?: string;
  link?: string;
};

export type AuditEntry = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  at: string;
  metadata?: Record<string, string | number>;
};

export type AppState = {
  user: User | null;
  bankAccounts: BankAccount[];
  pouches: Pouch[];
  deposits: Deposit[];
  allocations: Allocation[];
  releases: Release[];
  refunds: RefundRequest[];
  transactions: Transaction[];
  notifications: AppNotification[];
  auditLog: AuditEntry[];
  /** Monotonic counter behind every generated id and reference. */
  seq: number;
  /** Simulation switches for the mock provider. */
  sim: { failNextPayout: boolean };
};

/** PRD section 6 balance classes, derived from the ledger, never stored. */
export type PouchBalances = {
  confirmedHeldKobo: number;
  unscheduledKobo: number;
  reservedKobo: number;
  pendingPayoutKobo: number;
  releasedKobo: number;
  refundedKobo: number;
  feesKobo: number;
  totalDepositedKobo: number;
};

export type PouchBalanceState = 'UNFUNDED' | 'FUNDED_UNSCHEDULED' | 'PARTIALLY_ALLOCATED' | 'FULLY_ALLOCATED' | 'EXCEPTION';

export type Outcome<T = undefined> = { state: AppState; ok: true; value: T } | { state: AppState; ok: false; error: string };
