import { ACTIVATION_FEE_KOBO, MAX_PAYOUT_ATTEMPTS, RETRY_AFTER_MS, UPCOMING_NOTICE_MS, VERIFY_AFTER_MS } from './config';
import { formatKeyShort, formatLagosDateTime, formatLagosTime } from './lagos';
import { MAIN_POUCH_ID, PROVIDER_CLEARING, account, makeRef, nextSeq, pouchBalances, post } from './ledger';
import { buildSchedulePreview } from './schedule';
import type {
  AppNotification,
  AppState,
  Allocation,
  BankAccount,
  Deposit,
  DepositMethod,
  Frequency,
  NotificationType,
  Outcome,
  Pouch,
  RefundReason,
  RefundRequest,
  Release,
  ReleasePattern,
  User,
} from './types';

const iso = (ms: number) => new Date(ms).toISOString();
const ok = <T,>(state: AppState, value: T): Outcome<T> => ({ state, ok: true, value });
const fail = (state: AppState, error: string): Outcome<never> => ({ state, ok: false, error });
const money = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString('en-NG')}`;

export const emptyState = (): AppState => ({
  user: null,
  bankAccounts: [],
  pouches: [],
  deposits: [],
  allocations: [],
  releases: [],
  refunds: [],
  transactions: [],
  notifications: [],
  auditLog: [],
  seq: 0,
  sim: { failNextPayout: false },
});

function id(state: AppState, prefix: string): [AppState, string, number] {
  const [next, seq] = nextSeq(state);
  return [next, `${prefix}_${seq}`, seq];
}

function audit(state: AppState, action: string, entityType: string, entityId: string, at: number, metadata?: Record<string, string | number>): AppState {
  const [next, auditId] = id(state, 'aud');
  return { ...next, auditLog: [...next.auditLog, { id: auditId, action, entityType, entityId, at: iso(at), metadata }] };
}

function notify(state: AppState, at: number, input: { type: NotificationType; title: string; message: string; link?: string }): AppState {
  const [next, notificationId] = id(state, 'ntf');
  const notification: AppNotification = { id: notificationId, createdAt: iso(at), ...input };
  return { ...next, notifications: [notification, ...next.notifications] };
}

/* -------------------------------------------------------------------------- */
/* Identity, bank accounts                                                     */
/* -------------------------------------------------------------------------- */

export function startAccount(input: { fullName: string; email: string; phone: string }, at: number): AppState {
  const user: User = {
    id: 'user_1',
    fullName: input.fullName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    kycStatus: 'not_started',
    createdAt: iso(at),
  };
  return { ...emptyState(), user };
}

export function setKycPending(state: AppState, idType: 'BVN' | 'NIN'): Outcome {
  if (!state.user) return fail(state, 'Not signed in.');
  return ok({ ...state, user: { ...state.user, kycStatus: 'pending', kycIdType: idType, kycFailureReason: undefined } }, undefined);
}

export function setKycResult(state: AppState, input: { verified: boolean; reason?: string }, at: number): Outcome {
  if (!state.user) return fail(state, 'Not signed in.');
  let next: AppState = {
    ...state,
    user: { ...state.user, kycStatus: input.verified ? 'verified' : 'rejected', kycFailureReason: input.verified ? undefined : input.reason },
  };
  next = audit(next, input.verified ? 'kyc.verified' : 'kyc.rejected', 'user', state.user.id, at);
  next = notify(next, at, input.verified
    ? { type: 'security', title: 'Identity verified', message: 'You can now add money to your Pouch.', link: '/(tabs)' }
    : { type: 'security', title: 'Verification needs attention', message: input.reason ?? 'We could not verify your identity. Please try again.', link: '/kyc' });
  return ok(next, undefined);
}

const nameTokens = (value: string) => value.toUpperCase().replace(/[^A-Z\s]/g, ' ').split(/\s+/).filter(Boolean);

/** Ownership matching (FR-014): names may be ordered differently, so compare as sets of words. */
export function namesMatch(accountName: string, fullName: string) {
  const a = nameTokens(accountName);
  const b = new Set(nameTokens(fullName));
  if (!a.length || !b.size) return false;
  const shared = a.filter((token) => b.has(token)).length;
  return shared >= Math.min(2, a.length, b.size);
}

export function addBankAccount(state: AppState, input: { bankName: string; bankCode: string; accountNumber: string; accountName: string }, at: number): Outcome<string> {
  const user = state.user;
  if (!user) return fail(state, 'Not signed in.');
  if (user.kycStatus !== 'verified') return fail(state, 'Verify your identity before adding a payout account.');
  if (!/^\d{10}$/.test(input.accountNumber)) return fail(state, 'Account numbers have 10 digits.');
  if (state.bankAccounts.some((a) => a.bankCode === input.bankCode && a.accountNumber === input.accountNumber)) return fail(state, 'This account is already added.');
  if (!namesMatch(input.accountName, user.fullName)) return fail(state, 'The account name does not match your verified identity. Payouts can only go to accounts in your own name.');

  const [next, accountId] = id(state, 'bank');
  const bank: BankAccount = { id: accountId, userId: user.id, ...input, verificationStatus: 'verified', createdAt: iso(at) };
  let updated: AppState = { ...next, bankAccounts: [...next.bankAccounts, bank] };
  updated = audit(updated, 'bank.added', 'bank_account', accountId, at, { last4: input.accountNumber.slice(-4) });
  updated = notify(updated, at, { type: 'security', title: 'Payout account added', message: `${input.bankName} •••• ${input.accountNumber.slice(-4)} is verified and ready for releases.`, link: '/bank' });
  return ok(updated, accountId);
}

/* -------------------------------------------------------------------------- */
/* Pockets, deposits and funding                                               */
/* -------------------------------------------------------------------------- */

/** Creates a pocket. It starts empty, and is funded later by allocating money to it from the Pouch. */
export function createPouch(state: AppState, input: { name: string; category: string }, at: number): Outcome<string> {
  if (!state.user) return fail(state, 'Not signed in.');
  const name = input.name.trim();
  if (name.length < 2) return fail(state, 'Give your pocket a name.');
  const [next, pouchId] = id(state, 'pouch');
  const pouch: Pouch = { id: pouchId, userId: state.user.id, name, category: input.category, createdAt: iso(at) };
  return ok(audit({ ...next, pouches: [pouch, ...next.pouches] }, 'pouch.created', 'pouch', pouchId, at), pouchId);
}

/** Deposits always go to the user's Pouch. There is deliberately no way to name a pocket here. */
export function initiateDeposit(state: AppState, input: { amountKobo: number; method: DepositMethod }, at: number): Outcome<string> {
  if (!state.user) return fail(state, 'Not signed in.');
  if (state.user.kycStatus !== 'verified') return fail(state, 'Complete identity verification before depositing.');
  if (!Number.isInteger(input.amountKobo) || input.amountKobo <= 0) return fail(state, 'Enter an amount to deposit.');

  const [next, depositId, seq] = id(state, 'dep');
  const deposit: Deposit = {
    id: depositId,
    ref: makeRef('DEP', seq),
    amountKobo: input.amountKobo,
    method: input.method,
    providerReference: `PRV-${(seq * 104729).toString(36).toUpperCase()}`,
    status: 'pending',
    createdAt: iso(at),
  };
  return ok(audit({ ...next, deposits: [deposit, ...next.deposits] }, 'deposit.initiated', 'deposit', depositId, at, { amountKobo: input.amountKobo }), depositId);
}

/** Credits a verified deposit to the Pouch exactly once. A duplicate webhook finds it already confirmed and changes nothing. */
export function confirmDeposit(state: AppState, providerReference: string, at: number): Outcome<{ credited: boolean }> {
  const deposit = state.deposits.find((d) => d.providerReference === providerReference);
  if (!deposit) return fail(state, 'Unknown deposit reference.');
  if (deposit.status === 'confirmed') return ok(state, { credited: false });
  if (deposit.status === 'failed') return fail(state, 'This deposit failed and cannot be credited.');

  let next: AppState = { ...state, deposits: state.deposits.map((d) => (d.id === deposit.id ? { ...d, status: 'confirmed', confirmedAt: iso(at) } : d)) };
  const [posted] = post(next, {
    kind: 'DEPOSIT',
    prefix: 'TRX',
    pouchId: MAIN_POUCH_ID,
    at: iso(at),
    memo: `Deposit ${deposit.ref}`,
    relatedId: deposit.id,
    lines: [
      { account: PROVIDER_CLEARING, amountKobo: -deposit.amountKobo },
      { account: account(MAIN_POUCH_ID, 'unscheduled'), amountKobo: deposit.amountKobo },
    ],
  });
  next = audit(posted, 'deposit.confirmed', 'deposit', deposit.id, at);
  next = notify(next, at, { type: 'deposit', title: 'Deposit received', message: `${money(deposit.amountKobo)} was added to your Pouch. Allocate it to a pocket when you are ready.`, link: `/deposits/${deposit.id}` });
  return ok(next, { credited: true });
}

/**
 * Allocates money from the Pouch into one pocket. This is the only way a pocket receives money.
 * Validated against the latest ledger and applied in one balanced transaction, so the same naira cannot be
 * allocated twice.
 */
export function fundPocket(state: AppState, input: { pouchId: string; amountKobo: number }, at: number): Outcome<string> {
  if (!state.user) return fail(state, 'Not signed in.');
  if (state.user.kycStatus !== 'verified') return fail(state, 'Complete identity verification first.');
  const pocket = state.pouches.find((p) => p.id === input.pouchId);
  if (!pocket) return fail(state, 'Choose a pocket to allocate to.');
  if (!Number.isInteger(input.amountKobo) || input.amountKobo <= 0) return fail(state, 'Enter an amount to allocate.');
  const available = pouchBalances(state, MAIN_POUCH_ID).unscheduledKobo;
  if (input.amountKobo > available) return fail(state, `Your Pouch holds ${money(available)}. Add money to it first, or allocate less.`);

  const [next, ref] = post(state, {
    kind: 'POCKET_FUNDING',
    prefix: 'ALC',
    pouchId: pocket.id,
    at: iso(at),
    memo: `Allocated from Pouch to ${pocket.name}`,
    relatedId: pocket.id,
    lines: [
      { account: account(MAIN_POUCH_ID, 'unscheduled'), amountKobo: -input.amountKobo },
      { account: account(pocket.id, 'unscheduled'), amountKobo: input.amountKobo },
    ],
  });
  let updated = audit(next, 'pocket.funded', 'pouch', pocket.id, at, { amountKobo: input.amountKobo });
  updated = notify(updated, at, { type: 'pocket_funding', title: 'Pocket funded', message: `${money(input.amountKobo)} moved from your Pouch to ${pocket.name}. Schedule it to set when it is released.`, link: `/pouches/${pocket.id}` });
  return ok(updated, ref.ref);
}

export function failDeposit(state: AppState, providerReference: string, reason: string, at: number): Outcome {
  const deposit = state.deposits.find((d) => d.providerReference === providerReference);
  if (!deposit) return fail(state, 'Unknown deposit reference.');
  if (deposit.status !== 'pending') return ok(state, undefined);
  let next: AppState = { ...state, deposits: state.deposits.map((d) => (d.id === deposit.id ? { ...d, status: 'failed', failureReason: reason } : d)) };
  next = audit(next, 'deposit.failed', 'deposit', deposit.id, at);
  next = notify(next, at, { type: 'deposit', title: 'Deposit did not go through', message: `${money(deposit.amountKobo)} was not credited. ${reason}`, link: `/deposits/${deposit.id}` });
  return ok(next, undefined);
}

/* -------------------------------------------------------------------------- */
/* Allocation and activation                                                   */
/* -------------------------------------------------------------------------- */

export type AllocationInput = {
  pouchId: string;
  amountKobo: number;
  frequency: Frequency;
  pattern: ReleasePattern;
  releaseCount: number;
  startDate: string;
  releaseTime: string;
  destinationAccountId: string;
  consented: boolean;
};

/**
 * Activates a fixed schedule. Everything is validated against the latest ledger and applied in one step,
 * so two requests can never reserve the same money (PRD FR-006, FR-007).
 */
export function activateAllocation(state: AppState, input: AllocationInput, nowMs: number): Outcome<string> {
  const user = state.user;
  if (!user) return fail(state, 'Not signed in.');
  if (user.kycStatus !== 'verified') return fail(state, 'Complete identity verification first.');
  if (!input.consented) return fail(state, 'Confirm that you understand the schedule is fixed once activated.');
  if (!state.pouches.some((p) => p.id === input.pouchId)) return fail(state, 'Pocket not found.');
  const destination = state.bankAccounts.find((b) => b.id === input.destinationAccountId);
  if (!destination || destination.verificationStatus !== 'verified') return fail(state, 'Choose a verified payout account.');

  const balances = pouchBalances(state, input.pouchId);
  if (input.amountKobo + ACTIVATION_FEE_KOBO > balances.unscheduledKobo) return fail(state, 'This is more than this pocket holds, once the activation fee is included. Allocate more to the pocket first.');

  const preview = buildSchedulePreview(input, nowMs, { unscheduledKobo: balances.unscheduledKobo });
  if (preview.errors.length) return fail(state, preview.errors[0]);

  let next = state;
  let allocationId: string;
  [next, allocationId] = id(next, 'alloc');
  const allocation: Allocation = {
    id: allocationId,
    pouchId: input.pouchId,
    allocatedAmountKobo: input.amountKobo,
    frequency: input.frequency,
    pattern: input.pattern,
    startDate: preview.firstDate!,
    endDate: preview.lastDate!,
    releaseTime: input.releaseTime,
    timezone: 'Africa/Lagos',
    releaseCount: input.releaseCount,
    destinationAccountId: destination.id,
    feeKobo: ACTIVATION_FEE_KOBO,
    status: 'ACTIVE',
    createdAt: iso(nowMs),
    activatedAt: iso(nowMs),
  };

  const releases: Release[] = [];
  for (const item of preview.releases) {
    let releaseId: string;
    let seq: number;
    [next, releaseId, seq] = id(next, 'rel');
    releases.push({
      id: releaseId,
      allocationId,
      pouchId: input.pouchId,
      index: item.index,
      scheduledAt: iso(item.scheduledMs),
      amountKobo: item.amountKobo,
      status: 'SCHEDULED',
      attemptCount: 0,
      idempotencyKey: `${allocationId}:${item.index}`,
      payoutRef: makeRef('PAY', seq),
    });
  }

  next = { ...next, allocations: [allocation, ...next.allocations], releases: [...next.releases, ...releases] };
  [next] = post(next, {
    kind: 'RESERVATION',
    prefix: 'RSV',
    pouchId: input.pouchId,
    at: iso(nowMs),
    memo: `Reserved for schedule`,
    relatedId: allocationId,
    lines: [
      { account: account(input.pouchId, 'unscheduled'), amountKobo: -input.amountKobo },
      { account: account(input.pouchId, 'reserved'), amountKobo: input.amountKobo },
    ],
  });
  [next] = post(next, {
    kind: 'FEE',
    prefix: 'FEE',
    pouchId: input.pouchId,
    at: iso(nowMs),
    memo: 'Activation fee',
    relatedId: allocationId,
    lines: [
      { account: account(input.pouchId, 'unscheduled'), amountKobo: -ACTIVATION_FEE_KOBO },
      { account: account(input.pouchId, 'fees'), amountKobo: ACTIVATION_FEE_KOBO },
    ],
  });
  next = audit(next, 'allocation.activated', 'allocation', allocationId, nowMs, { amountKobo: input.amountKobo, releases: input.releaseCount });
  const pouch = next.pouches.find((p) => p.id === input.pouchId);
  next = notify(next, nowMs, {
    type: 'schedule',
    title: 'Schedule activated',
    message: `${money(input.amountKobo)} from ${pouch?.name ?? 'your pocket'} will be released in ${input.releaseCount} payments from ${formatKeyShort(allocation.startDate)}.`,
    link: `/allocations/${allocationId}`,
  });
  return ok(next, allocationId);
}

/* -------------------------------------------------------------------------- */
/* Automated disbursements                                                     */
/* -------------------------------------------------------------------------- */

function updateRelease(state: AppState, releaseId: string, patch: Partial<Release>): AppState {
  return { ...state, releases: state.releases.map((r) => (r.id === releaseId ? { ...r, ...patch } : r)) };
}

/** Validates the schedule, reserved funds and destination, then moves the money from reserved to pending. */
function submitPayout(state: AppState, release: Release, now: number): AppState {
  const allocation = state.allocations.find((a) => a.id === release.allocationId);
  const destination = allocation && state.bankAccounts.find((b) => b.id === allocation.destinationAccountId);
  const reserved = pouchBalances(state, release.pouchId).reservedKobo;

  if (!allocation || allocation.status !== 'ACTIVE' || !destination || destination.verificationStatus !== 'verified' || reserved < release.amountKobo) {
    return updateRelease(state, release.id, { status: 'REVIEW_REQUIRED', failureReason: 'This payout needs a manual check before it can be sent.' });
  }

  let next = updateRelease(state, release.id, {
    status: 'PENDING_CONFIRMATION',
    attemptCount: release.attemptCount + 1,
    submittedAt: iso(now),
    providerReference: release.providerReference ?? `TRF-${release.idempotencyKey.replace(/\W/g, '').slice(-6).toUpperCase()}${release.index}`,
    failureReason: undefined,
  });
  [next] = post(next, {
    kind: 'PAYOUT',
    prefix: 'TRX',
    pouchId: release.pouchId,
    at: iso(now),
    memo: `Payout ${release.payoutRef} submitted`,
    relatedId: release.id,
    lines: [
      { account: account(release.pouchId, 'reserved'), amountKobo: -release.amountKobo },
      { account: account(release.pouchId, 'pending'), amountKobo: release.amountKobo },
    ],
  });
  return next;
}

function settlePayout(state: AppState, release: Release, now: number): AppState {
  let next = updateRelease(state, release.id, { status: 'SUCCESSFUL', settledAt: iso(now) });
  [next] = post(next, {
    kind: 'PAYOUT',
    prefix: 'TRX',
    pouchId: release.pouchId,
    at: iso(now),
    memo: `Payout ${release.payoutRef} settled`,
    relatedId: release.id,
    lines: [
      { account: account(release.pouchId, 'pending'), amountKobo: -release.amountKobo },
      { account: account(release.pouchId, 'released'), amountKobo: release.amountKobo },
    ],
  });
  const allocation = next.allocations.find((a) => a.id === release.allocationId);
  const destination = allocation && next.bankAccounts.find((b) => b.id === allocation.destinationAccountId);
  next = notify(next, now, {
    type: 'payout',
    title: 'Release sent',
    message: `${money(release.amountKobo)} was sent to ${destination ? `${destination.bankName} •••• ${destination.accountNumber.slice(-4)}` : 'your account'}.`,
    link: `/transactions/${release.payoutRef}`,
  });
  return next;
}

function failPayout(state: AppState, release: Release, now: number, reason: string): AppState {
  let next = updateRelease(state, release.id, { status: 'FAILED', failedAt: iso(now), failureReason: reason });
  [next] = post(next, {
    kind: 'PAYOUT_REVERSAL',
    prefix: 'TRX',
    pouchId: release.pouchId,
    at: iso(now),
    memo: `Payout ${release.payoutRef} failed, returned to reserve`,
    relatedId: release.id,
    lines: [
      { account: account(release.pouchId, 'pending'), amountKobo: -release.amountKobo },
      { account: account(release.pouchId, 'reserved'), amountKobo: release.amountKobo },
    ],
  });
  return notify(next, now, {
    type: 'payout',
    title: 'Release did not go through',
    message: `${money(release.amountKobo)} is safe in your pocket. We will try again shortly.`,
    link: `/transactions/${release.payoutRef}`,
  });
}

/**
 * The background worker, run on an interval. Finds due releases, submits them once, verifies the provider
 * outcome before calling anything settled, and retries failures with the same idempotency key.
 * `fast` collapses the waiting periods so the dev tools can simulate days in one go.
 */
export function runBackground(state: AppState, now: number, opts: { fast?: boolean } = {}): AppState {
  const verifyAfter = opts.fast ? 0 : VERIFY_AFTER_MS;
  const retryAfter = opts.fast ? 0 : RETRY_AFTER_MS;
  let next = state;

  // Heads-up notifications, once per release.
  for (const release of state.releases) {
    if (release.status === 'SCHEDULED' && !release.upcomingNotified) {
      const due = Date.parse(release.scheduledAt);
      if (due > now && due - now <= UPCOMING_NOTICE_MS) {
        next = updateRelease(next, release.id, { upcomingNotified: true });
        next = notify(next, now, { type: 'upcoming_release', title: 'Release coming up', message: `${money(release.amountKobo)} will be sent ${formatLagosDateTime(due, now).toLowerCase()}.`, link: `/allocations/${release.allocationId}` });
      }
    }
  }

  // 1. Submit what is due. Exactly once: only SCHEDULED releases are picked up.
  for (const release of next.releases.filter((r) => r.status === 'SCHEDULED' && Date.parse(r.scheduledAt) <= now)) {
    const current = next.releases.find((r) => r.id === release.id)!;
    next = submitPayout(next, current, now);
  }

  // 2. Verify outcomes of submitted payouts. Pending is never shown as settled.
  for (const release of next.releases.filter((r) => r.status === 'PENDING_CONFIRMATION')) {
    if (now - Date.parse(release.submittedAt ?? iso(now)) < verifyAfter) continue;
    const current = next.releases.find((r) => r.id === release.id)!;
    if (next.sim.failNextPayout) {
      next = { ...next, sim: { ...next.sim, failNextPayout: false } };
      next = failPayout(next, current, now, 'The bank could not be reached. No money has left your pocket.');
    } else {
      next = settlePayout(next, current, now);
    }
  }

  // 3. Retry failures, bounded, with the original idempotency key. Escalate when exhausted.
  for (const release of next.releases.filter((r) => r.status === 'FAILED')) {
    if (now - Date.parse(release.failedAt ?? iso(now)) < retryAfter) continue;
    const current = next.releases.find((r) => r.id === release.id)!;
    if (current.attemptCount >= MAX_PAYOUT_ATTEMPTS) {
      next = updateRelease(next, current.id, { status: 'REVIEW_REQUIRED' });
      next = notify(next, now, { type: 'payout', title: 'We are checking a release', message: 'A release could not be sent after several tries. Your money is safe and our team is looking into it.', link: `/transactions/${current.payoutRef}` });
    } else {
      next = submitPayout(next, current, now);
    }
  }

  // 4. Schedule lifecycle.
  for (const allocation of next.allocations.filter((a) => a.status === 'ACTIVE' || a.status === 'EXCEPTION')) {
    const own = next.releases.filter((r) => r.allocationId === allocation.id);
    const hasReview = own.some((r) => r.status === 'REVIEW_REQUIRED');
    if (own.length && own.every((r) => r.status === 'SUCCESSFUL')) {
      next = { ...next, allocations: next.allocations.map((a) => (a.id === allocation.id ? { ...a, status: 'COMPLETED' } : a)) };
      const pouch = next.pouches.find((p) => p.id === allocation.pouchId);
      next = notify(next, now, { type: 'completed', title: 'Schedule completed', message: `All ${allocation.releaseCount} releases from ${pouch?.name ?? 'your pocket'} have been sent.`, link: `/allocations/${allocation.id}` });
    } else if (hasReview && allocation.status === 'ACTIVE') {
      next = { ...next, allocations: next.allocations.map((a) => (a.id === allocation.id ? { ...a, status: 'EXCEPTION' } : a)) };
    }
  }
  return next;
}

/* -------------------------------------------------------------------------- */
/* Exceptional refunds                                                         */
/* -------------------------------------------------------------------------- */

/** Money a refund request can cover: unscheduled funds, plus unreleased money of one chosen schedule. */
export function refundableKobo(state: AppState, pouchId: string, allocationId?: string) {
  const unscheduled = pouchBalances(state, pouchId).unscheduledKobo;
  if (!allocationId) return unscheduled;
  const remaining = state.releases.filter((r) => r.allocationId === allocationId && r.status === 'SCHEDULED').reduce((t, r) => t + r.amountKobo, 0);
  return unscheduled + remaining;
}

/** A refund can be asked from the Pouch (`MAIN_POUCH_ID`) or from any pocket. */
export function submitRefund(state: AppState, input: { pouchId: string; allocationId?: string; amountKobo: number; reason: RefundReason; details: string }, at: number): Outcome<string> {
  if (!state.user) return fail(state, 'Not signed in.');
  if (input.pouchId !== MAIN_POUCH_ID && !state.pouches.some((p) => p.id === input.pouchId)) return fail(state, 'Pocket not found.');
  if (!(input.amountKobo > 0)) return fail(state, 'Enter the amount you need back.');
  if (input.amountKobo > refundableKobo(state, input.pouchId, input.allocationId)) return fail(state, 'That is more than can be refunded from here.');
  if (input.details.trim().length < 10) return fail(state, 'Tell us a little more so we can review your request.');
  const [next, refundId, seq] = id(state, 'rfd');
  const refund: RefundRequest = { id: refundId, ref: makeRef('RFD', seq), ...input, details: input.details.trim(), status: 'SUBMITTED', createdAt: iso(at), updatedAt: iso(at) };
  let updated: AppState = { ...next, refunds: [refund, ...next.refunds] };
  updated = audit(updated, 'refund.submitted', 'refund', refundId, at);
  updated = notify(updated, at, { type: 'refund', title: 'Refund request received', message: `We will review your request for ${money(input.amountKobo)} and update you here.`, link: `/refunds/${refundId}` });
  return ok(updated, refundId);
}

/** Admin and partner side of the process. Not part of the mobile app, exposed only to the dev tools. */
export function reviewRefund(state: AppState, refundId: string, decision: 'start_review' | 'approve' | 'reject', at: number): Outcome {
  const refund = state.refunds.find((r) => r.id === refundId);
  if (!refund) return fail(state, 'Refund not found.');
  const set = (s: AppState, status: RefundRequest['status'], reviewNote?: string): AppState => ({
    ...s,
    refunds: s.refunds.map((r) => (r.id === refundId ? { ...r, status, reviewNote: reviewNote ?? r.reviewNote, updatedAt: iso(at) } : r)),
  });
  let next = state;

  if (decision === 'start_review' && refund.status === 'SUBMITTED') {
    next = notify(set(next, 'UNDER_REVIEW'), at, { type: 'refund', title: 'Refund under review', message: 'A reviewer is looking at your request.', link: `/refunds/${refundId}` });
  } else if (decision === 'reject' && (refund.status === 'SUBMITTED' || refund.status === 'UNDER_REVIEW')) {
    next = notify(set(next, 'REJECTED', 'This request does not meet the refund conditions.'), at, { type: 'refund', title: 'Refund request declined', message: 'Your request was not approved. Open it for the reason.', link: `/refunds/${refundId}` });
  } else if (decision === 'approve' && (refund.status === 'SUBMITTED' || refund.status === 'UNDER_REVIEW')) {
    // Approve, then execute: free the money of a cancelled schedule if one was chosen, then send it out.
    next = set(next, 'APPROVED');
    const allocation = refund.allocationId ? next.allocations.find((a) => a.id === refund.allocationId) : undefined;
    if (allocation && allocation.status === 'ACTIVE') {
      const unreleased = next.releases.filter((r) => r.allocationId === allocation.id && r.status === 'SCHEDULED');
      const freed = unreleased.reduce((t, r) => t + r.amountKobo, 0);
      if (freed > 0) {
        [next] = post(next, {
          kind: 'REVERSAL',
          prefix: 'REV',
          pouchId: refund.pouchId,
          at: iso(at),
          memo: 'Unreleased money returned from cancelled schedule',
          relatedId: allocation.id,
          lines: [
            { account: account(refund.pouchId, 'reserved'), amountKobo: -freed },
            { account: account(refund.pouchId, 'unscheduled'), amountKobo: freed },
          ],
        });
      }
      next = {
        ...next,
        allocations: next.allocations.map((a) => (a.id === allocation.id ? { ...a, status: 'CANCELLED' } : a)),
        releases: next.releases.map((r) => (r.allocationId === allocation.id && r.status === 'SCHEDULED' ? { ...r, status: 'REVERSED' } : r)),
      };
    }
    const available = pouchBalances(next, refund.pouchId).unscheduledKobo;
    if (available < refund.amountKobo) {
      next = notify(set(next, 'FAILED', 'The money was no longer available when the refund ran.'), at, { type: 'refund', title: 'Refund could not be completed', message: 'The funds were not available. Your balance is unchanged.', link: `/refunds/${refundId}` });
    } else {
      [next] = post(next, {
        kind: 'REFUND',
        prefix: 'TRX',
        pouchId: refund.pouchId,
        at: iso(at),
        memo: `Refund ${refund.ref}`,
        relatedId: refundId,
        lines: [
          { account: account(refund.pouchId, 'unscheduled'), amountKobo: -refund.amountKobo },
          { account: account(refund.pouchId, 'refunded'), amountKobo: refund.amountKobo },
        ],
      });
      next = notify(set(next, 'COMPLETED'), at, { type: 'refund', title: 'Refund sent', message: `${money(refund.amountKobo)} is on its way to your verified account.`, link: `/refunds/${refundId}` });
    }
    next = audit(next, 'refund.approved', 'refund', refundId, at);
  } else {
    return fail(state, 'This request cannot move that way.');
  }
  return ok(next, undefined);
}

/* -------------------------------------------------------------------------- */
/* Notifications                                                               */
/* -------------------------------------------------------------------------- */

export const markNotificationRead = (state: AppState, notificationId: string, at: number): AppState => ({
  ...state,
  notifications: state.notifications.map((n) => (n.id === notificationId && !n.readAt ? { ...n, readAt: iso(at) } : n)),
});

export const markAllNotificationsRead = (state: AppState, at: number): AppState => ({
  ...state,
  notifications: state.notifications.map((n) => (n.readAt ? n : { ...n, readAt: iso(at) })),
});

export { formatLagosTime };
