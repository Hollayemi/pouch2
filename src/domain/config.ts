/**
 * Values the PRD leaves open (section 16). Each is a placeholder with a single home,
 * so changing a decision never means hunting through screens.
 */

/** D-03: service and provider fees are decided after partner pricing. Placeholder activation fee. */
export const ACTIVATION_FEE_KOBO = 10_000;

/** D-04: smallest release the payout partner can send cost-effectively. Placeholder. */
export const MIN_RELEASE_KOBO = 10_000;

/** D-05: minimum lead time between activation and the first payout. Placeholder. */
export const MIN_LEAD_MINUTES = 30;

/** Upper bound on releases in one schedule, to keep previews and payouts manageable. */
export const MAX_RELEASES = 366;

/** D-06: provider-compatible retry policy. Placeholders. */
export const MAX_PAYOUT_ATTEMPTS = 3;
export const RETRY_AFTER_MS = 15 * 60_000;
/** How long a submitted payout stays pending before the provider outcome is verified. */
export const VERIFY_AFTER_MS = 60_000;
export const UPCOMING_NOTICE_MS = 12 * 3_600_000;
