import {
  activateAllocation,
  addBankAccount,
  confirmDeposit,
  createPouch,
  fundPocket,
  initiateDeposit,
  runBackground,
  setKycResult,
  startAccount,
} from './engine';
import { addDaysToKey, lagosDateKey } from './lagos';
import { markAllNotificationsRead } from './engine';
import type { AppState, Outcome } from './types';

const DAY = 86_400_000;

function must<T>(outcome: Outcome<T>): { state: AppState; value: T } {
  if (!outcome.ok) throw new Error(`Seed failed: ${outcome.error}`);
  return { state: outcome.state, value: outcome.value };
}

/** A new, empty account straight after sign up. KYC not started, nothing deposited. */
export const buildFreshState = (details: { fullName: string; email: string; phone: string }, now: number): AppState => startAccount(details, now);

/**
 * A lived-in demo account. It is produced by running the real engine over the past two weeks, so every
 * balance, release and notification comes from the same rules the live app uses.
 */
export function buildDemoState(now: number): AppState {
  let s = startAccount({ fullName: 'Tunde Adebayo', email: 'tunde@pouch.ng', phone: '+234 801 234 5678' }, now - 14 * DAY);
  s = must(setKycResult(s, { verified: true }, now - 14 * DAY + 3_600_000)).state;
  s = must(addBankAccount(s, { bankName: 'GTBank', bankCode: '058', accountNumber: '0123456784', accountName: 'ADEBAYO TUNDE' }, now - 13 * DAY)).state;

  const pockets: Record<string, string> = {};
  for (const [key, name, category] of [['rent', 'Monthly Rent', 'Rent'], ['feeding', 'Campus Feeding', 'Feeding'], ['transport', 'Work Transport', 'Transport']] as const) {
    const created = must(createPouch(s, { name, category }, now - 12 * DAY));
    s = created.state;
    pockets[key] = created.value;
  }

  // Money always arrives in the Pouch first, then is allocated to a pocket.
  const deposit = (amountNaira: number, method: 'bank_transfer' | 'card', at: number) => {
    const started = must(initiateDeposit(s, { amountKobo: amountNaira * 100, method }, at));
    s = started.state;
    const providerReference = s.deposits.find((d) => d.id === started.value)!.providerReference;
    s = must(confirmDeposit(s, providerReference, at + 90_000)).state;
  };
  const allocate = (pocketKey: string, amountNaira: number, at: number) => {
    s = must(fundPocket(s, { pouchId: pockets[pocketKey], amountKobo: amountNaira * 100 }, at)).state;
  };
  deposit(60_000, 'bank_transfer', now - 10 * DAY);
  allocate('transport', 60_000, now - 10 * DAY + 600_000);
  deposit(30_000, 'card', now - 9 * DAY);
  allocate('feeding', 30_000, now - 9 * DAY + 600_000);
  deposit(250_000, 'bank_transfer', now - 8 * DAY);
  allocate('rent', 250_000, now - 8 * DAY + 600_000);
  // Left in the Pouch on purpose, so the demo shows money waiting to be allocated.
  deposit(45_000, 'bank_transfer', now - 1 * DAY);

  const destination = s.bankAccounts[0].id;
  const today = lagosDateKey(now);

  s = must(activateAllocation(s, {
    pouchId: pockets.transport,
    amountKobo: 37_500 * 100,
    frequency: 'daily',
    pattern: 'weekdays_only',
    releaseCount: 15,
    startDate: addDaysToKey(today, -5),
    releaseTime: '07:00',
    destinationAccountId: destination,
    consented: true,
  }, now - 6 * DAY)).state;

  s = must(activateAllocation(s, {
    pouchId: pockets.feeding,
    amountKobo: 20_000 * 100,
    frequency: 'daily',
    pattern: 'every_day',
    releaseCount: 20,
    startDate: addDaysToKey(today, -3),
    releaseTime: '08:00',
    destinationAccountId: destination,
    consented: true,
  }, now - 4 * DAY)).state;

  // Replay the worker hour by hour. One payout fails and is retried, so the history shows both outcomes.
  const failAt = now - 2 * DAY;
  for (let t = now - 6 * DAY; t <= now; t += 3_600_000) {
    if (t >= failAt && t < failAt + 3_600_000) s = { ...s, sim: { ...s.sim, failNextPayout: true } };
    s = runBackground(s, t);
  }
  s = { ...s, sim: { ...s.sim, failNextPayout: false } };

  // Older notifications are read, the latest few are not.
  const cutoff = now - 2 * DAY;
  s = { ...s, notifications: s.notifications.map((n) => (Date.parse(n.createdAt) < cutoff ? { ...n, readAt: n.createdAt } : n)) };
  return s;
}

export { markAllNotificationsRead };
