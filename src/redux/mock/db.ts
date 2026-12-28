import { runBackground } from "../../domain/engine";
import { buildDemoState, buildFreshState } from "../../domain/seed";
import type { AppState } from "../../domain/types";

/**
 * The mock backend's "database": one in-memory AppState, plus the demo clock.
 * It lives for as long as the app process does, exactly like the old on-device store did.
 */
let state: AppState | null = null;
let clockOffsetMs = 0;
let pendingSignup: { fullName: string; email: string; phone: string } | null = null;

export const db = {
  now: () => Date.now() + clockOffsetMs,
  clockOffsetMs: () => clockOffsetMs,

  get(): AppState {
    if (!state) state = buildDemoState(Date.now());
    return state;
  },
  set(next: AppState) {
    state = next;
  },

  /** The background worker: due releases, payout verification, retries. Runs before every request. */
  tick(opts: { fast?: boolean } = {}) {
    state = runBackground(db.get(), db.now(), opts);
  },

  advance(ms: number) {
    clockOffsetMs += ms;
    db.tick({ fast: true });
  },

  loadDemo() {
    clockOffsetMs = 0;
    state = buildDemoState(Date.now());
  },
  loadFresh(details: { fullName: string; email: string; phone: string }) {
    clockOffsetMs = 0;
    state = buildFreshState(details, Date.now());
  },

  setPendingSignup(details: { fullName: string; email: string; phone: string } | null) {
    pendingSignup = details;
  },
  getPendingSignup: () => pendingSignup,
};
