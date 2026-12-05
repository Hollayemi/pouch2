import { ACTIVATION_FEE_KOBO, MAX_RELEASES, MIN_LEAD_MINUTES, MIN_RELEASE_KOBO } from './config';
import { addDaysToKey, isWeekendKey, lagosToMs, nextWeekdayKey } from './lagos';
import type { Frequency, ReleasePattern } from './types';

/**
 * Release dates in Lagos calendar keys.
 *  - Every day: Monday to Sunday, public holidays included.
 *  - Weekdays only: Monday to Friday. Weekday public holidays are still attempted.
 *  - Weekly: one release a week, on the weekday of the first release.
 * `count` is the number of releases, so the duration is never ambiguous (PRD D-05).
 */
export function generateReleaseDates(input: { startDate: string; frequency: Frequency; pattern: ReleasePattern; count: number }) {
  const { frequency, pattern, count } = input;
  const dates: string[] = [];
  let cursor = pattern === 'weekdays_only' ? nextWeekdayKey(input.startDate) : input.startDate;

  while (dates.length < count) {
    if (frequency === 'weekly') {
      dates.push(cursor);
      cursor = addDaysToKey(cursor, 7);
    } else {
      if (pattern !== 'weekdays_only' || !isWeekendKey(cursor)) dates.push(cursor);
      cursor = addDaysToKey(cursor, 1);
    }
  }
  return dates;
}

/**
 * Splits an allocation across releases. Whole naira where the total is a whole-naira amount;
 * the remainder goes one naira at a time to the earliest releases, so the parts always sum
 * to the allocation exactly (PRD D-05: rounding and remainders).
 */
export function splitAmount(totalKobo: number, count: number) {
  if (count <= 0 || totalKobo <= 0) return [];
  const unit = totalKobo % 100 === 0 ? 100 : 1;
  const units = totalKobo / unit;
  const base = Math.floor(units / count);
  const remainder = units % count;
  return Array.from({ length: count }, (_, index) => (base + (index < remainder ? 1 : 0)) * unit);
}

export type SchedulePreviewInput = {
  amountKobo: number;
  frequency: Frequency;
  pattern: ReleasePattern;
  releaseCount: number;
  startDate: string;
  releaseTime: string;
};

export type PreviewRelease = { index: number; dateKey: string; scheduledMs: number; amountKobo: number };

export type SchedulePreview = {
  releases: PreviewRelease[];
  firstDate: string | null;
  lastDate: string | null;
  smallestKobo: number;
  largestKobo: number;
  feeKobo: number;
  errors: string[];
};

export function buildSchedulePreview(input: SchedulePreviewInput, now: number, opts: { unscheduledKobo?: number } = {}): SchedulePreview {
  const errors: string[] = [];
  const { amountKobo, releaseCount } = input;

  if (!(amountKobo > 0)) errors.push('Enter an amount to allocate.');
  if (opts.unscheduledKobo !== undefined && amountKobo + ACTIVATION_FEE_KOBO > opts.unscheduledKobo && amountKobo > 0) {
    errors.push('The allocation and activation fee are more than your unscheduled balance.');
  }
  if (!(releaseCount >= 1)) errors.push('Choose at least one release.');
  if (releaseCount > MAX_RELEASES) errors.push(`A schedule can have at most ${MAX_RELEASES} releases.`);

  const valid = amountKobo > 0 && releaseCount >= 1 && releaseCount <= MAX_RELEASES;
  const amounts = valid ? splitAmount(amountKobo, releaseCount) : [];
  const dates = valid ? generateReleaseDates({ startDate: input.startDate, frequency: input.frequency, pattern: input.pattern, count: releaseCount }) : [];

  const releases = dates.map((dateKey, index) => ({
    index,
    dateKey,
    scheduledMs: lagosToMs(dateKey, input.releaseTime),
    amountKobo: amounts[index],
  }));

  const smallestKobo = amounts.length ? Math.min(...amounts) : 0;
  const largestKobo = amounts.length ? Math.max(...amounts) : 0;
  if (valid && smallestKobo < MIN_RELEASE_KOBO) errors.push('Each release must be at least ₦100. Reduce the number of releases.');
  if (releases.length && releases[0].scheduledMs < now + MIN_LEAD_MINUTES * 60_000) {
    errors.push(`The first release must be at least ${MIN_LEAD_MINUTES} minutes from now.`);
  }

  return {
    releases,
    firstDate: dates[0] ?? null,
    lastDate: dates[dates.length - 1] ?? null,
    smallestKobo,
    largestKobo,
    feeKobo: ACTIVATION_FEE_KOBO,
    errors,
  };
}
