import type { AppState, LedgerLine, PouchBalances, Transaction, TransactionKind } from './types';

/**
 * The user's Pouch: the one balance that deposits land in. It reuses the per-pocket account layout under a
 * reserved id, so its `unscheduled` account is the money that is funded but not yet allocated to a pocket.
 * Money only leaves it by being allocated to a pocket (or, exceptionally, refunded).
 */
export const MAIN_POUCH_ID = 'main';

/** Per-pocket ledger accounts. Provider inflows sit in a clearing account so every transaction balances. */
export const PROVIDER_CLEARING = 'provider:clearing';
export const account = (pouchId: string, name: 'unscheduled' | 'reserved' | 'pending' | 'released' | 'refunded' | 'fees') => `pouch:${pouchId}:${name}`;

export function nextSeq(state: AppState): [AppState, number] {
  const seq = state.seq + 1;
  return [{ ...state, seq }, seq];
}

/** Human-readable, unique references such as DEP-2K9X1. */
export const makeRef = (prefix: string, seq: number) => `${prefix}-${(100_000 + seq * 7919).toString(36).toUpperCase()}`;

/** Posts a balanced transaction. Throws if the lines do not sum to zero, because that is a bug, not user input. */
export function post(
  state: AppState,
  input: { kind: TransactionKind; prefix: string; pouchId: string; at: string; memo: string; relatedId?: string; lines: LedgerLine[] },
): [AppState, Transaction] {
  const sum = input.lines.reduce((total, line) => total + line.amountKobo, 0);
  if (sum !== 0) throw new Error(`Unbalanced transaction ${input.kind}: ${sum}`);
  const [next, seq] = nextSeq(state);
  const transaction: Transaction = {
    ref: makeRef(input.prefix, seq),
    kind: input.kind,
    pouchId: input.pouchId,
    at: input.at,
    memo: input.memo,
    relatedId: input.relatedId,
    lines: input.lines,
  };
  return [{ ...next, transactions: [...next.transactions, transaction] }, transaction];
}

export function accountBalance(state: AppState, name: string) {
  let total = 0;
  for (const transaction of state.transactions) {
    for (const line of transaction.lines) if (line.account === name) total += line.amountKobo;
  }
  return total;
}

export function pouchBalances(state: AppState, pouchId: string): PouchBalances {
  const unscheduledKobo = accountBalance(state, account(pouchId, 'unscheduled'));
  const reservedKobo = accountBalance(state, account(pouchId, 'reserved'));
  const pendingPayoutKobo = accountBalance(state, account(pouchId, 'pending'));
  const releasedKobo = accountBalance(state, account(pouchId, 'released'));
  const refundedKobo = accountBalance(state, account(pouchId, 'refunded'));
  const feesKobo = accountBalance(state, account(pouchId, 'fees'));
  return {
    confirmedHeldKobo: unscheduledKobo + reservedKobo + pendingPayoutKobo,
    unscheduledKobo,
    reservedKobo,
    pendingPayoutKobo,
    releasedKobo,
    refundedKobo,
    feesKobo,
    totalDepositedKobo: unscheduledKobo + reservedKobo + pendingPayoutKobo + releasedKobo + refundedKobo + feesKobo,
  };
}

const ZERO: PouchBalances = {
  confirmedHeldKobo: 0,
  unscheduledKobo: 0,
  reservedKobo: 0,
  pendingPayoutKobo: 0,
  releasedKobo: 0,
  refundedKobo: 0,
  feesKobo: 0,
  totalDepositedKobo: 0,
};

/** Balances of the user's Pouch: funded money that has not been allocated to a pocket yet. */
export const mainBalances = (state: AppState): PouchBalances => pouchBalances(state, MAIN_POUCH_ID);

/** Sum across the pockets only. The Pouch itself is `mainBalances`. */
export function totalBalances(state: AppState): PouchBalances {
  return state.pouches.reduce((sum, pouch) => {
    const b = pouchBalances(state, pouch.id);
    return {
      confirmedHeldKobo: sum.confirmedHeldKobo + b.confirmedHeldKobo,
      unscheduledKobo: sum.unscheduledKobo + b.unscheduledKobo,
      reservedKobo: sum.reservedKobo + b.reservedKobo,
      pendingPayoutKobo: sum.pendingPayoutKobo + b.pendingPayoutKobo,
      releasedKobo: sum.releasedKobo + b.releasedKobo,
      refundedKobo: sum.refundedKobo + b.refundedKobo,
      feesKobo: sum.feesKobo + b.feesKobo,
      totalDepositedKobo: sum.totalDepositedKobo + b.totalDepositedKobo,
    };
  }, ZERO);
}

/** Sum of every ledger line in the system. Must be zero. Used by tests and the dev tools. */
export const ledgerImbalance = (state: AppState) =>
  state.transactions.reduce((total, tx) => total + tx.lines.reduce((sum, line) => sum + line.amountKobo, 0), 0);
