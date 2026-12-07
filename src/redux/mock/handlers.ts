import {
  activateAllocation,
  addBankAccount,
  confirmDeposit,
  createPouch,
  failDeposit,
  fundPocket,
  initiateDeposit,
  markAllNotificationsRead,
  markNotificationRead,
  namesMatch,
  refundableKobo,
  reviewRefund,
  setKycPending,
  setKycResult,
  submitRefund,
} from "../../domain/engine";
import { MAIN_POUCH_ID, ledgerImbalance, mainBalances, pouchBalances, totalBalances } from "../../domain/ledger";
import { NIGERIAN_BANKS, mockProvider } from "../../domain/providers";
import { buildSchedulePreview } from "../../domain/schedule";
import { allocationProgress, history, holderName, ledgerFor, nextRelease, pouchBalanceState, setupSteps, unreadCount } from "../../domain/selectors";
import type { Allocation, AppState, DepositMethod, Frequency, RefundReason, ReleasePattern } from "../../domain/types";
import { API_ROUTES } from "../config/apiRoutes";
import type {
  DevState,
  Me,
  Overview,
  PocketDetail,
  PocketSummary,
  RefundSummary,
  ScheduleDetail,
  ScheduleSummary,
  TransactionDetail,
} from "../types";
import { db } from "./db";
import { badRequest, commit, int, notFound, route, str } from "./router";

const ACCESS_TOKEN = "mock-access-token";
const OTP_SECONDS = 60;

/* ------------------------------------------------------------------ */
/* Shapers: how engine state becomes the response bodies in ../types   */
/* ------------------------------------------------------------------ */

const needUser = (state: AppState) => {
  if (!state.user) throw badRequest("Not signed in.");
  return state.user;
};

const pocketSummary = (state: AppState, pocketId: string): PocketSummary => {
  const pocket = state.pouches.find((p) => p.id === pocketId);
  if (!pocket) throw notFound("That pocket doesn't exist.");
  return { pocket, balances: pouchBalances(state, pocketId), state: pouchBalanceState(state, pocketId) };
};

const scheduleSummary = (state: AppState, allocation: Allocation): ScheduleSummary => {
  const { releases: _releases, ...progress } = allocationProgress(state, allocation.id);
  return { allocation, pocketName: holderName(state, allocation.pouchId), progress };
};

const schedulesFor = (state: AppState, filter: (a: Allocation) => boolean) =>
  state.allocations
    .filter(filter)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((a) => scheduleSummary(state, a));

/** The deposit page's bank-transfer details. The account number is derived from the provider reference. */
const transferFor = (state: AppState, providerReference: string) => ({
  bankName: "Wema Bank",
  accountNumber: `7${providerReference.replace(/\D/g, "").padEnd(9, "0").slice(0, 9)}`,
  accountName: `POUCH / ${(state.user?.fullName ?? "").toUpperCase()}`,
});

const devState = (): DevState => ({
  failNextPayout: db.get().sim.failNextPayout,
  ledgerImbalance: ledgerImbalance(db.get()),
  clockOffsetMs: db.clockOffsetMs(),
});

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

export function registerHandlers() {
  /* ---- Auth (public) ---- */

  // Demo mode: any credentials open the seeded demo account. A real backend checks them.
  route("POST", API_ROUTES.auth.login, ({ body }) => {
    const identifier = str(body.identifier).trim();
    const password = str(body.password);
    if (!identifier || !password) throw badRequest("Enter your email or phone number and your password.");
    db.loadDemo();
    return { user: needUser(db.get()), accessToken: ACCESS_TOKEN };
  }, { public: true });

  route("POST", API_ROUTES.auth.register, ({ body }) => {
    const details = { fullName: str(body.fullName).trim(), email: str(body.email).trim(), phone: str(body.phone).trim() };
    const problems: string[] = [];
    if (details.fullName.length < 2) problems.push("Enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(details.email)) problems.push("Enter a valid email address.");
    if (str(body.password).length < 8) problems.push("Your password needs at least 8 characters.");
    if (problems.length) throw badRequest(...problems);
    db.setPendingSignup(details);
    return { contact: details.email, expiresInSeconds: OTP_SECONDS };
  }, { public: true });

  // Demo mode: any six digits are accepted.
  route("POST", API_ROUTES.auth.verifyOtp, ({ body }) => {
    if (!/^\d{6}$/.test(str(body.code))) throw badRequest("Enter the 6-digit code.");
    if (str(body.purpose) !== "signup") return { verified: true };
    const details = db.getPendingSignup();
    if (!details) throw badRequest("Start sign up again to get a new code.");
    db.loadFresh(details);
    db.setPendingSignup(null);
    return { verified: true, auth: { user: needUser(db.get()), accessToken: ACCESS_TOKEN } };
  }, { public: true });

  route("POST", API_ROUTES.auth.resendOtp, ({ body }) => ({ contact: str(body.contact), expiresInSeconds: OTP_SECONDS }), { public: true });

  route("POST", API_ROUTES.auth.forgotPassword, ({ body }) => {
    const email = str(body.email).trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw badRequest("Enter a valid email address.");
    return { contact: email, expiresInSeconds: OTP_SECONDS };
  }, { public: true });

  /* ---- Me ---- */

  route("GET", API_ROUTES.users.me, (): Me => {
    const state = db.get();
    return {
      user: needUser(state),
      bankAccountCount: state.bankAccounts.length,
      unreadNotifications: unreadCount(state),
      hasRefundInReview: state.refunds.some((r) => r.status === "SUBMITTED" || r.status === "UNDER_REVIEW"),
    };
  });

  /* ---- KYC ---- */

  route("POST", API_ROUTES.kyc.identity, async ({ body }) => {
    const idType = body.idType === "NIN" ? "NIN" : "BVN";
    const idNumber = str(body.idNumber);
    commit(setKycPending(db.get(), idType));
    const result = await mockProvider.verifyIdentity({ idType, idNumber });
    commit(setKycResult(db.get(), result, db.now()));
    return { ...result, user: needUser(db.get()) };
  });

  /* ---- Bank ---- */

  route("GET", API_ROUTES.bank.banks, () => ({ banks: NIGERIAN_BANKS }));

  route("GET", API_ROUTES.bank.accounts, () => ({ accounts: db.get().bankAccounts }));

  route("POST", API_ROUTES.bank.resolve, async ({ body }) => {
    const accountNumber = str(body.accountNumber);
    if (!/^\d{10}$/.test(accountNumber)) throw badRequest("An account number has 10 digits.");
    const fullName = needUser(db.get()).fullName;
    const { accountName } = await mockProvider.resolveAccount({ accountNumber, fullName });
    return { accountName, matchesProfile: namesMatch(accountName, fullName) };
  });

  route("POST", API_ROUTES.bank.accounts, ({ body }) => {
    const id = commit(
      addBankAccount(db.get(), { bankName: str(body.bankName), bankCode: str(body.bankCode), accountNumber: str(body.accountNumber), accountName: str(body.accountName) }, db.now()),
    );
    return db.get().bankAccounts.find((b) => b.id === id);
  });

  /* ---- Overview (Home) ---- */

  route("GET", API_ROUTES.overview.summary, (): Overview => {
    const state = db.get();
    const upcoming = nextRelease(state);
    const active = schedulesFor(state, (a) => a.status === "ACTIVE" || a.status === "EXCEPTION");
    return {
      serverTime: new Date(db.now()).toISOString(),
      user: needUser(state),
      pouch: mainBalances(state),
      pockets: totalBalances(state),
      pocketCount: state.pouches.length,
      hasVerifiedBank: state.bankAccounts.some((b) => b.verificationStatus === "verified"),
      setup: setupSteps(state),
      nextRelease: upcoming ? { ...upcoming, pocketName: holderName(state, upcoming.pouchId) } : undefined,
      activeSchedules: active.slice(0, 3),
      activeScheduleCount: active.length,
      recent: history(state).slice(0, 4),
      unreadNotifications: unreadCount(state),
    };
  });

  /* ---- Pouch ---- */

  route("GET", API_ROUTES.pouch.balance, () => ({ balances: mainBalances(db.get()) }));

  route("POST", API_ROUTES.pouch.deposits, ({ body }) => {
    const method: DepositMethod = body.method === "card" ? "card" : "bank_transfer";
    const id = commit(initiateDeposit(db.get(), { amountKobo: int(body.amountKobo), method }, db.now()));
    return db.get().deposits.find((d) => d.id === id);
  });

  route("GET", API_ROUTES.pouch.deposit(":id"), ({ params }) => {
    const state = db.get();
    const deposit = state.deposits.find((d) => d.id === params.id);
    if (!deposit) throw notFound("That deposit doesn't exist.");
    return {
      deposit,
      pouch: mainBalances(state),
      transfer: deposit.method === "bank_transfer" && deposit.status === "pending" ? transferFor(state, deposit.providerReference) : undefined,
    };
  });

  route("POST", API_ROUTES.pouch.fundPocket, ({ body }) => {
    const pocketId = str(body.pocketId);
    const ref = commit(fundPocket(db.get(), { pouchId: pocketId, amountKobo: int(body.amountKobo) }, db.now()));
    return { ref, pouch: mainBalances(db.get()), pocket: pocketSummary(db.get(), pocketId) };
  });

  /* ---- Pockets ---- */

  route("GET", API_ROUTES.pockets.list, () => {
    const state = db.get();
    return { pockets: state.pouches.map((p) => pocketSummary(state, p.id)) };
  });

  route("POST", API_ROUTES.pockets.create, ({ body }) => {
    const id = commit(createPouch(db.get(), { name: str(body.name), category: str(body.category) }, db.now()));
    return db.get().pouches.find((p) => p.id === id);
  });

  route("GET", API_ROUTES.pockets.detail(":id"), ({ params }): PocketDetail => {
    const state = db.get();
    return {
      ...pocketSummary(state, params.id),
      pouchAvailableKobo: mainBalances(state).unscheduledKobo,
      schedules: schedulesFor(state, (a) => a.pouchId === params.id),
      recent: history(state).filter((item) => item.pouchId === params.id).slice(0, 5),
    };
  });

  /* ---- Schedules ---- */

  route("GET", API_ROUTES.schedules.list, ({ query }) => ({
    schedules: schedulesFor(db.get(), (a) => (!query.pocketId || a.pouchId === query.pocketId) && (!query.status || a.status === query.status)),
  }));

  const scheduleInput = (body: Record<string, unknown>) => ({
    pouchId: str(body.pocketId),
    amountKobo: int(body.amountKobo),
    frequency: (body.frequency === "weekly" ? "weekly" : "daily") as Frequency,
    pattern: (body.pattern === "every_day" ? "every_day" : "weekdays_only") as ReleasePattern,
    releaseCount: int(body.releaseCount),
    startDate: str(body.startDate),
    releaseTime: str(body.releaseTime),
  });

  route("POST", API_ROUTES.schedules.preview, ({ body }) => {
    const input = scheduleInput(body);
    const state = db.get();
    if (!state.pouches.some((p) => p.id === input.pouchId)) throw notFound("That pocket doesn't exist.");
    return buildSchedulePreview(input, db.now(), { unscheduledKobo: pouchBalances(state, input.pouchId).unscheduledKobo });
  });

  route("POST", API_ROUTES.schedules.create, ({ body }) => {
    const allocationId = commit(
      activateAllocation(db.get(), { ...scheduleInput(body), destinationAccountId: str(body.destinationAccountId), consented: body.consented === true }, db.now()),
    );
    return { allocationId };
  });

  route("GET", API_ROUTES.schedules.detail(":id"), ({ params }): ScheduleDetail => {
    const state = db.get();
    const allocation = state.allocations.find((a) => a.id === params.id);
    if (!allocation) throw notFound("That schedule doesn't exist.");
    return {
      allocation,
      pocketName: holderName(state, allocation.pouchId),
      progress: allocationProgress(state, allocation.id),
      destination: state.bankAccounts.find((b) => b.id === allocation.destinationAccountId) ?? null,
    };
  });

  /* ---- Refunds ---- */

  const refundSummary = (state: AppState, id: string): RefundSummary => {
    const refund = state.refunds.find((r) => r.id === id);
    if (!refund) throw notFound("That refund request doesn't exist.");
    return { refund, holderName: holderName(state, refund.pouchId) };
  };

  route("GET", API_ROUTES.refunds.list, () => {
    const state = db.get();
    return { refunds: state.refunds.map((r) => refundSummary(state, r.id)) };
  });

  // Registered before the `:id` route so "eligibility" is not read as an id.
  route("GET", API_ROUTES.refunds.eligibility, ({ query }) => ({
    refundableKobo: refundableKobo(db.get(), query.holderId ?? MAIN_POUCH_ID, query.allocationId || undefined),
  }));

  route("POST", API_ROUTES.refunds.create, ({ body }) => {
    const id = commit(
      submitRefund(
        db.get(),
        {
          pouchId: str(body.holderId),
          allocationId: str(body.allocationId) || undefined,
          amountKobo: int(body.amountKobo),
          reason: str(body.reason) as RefundReason,
          details: str(body.details),
        },
        db.now(),
      ),
    );
    return refundSummary(db.get(), id);
  });

  route("GET", API_ROUTES.refunds.detail(":id"), ({ params }) => refundSummary(db.get(), params.id));

  /* ---- Transactions (Activity) ---- */

  route("GET", API_ROUTES.transactions.list, ({ query }) => {
    const kinds = query.kinds ? new Set(query.kinds.split(",")) : null;
    let items = history(db.get()).filter((i) => (!kinds || kinds.has(i.kind)) && (!query.pocketId || i.pouchId === query.pocketId));
    if (query.limit) items = items.slice(0, Number(query.limit));
    return { items };
  });

  route("GET", API_ROUTES.transactions.detail(":ref"), ({ params }): TransactionDetail => {
    const state = db.get();
    const item = history(state).find((h) => h.ref === params.ref);
    if (!item) throw notFound("That transaction doesn't exist.");
    const deposit = state.deposits.find((d) => d.ref === item.ref);
    const release = state.releases.find((r) => r.payoutRef === item.ref);
    const refund = state.refunds.find((r) => r.ref === item.ref);
    const allocation = release && state.allocations.find((a) => a.id === release.allocationId);
    const bank = allocation && state.bankAccounts.find((b) => b.id === allocation.destinationAccountId);
    return {
      item,
      lines: ledgerFor(state, item).flatMap((tx) => tx.lines.map((line) => ({ ...line, ref: tx.ref, memo: tx.memo }))),
      deposit,
      release,
      refund,
      allocation,
      bank,
    };
  });

  /* ---- Notifications ---- */

  route("GET", API_ROUTES.notifications.list, () => {
    const state = db.get();
    return { notifications: state.notifications, unread: unreadCount(state) };
  });

  route("PATCH", API_ROUTES.notifications.read(":id"), ({ params }) => {
    db.set(markNotificationRead(db.get(), params.id, db.now()));
    return null;
  });

  route("POST", API_ROUTES.notifications.readAll, () => {
    db.set(markAllNotificationsRead(db.get(), db.now()));
    return null;
  });

  /* ---- Dev (demo mode only) ---- */

  route("GET", API_ROUTES.dev.state, () => devState());

  route("POST", API_ROUTES.dev.advance, ({ body }) => {
    db.advance(int(body.ms));
    return devState();
  });

  route("POST", API_ROUTES.dev.reset, () => {
    db.loadDemo();
    return devState();
  });

  route("POST", API_ROUTES.dev.failNextPayout, () => {
    const state = db.get();
    db.set({ ...state, sim: { ...state.sim, failNextPayout: !state.sim.failNextPayout } });
    return devState();
  });

  route("POST", API_ROUTES.dev.reviewRefund(":id"), ({ params, body }) => {
    const decision = str(body.decision);
    if (decision !== "start_review" && decision !== "approve" && decision !== "reject") throw badRequest("Unknown decision.");
    commit(reviewRefund(db.get(), params.id, decision, db.now()));
    return null;
  });

  // Stands in for the payment provider calling back after the user pays.
  route("POST", API_ROUTES.dev.depositWebhook(":id"), ({ params, body }) => {
    const deposit = db.get().deposits.find((d) => d.id === params.id);
    if (!deposit) throw notFound("That deposit doesn't exist.");
    if (body.outcome === "failure") commit(failDeposit(db.get(), deposit.providerReference, str(body.reason) || "The payment did not go through.", db.now()));
    else commit(confirmDeposit(db.get(), deposit.providerReference, db.now()));
    return null;
  });
}
