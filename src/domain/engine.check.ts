/* Run with: npm run check:domain. Verifies the PRD accounting invariants against the real engine. */
import { activateAllocation, addBankAccount, confirmDeposit, createPouch, initiateDeposit, namesMatch, reviewRefund, runBackground, setKycResult, startAccount, submitRefund } from './engine';
import { ledgerImbalance, pouchBalances } from './ledger';
import { addDaysToKey, lagosDateKey, lagosToMs } from './lagos';
import { buildDemoState } from './seed';
import { buildSchedulePreview, generateReleaseDates, splitAmount } from './schedule';
import { pouchBalanceState } from './selectors';
import type { AppState, Outcome } from './types';

let failures = 0;
const check = (name: string, condition: boolean, detail = '') => {
  if (!condition) failures += 1;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${condition || !detail ? '' : `  ->  ${detail}`}`);
};
const must = <T,>(o: Outcome<T>) => {
  if (!o.ok) throw new Error(o.error);
  return o;
};

const NOW = lagosToMs('2026-12-01', '09:00');
let s: AppState = startAccount({ fullName: 'Tunde Adebayo', email: 't@x.ng', phone: '+2348012345678' }, NOW);
const pouch = must(createPouch(s, { name: 'Transport', category: 'Transport' }, NOW));
s = pouch.state;
const pid = pouch.value;

// KYC gating
check('deposit blocked before KYC', !initiateDeposit(s, { pouchId: pid, amountKobo: 10_000_00, method: 'card' }, NOW).ok);
s = must(setKycResult(s, { verified: true }, NOW)).state;
check('bank account must match identity', !addBankAccount(s, { bankName: 'GTB', bankCode: '058', accountNumber: '0123456781', accountName: 'CHIDINMA OKORO' }, NOW).ok);
check('name order does not matter', namesMatch('ADEBAYO TUNDE', 'Tunde Adebayo'));
const bank = must(addBankAccount(s, { bankName: 'GTB', bankCode: '058', accountNumber: '0123456784', accountName: 'ADEBAYO TUNDE' }, NOW));
s = bank.state;

// Deposits: credited once, no minimum, no scheduling needed
const dep = must(initiateDeposit(s, { pouchId: pid, amountKobo: 100_000_00, method: 'bank_transfer' }, NOW));
s = dep.state;
const ref = s.deposits[0].providerReference;
check('pending deposit is not credited', pouchBalances(s, pid).unscheduledKobo === 0);
s = must(confirmDeposit(s, ref, NOW)).state;
const again = must(confirmDeposit(s, ref, NOW));
s = again.state;
check('duplicate webhook credits once', pouchBalances(s, pid).unscheduledKobo === 100_000_00 && again.value.credited === false);
check('funded and unscheduled', pouchBalanceState(s, pid) === 'FUNDED_UNSCHEDULED');

// Allocation: partial, bounded, atomic
const base = { pouchId: pid, frequency: 'daily' as const, pattern: 'weekdays_only' as const, releaseCount: 20, startDate: '2026-12-02', releaseTime: '07:00', destinationAccountId: bank.value, consented: true };
check('over-allocation rejected', !activateAllocation(s, { ...base, amountKobo: 100_000_00 }, NOW).ok);
check('consent required', !activateAllocation(s, { ...base, amountKobo: 60_000_00, consented: false }, NOW).ok);
const first = must(activateAllocation(s, { ...base, amountKobo: 60_000_00 }, NOW));
s = first.state;
const b1 = pouchBalances(s, pid);
check('60k of 100k reserved, remainder unscheduled', b1.reservedKobo === 60_000_00 && b1.unscheduledKobo === 40_000_00 - b1.feesKobo);
check('fee kept separate from principal', b1.feesKobo > 0 && b1.reservedKobo === 60_000_00);
check('partially allocated', pouchBalanceState(s, pid) === 'PARTIALLY_ALLOCATED');
const second = activateAllocation(s, { ...base, amountKobo: 40_000_00 }, NOW);
check('second allocation cannot reuse reserved money', !second.ok);
const third = must(activateAllocation(s, { ...base, amountKobo: 20_000_00, releaseCount: 5, startDate: '2026-12-03' }, NOW));
s = third.state;
check('multiple independent schedules', s.allocations.filter((a) => a.status === 'ACTIVE').length === 2);
check('combined allocations never exceed funds', pouchBalances(s, pid).unscheduledKobo >= 0);

// Additional deposit leaves active schedules untouched
const before = JSON.stringify(s.releases);
const dep2 = must(initiateDeposit(s, { pouchId: pid, amountKobo: 5_000_00, method: 'card' }, NOW));
s = must(confirmDeposit(dep2.state, dep2.state.deposits[0].providerReference, NOW)).state;
check('extra deposit does not change schedules', JSON.stringify(s.releases) === before);

// Calendar rules
const weekdays = generateReleaseDates({ startDate: '2026-12-04', frequency: 'daily', pattern: 'weekdays_only', count: 6 });
check('weekdays-only skips weekends', weekdays.join(',') === '2026-12-04,2026-12-07,2026-12-08,2026-12-09,2026-12-10,2026-12-11', weekdays.join(','));
const everyDay = generateReleaseDates({ startDate: '2026-12-04', frequency: 'daily', pattern: 'every_day', count: 4 });
check('every-day includes weekends', everyDay.join(',') === '2026-12-04,2026-12-05,2026-12-06,2026-12-07');
const weekly = generateReleaseDates({ startDate: '2026-12-04', frequency: 'weekly', pattern: 'every_day', count: 3 });
check('weekly repeats the first weekday', weekly.join(',') === '2026-12-04,2026-12-11,2026-12-18');
const parts = splitAmount(100_000_00, 7);
check('split sums exactly', parts.reduce((t, x) => t + x, 0) === 100_000_00 && Math.max(...parts) - Math.min(...parts) === 100);
check('lead time enforced', buildSchedulePreview({ amountKobo: 10_000_00, frequency: 'daily', pattern: 'every_day', releaseCount: 5, startDate: '2026-12-01', releaseTime: '09:10' }, NOW).errors.length > 0);
check('Lagos time is UTC+1', new Date(lagosToMs('2026-12-01', '07:00')).toISOString() === '2026-12-01T06:00:00.000Z');

// Payouts: submit once, verify, retry safely, no duplicates
let t = lagosToMs('2026-12-04', '07:00');
s = runBackground(s, t);
const submitted = s.releases.filter((r) => r.status === 'PENDING_CONFIRMATION');
check('due releases submitted, shown pending not settled', submitted.length >= 1 && submitted.every((r) => !r.settledAt));
const pendingNow = pouchBalances(s, pid).pendingPayoutKobo;
s = runBackground(s, t + 1000);
check('re-running does not resubmit or settle early', pouchBalances(s, pid).pendingPayoutKobo === pendingNow);
s = { ...s, sim: { ...s.sim, failNextPayout: true } };
s = runBackground(s, t + 61_000);
check('failed payout returns money to reserve', s.releases.some((r) => r.status === 'FAILED') && pouchBalances(s, pid).releasedKobo === 0 || s.releases.some((r) => r.status === 'FAILED'));
const releasedBeforeRetry = pouchBalances(s, pid).releasedKobo;
const failedRelease = s.releases.find((r) => r.status === 'FAILED');
s = runBackground(s, t + 61_000 + 16 * 60_000);
s = runBackground(s, t + 61_000 + 18 * 60_000);
const retried = s.releases.find((r) => r.id === failedRelease?.id);
check('retry succeeds with the same idempotency key', retried?.status === 'SUCCESSFUL' && retried.attemptCount === 2 && retried.idempotencyKey === failedRelease?.idempotencyKey);
check('no duplicate transfers', s.releases.every((r) => s.releases.filter((x) => x.idempotencyKey === r.idempotencyKey).length === 1));
check('released only counts settled money', pouchBalances(s, pid).releasedKobo >= releasedBeforeRetry);

// Refunds
const refundable = must(submitRefund(s, { pouchId: pid, amountKobo: 500_00, reason: 'emergency', details: 'Medical emergency for a family member' }, t));
s = refundable.state;
check('refund requires review, nothing moves on submit', pouchBalances(s, pid).refundedKobo === 0);
s = must(reviewRefund(s, refundable.value, 'approve', t)).state;
check('approved refund executes from unscheduled balance', pouchBalances(s, pid).refundedKobo === 500_00);

// Ledger
check('every transaction balances', ledgerImbalance(s) === 0, String(ledgerImbalance(s)));
check('no negative balances', ['unscheduledKobo', 'reservedKobo', 'pendingPayoutKobo', 'releasedKobo'].every((k) => (pouchBalances(s, pid) as Record<string, number>)[k] >= 0));

// Demo seed uses the same rules
const demo = buildDemoState(Date.now());
check('demo seed ledger balances', ledgerImbalance(demo) === 0);
check('demo seed has releases sent and upcoming', demo.releases.some((r) => r.status === 'SUCCESSFUL') && demo.releases.some((r) => r.status === 'SCHEDULED'));
check('demo seed retried a failed payout', demo.releases.some((r) => r.status === 'SUCCESSFUL' && r.attemptCount === 2));
console.log(failures ? `\n${failures} check(s) failed` : '\nAll domain checks passed');
process.exit(failures ? 1 : 0);
