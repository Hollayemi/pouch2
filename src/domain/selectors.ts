import { MAIN_POUCH_ID, account, pouchBalances } from './ledger';
import type { AppState, Release, PouchBalanceState } from './types';

/** PRD section 7 balance classification, derived from the ledger and payout states. */
export function pouchBalanceState(state: AppState, pouchId: string): PouchBalanceState {
  const b = pouchBalances(state, pouchId);
  const hasException = state.releases.some((r) => r.pouchId === pouchId && r.status === 'REVIEW_REQUIRED');
  if (hasException) return 'EXCEPTION';
  const committed = b.reservedKobo + b.pendingPayoutKobo;
  if (b.unscheduledKobo > 0 && committed > 0) return 'PARTIALLY_ALLOCATED';
  if (committed > 0) return 'FULLY_ALLOCATED';
  if (b.unscheduledKobo > 0) return 'FUNDED_UNSCHEDULED';
  return 'UNFUNDED';
}

export function allocationProgress(state: AppState, allocationId: string) {
  const releases = state.releases.filter((r) => r.allocationId === allocationId).sort((a, b) => a.index - b.index);
  const sent = releases.filter((r) => r.status === 'SUCCESSFUL');
  const pending = releases.filter((r) => r.status === 'PENDING_CONFIRMATION' || r.status === 'PROCESSING');
  const next = releases.find((r) => r.status === 'SCHEDULED' || r.status === 'FAILED' || r.status === 'PENDING_CONFIRMATION');
  return {
    releases,
    sentCount: sent.length,
    pendingCount: pending.length,
    sentKobo: sent.reduce((t, r) => t + r.amountKobo, 0),
    totalKobo: releases.reduce((t, r) => t + r.amountKobo, 0),
    next,
  };
}

/** The soonest upcoming or in-flight release across all active schedules. */
export function nextRelease(state: AppState): Release | undefined {
  const active = new Set(state.allocations.filter((a) => a.status === 'ACTIVE' || a.status === 'EXCEPTION').map((a) => a.id));
  return state.releases
    .filter((r) => active.has(r.allocationId) && (r.status === 'SCHEDULED' || r.status === 'PENDING_CONFIRMATION' || r.status === 'FAILED'))
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt))[0];
}

export const unreadCount = (state: AppState) => state.notifications.filter((n) => !n.readAt).length;

export type SetupStep = { key: 'kyc' | 'bank' | 'deposit' | 'pocket' | 'allocate' | 'schedule'; title: string; hint: string; done: boolean; route: string };

/** The onboarding checklist the dashboard shows. Derived from real state, so it can never drift. */
export function setupSteps(state: AppState): SetupStep[] {
  return [
    { key: 'kyc', title: 'Verify your identity', hint: 'Required before you can add money', done: state.user?.kycStatus === 'verified', route: '/kyc' },
    { key: 'bank', title: 'Add a payout account', hint: 'Where your releases are sent', done: state.bankAccounts.some((b) => b.verificationStatus === 'verified'), route: '/bank/add' },
    { key: 'deposit', title: 'Add money to your Pouch', hint: 'Any amount, any time', done: state.deposits.some((d) => d.status === 'confirmed'), route: '/deposit' },
    { key: 'pocket', title: 'Create a pocket', hint: 'Feeding, Wifi, Rent: one for each need', done: state.pouches.length > 0, route: '/pouches/create' },
    { key: 'allocate', title: 'Allocate money to a pocket', hint: 'Move money from your Pouch into a pocket', done: state.transactions.some((t) => t.kind === 'POCKET_FUNDING'), route: '/fund-pocket' },
    { key: 'schedule', title: 'Schedule your releases', hint: 'Choose when a pocket pays out to you', done: state.allocations.length > 0, route: '/allocate' },
  ];
}

/** "Pouch" for the user's main balance, otherwise the pocket's own name. */
export const holderName = (state: AppState, pouchId: string) =>
  pouchId === MAIN_POUCH_ID ? 'Pouch' : state.pouches.find((p) => p.id === pouchId)?.name ?? 'Pocket';

export type HistoryKind = 'deposit' | 'funding' | 'fee' | 'reservation' | 'payout' | 'refund' | 'reversal';
export type HistoryStatus = 'pending' | 'completed' | 'failed' | 'review';

export type HistoryItem = {
  ref: string;
  kind: HistoryKind;
  title: string;
  subtitle: string;
  amountKobo: number;
  direction: 'in' | 'out' | 'neutral';
  status: HistoryStatus;
  at: string;
  pouchId: string;
  pouchName: string;
};

/** PRD FR-019: one traceable list of deposits, fees, reservations, payouts, failures, refunds and reversals. */
export function history(state: AppState): HistoryItem[] {
  const nameOf = (pouchId: string) => holderName(state, pouchId);
  const items: HistoryItem[] = [];

  for (const d of state.deposits) {
    items.push({
      ref: d.ref,
      kind: 'deposit',
      title: 'Deposit',
      subtitle: `Pouch · ${d.method === 'card' ? 'Debit card' : 'Bank transfer'}`,
      amountKobo: d.amountKobo,
      direction: 'in',
      status: d.status === 'confirmed' ? 'completed' : d.status === 'failed' ? 'failed' : 'pending',
      at: d.confirmedAt ?? d.createdAt,
      pouchId: MAIN_POUCH_ID,
      pouchName: nameOf(MAIN_POUCH_ID),
    });
  }

  for (const tx of state.transactions) {
    if (tx.kind === 'POCKET_FUNDING') {
      items.push({ ref: tx.ref, kind: 'funding', title: 'Allocated to pocket', subtitle: `Pouch to ${nameOf(tx.pouchId)}`, amountKobo: tx.lines.find((l) => l.amountKobo > 0)?.amountKobo ?? 0, direction: 'neutral', status: 'completed', at: tx.at, pouchId: tx.pouchId, pouchName: nameOf(tx.pouchId) });
    } else if (tx.kind === 'FEE') {
      items.push({ ref: tx.ref, kind: 'fee', title: 'Activation fee', subtitle: nameOf(tx.pouchId), amountKobo: tx.lines.find((l) => l.amountKobo > 0 && l.account.endsWith(':fees'))?.amountKobo ?? 0, direction: 'out', status: 'completed', at: tx.at, pouchId: tx.pouchId, pouchName: nameOf(tx.pouchId) });
    } else if (tx.kind === 'RESERVATION') {
      items.push({ ref: tx.ref, kind: 'reservation', title: 'Reserved for schedule', subtitle: nameOf(tx.pouchId), amountKobo: tx.lines.find((l) => l.amountKobo > 0)?.amountKobo ?? 0, direction: 'neutral', status: 'completed', at: tx.at, pouchId: tx.pouchId, pouchName: nameOf(tx.pouchId) });
    } else if (tx.kind === 'REVERSAL') {
      items.push({ ref: tx.ref, kind: 'reversal', title: 'Returned to pocket balance', subtitle: nameOf(tx.pouchId), amountKobo: tx.lines.find((l) => l.amountKobo > 0)?.amountKobo ?? 0, direction: 'neutral', status: 'completed', at: tx.at, pouchId: tx.pouchId, pouchName: nameOf(tx.pouchId) });
    }
  }

  for (const r of state.releases) {
    if (r.status === 'SCHEDULED' || r.status === 'REVERSED') continue;
    const status: HistoryStatus = r.status === 'SUCCESSFUL' ? 'completed' : r.status === 'FAILED' ? 'failed' : r.status === 'REVIEW_REQUIRED' ? 'review' : 'pending';
    items.push({
      ref: r.payoutRef,
      kind: 'payout',
      title: 'Release to bank',
      subtitle: nameOf(r.pouchId),
      amountKobo: r.amountKobo,
      direction: 'out',
      status,
      at: r.settledAt ?? r.failedAt ?? r.submittedAt ?? r.scheduledAt,
      pouchId: r.pouchId,
      pouchName: nameOf(r.pouchId),
    });
  }

  for (const f of state.refunds) {
    items.push({
      ref: f.ref,
      kind: 'refund',
      title: 'Exceptional refund',
      subtitle: nameOf(f.pouchId),
      amountKobo: f.amountKobo,
      direction: 'out',
      status: f.status === 'COMPLETED' ? 'completed' : f.status === 'REJECTED' || f.status === 'FAILED' ? 'failed' : 'pending',
      at: f.updatedAt,
      pouchId: f.pouchId,
      pouchName: nameOf(f.pouchId),
    });
  }

  return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export function ledgerFor(state: AppState, item: HistoryItem) {
  const deposit = state.deposits.find((d) => d.ref === item.ref);
  const release = state.releases.find((r) => r.payoutRef === item.ref);
  const refund = state.refunds.find((r) => r.ref === item.ref);
  const relatedIds = new Set([item.ref, deposit?.id, release?.id, refund?.id].filter(Boolean) as string[]);
  return state.transactions.filter((tx) => relatedIds.has(tx.ref) || (tx.relatedId && relatedIds.has(tx.relatedId)));
}

export const accountLabel = (name: string) => {
  if (name.startsWith('provider:')) return 'Provider (incoming)';
  const kind = name.split(':')[2];
  if (name.startsWith(`pouch:${MAIN_POUCH_ID}:`)) return 'Your Pouch';
  return { unscheduled: 'Pocket balance', reserved: 'Reserved for schedules', pending: 'Pending payout', released: 'Released', refunded: 'Refunded', fees: 'Fees' }[kind] ?? kind;
};

export { account };
