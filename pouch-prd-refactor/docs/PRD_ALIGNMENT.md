# Pouch MVP: PRD alignment

How the app maps to `Pouch_MVP.pdf` (v2.0), and the assumptions made where the PRD leaves a decision open.
Everything financial runs through one domain layer in `src/domain`, so the rules live in one place and can be tested:

    npm run check:domain     # 34 checks against the real engine

## Model

| PRD entity | Where it lives |
| --- | --- |
| User, KYC state | `domain/types.ts`, `engine.ts` (`setKycPending`, `setKycResult`) |
| Pouch | container with a name and purpose; balances are never stored |
| Deposit | `initiateDeposit`, `confirmDeposit` (idempotent by provider reference) |
| Scheduled Allocation + Release | `activateAllocation`, `schedule.ts` (release dates, split, lead time) |
| Payout lifecycle | `runBackground` (submit once, verify, retry with the same idempotency key, escalate) |
| Exceptional Refund | `submitRefund`, `reviewRefund` (review side is dev-only) |
| Ledger | `ledger.ts`: balanced transactions, balances derived by summing lines |

The five balance classes in section 6 are derived from the ledger (`pouchBalances`), and the section 7 Pouch state is derived (`pouchBalanceState`). Nothing is a mutable total.

## Screens (PRD section 9)

| PRD screen | Route |
| --- | --- |
| Welcome, Sign up, Sign in, Account verification | `/`, `/auth`, `/otp` |
| KYC | `/kyc`, `/kyc/identity` |
| Bank account verification | `/bank`, `/bank/add` |
| Dashboard | `/(tabs)` |
| Pouch list, Create Pouch, Pouch details | `/(tabs)/pouches`, `/pouches/create`, `/pouches/[id]` |
| Deposit, Deposit confirmation | `/pouches/[id]/deposit`, `/deposits/[id]` |
| Create allocation, Release-day, Release-time, Schedule preview, Confirmation | `/pouches/[id]/allocate/*` (amount, pattern, timing, preview, done) |
| Active schedule details | `/allocations/[id]` |
| Transaction history and details | `/(tabs)/activity`, `/transactions/[ref]` |
| Notifications | `/notifications` |
| Refund request and status | `/refunds`, `/refunds/new`, `/refunds/[id]` |
| Profile and settings | `/(tabs)/profile` |

The administrative interface is a separate web surface and is not part of this app.

## Rules enforced (and where)

- KYC before deposits (FR-002): `initiateDeposit` rejects, and the Deposit screen explains why.
- Deposit any time, any amount, no scheduling needed (FR-004, FR-005): no minimum or maximum in code. Additional deposits never touch active schedules.
- Partial allocation, multiple schedules, atomic reservation (FR-006, FR-007): `activateAllocation` validates against the latest ledger and applies in one step. The store applies writes against a ref, never a stale render.
- Fixed schedules (FR-011): no edit operation exists. The detail screen shows the locked terms.
- Every day or weekdays only, user-selected time in Africa/Lagos (FR-009, FR-010): `lagos.ts` does the conversion by hand (UTC+1, no DST) so it is identical on every device.
- Payouts (FR-012, FR-013): due releases are submitted once; pending is never shown as settled; failures return money to reserve and retry with the original idempotency key; exhausted retries go to review.
- No ordinary withdrawals (FR-015): there is no withdrawal operation or screen. The UI says so where it matters.
- Exceptional refunds (FR-016): request, review, approve or decline, execute, notify. Cancelling a schedule through a refund returns unreleased money first.
- Fees (FR-017): disclosed on the preview, accounted as a separate ledger entry, never taken from scheduled principal. Consent is a required checkbox.
- Verified payout accounts (FR-014): the resolved account name must match the verified identity.

## Assumptions for the open items (section 16)

All in `domain/config.ts` unless noted. Each is a placeholder, not a decision.

- D-03 Fees: a flat ₦100 activation fee, taken once from the unscheduled balance. Because it is kept separate, the largest allocation is the unscheduled balance minus the fee.
- D-04 Limits: each release must be at least ₦100.
- D-05 Calendar: the duration is a number of releases (never ambiguous). Leftover naira goes one naira at a time to the earliest releases. Weekly releases repeat on the weekday of the first release. The first release must be at least 30 minutes away.
- D-06 Retries: 3 attempts, 15 minutes apart, then review.
- D-02 Refunds: eligible from the unscheduled balance, plus the unreleased money of one chosen schedule (which is cancelled). Real eligibility rules are still to be decided.

## Prototype boundaries

- `domain/providers.ts` stands in for the regulated partner (KYC, bank name lookup). An ID number starting with 0 is rejected; an account number ending in an odd digit resolves to someone else's name. The deposit "webhook" and card checkout are simulated in `DepositScreens.tsx`.
- State is in memory and resets on reload. Signing in loads a seeded demo account; creating an account starts empty.
- Developer tools in Profile (development builds only): advance time, fail the next payout, review a refund, reset data.
