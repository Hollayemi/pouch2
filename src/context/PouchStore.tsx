import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  activateAllocation as engineActivate,
  addBankAccount as engineAddBank,
  confirmDeposit as engineConfirmDeposit,
  createPouch as engineCreatePouch,
  failDeposit as engineFailDeposit,
  fundPocket as engineFundPocket,
  initiateDeposit as engineInitiateDeposit,
  markAllNotificationsRead,
  markNotificationRead,
  reviewRefund as engineReviewRefund,
  runBackground,
  setKycPending,
  setKycResult,
  submitRefund as engineSubmitRefund,
  type AllocationInput,
} from '../domain/engine';
import { mockProvider } from '../domain/providers';
import { buildDemoState, buildFreshState } from '../domain/seed';
import type { AppState, DepositMethod, Outcome, RefundReason } from '../domain/types';

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

type Store = {
  state: AppState;
  /** Current time in ms, including any simulated offset. Refreshes every few seconds. */
  now: number;
  isKycVerified: boolean;

  beginSignup: (details: { fullName: string; email: string; phone: string }) => void;
  completeSignup: () => void;
  loadDemo: () => void;
  signOut: () => void;

  submitKyc: (input: { idType: 'BVN' | 'NIN'; idNumber: string }) => Promise<Result<{ verified: boolean; reason?: string }>>;
  addBankAccount: (input: { bankName: string; bankCode: string; accountNumber: string; accountName: string }) => Result<string>;
  createPouch: (input: { name: string; category: string }) => Result<string>;
  /** Deposits fund the Pouch only. */
  initiateDeposit: (input: { amountKobo: number; method: DepositMethod }) => Result<string>;
  confirmDeposit: (providerReference: string) => Result<{ credited: boolean }>;
  failDeposit: (providerReference: string, reason: string) => Result;
  /** Allocates money from the Pouch to a pocket. The only way a pocket is funded. */
  fundPocket: (input: { pouchId: string; amountKobo: number }) => Result<string>;
  activateAllocation: (input: AllocationInput) => Result<string>;
  submitRefund: (input: { pouchId: string; allocationId?: string; amountKobo: number; reason: RefundReason; details: string }) => Result<string>;
  markRead: (id: string) => void;
  markAllRead: () => void;

  dev: {
    advance: (ms: number) => void;
    toggleFailNextPayout: () => void;
    reviewRefund: (id: string, decision: 'start_review' | 'approve' | 'reject') => Result;
    resetDemo: () => void;
  };
};

const PouchStoreContext = createContext<Store | null>(null);

const TICK_MS = 15_000;

export function PouchStoreProvider({ children }: { children: ReactNode }) {
  const offsetRef = useRef(0);
  const nowMs = () => Date.now() + offsetRef.current;
  const stateRef = useRef<AppState>(null as unknown as AppState);
  if (stateRef.current === null) stateRef.current = buildDemoState(Date.now());
  const signupRef = useRef<{ fullName: string; email: string; phone: string } | null>(null);

  const [state, setState] = useState<AppState>(stateRef.current);
  const [now, setNow] = useState(nowMs());

  const commit = useCallback((next: AppState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  /**
   * Every write goes through here against the latest state in a ref, never a stale render snapshot.
   * That is what makes two quick taps unable to reserve the same money twice.
   */
  const run = useCallback(
    <T,>(fn: (state: AppState, at: number) => Outcome<T>): Result<T> => {
      const outcome = fn(stateRef.current, nowMs());
      if (outcome.ok) {
        commit(outcome.state);
        return { ok: true, value: outcome.value };
      }
      return { ok: false, error: outcome.error };
    },
    [commit],
  );

  // The background worker: due releases, payout verification, retries.
  useEffect(() => {
    const timer = setInterval(() => {
      const at = nowMs();
      const next = runBackground(stateRef.current, at);
      if (next !== stateRef.current) commit(next);
      setNow(at);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [commit]);

  const value = useMemo<Store>(
    () => ({
      state,
      now,
      isKycVerified: state.user?.kycStatus === 'verified',

      beginSignup: (details) => {
        signupRef.current = details;
      },
      completeSignup: () => {
        const details = signupRef.current ?? { fullName: 'New user', email: '', phone: '' };
        offsetRef.current = 0;
        commit(buildFreshState(details, Date.now()));
        setNow(Date.now());
      },
      loadDemo: () => {
        offsetRef.current = 0;
        commit(buildDemoState(Date.now()));
        setNow(Date.now());
      },
      signOut: () => {
        signupRef.current = null;
      },

      submitKyc: async ({ idType, idNumber }) => {
        const pending = setKycPending(stateRef.current, idType);
        if (!pending.ok) return { ok: false, error: pending.error };
        commit(pending.state);
        const result = await mockProvider.verifyIdentity({ idType, idNumber });
        const done = setKycResult(stateRef.current, result, nowMs());
        if (!done.ok) return { ok: false, error: done.error };
        commit(done.state);
        return { ok: true, value: result };
      },
      addBankAccount: (input) => run((s, at) => engineAddBank(s, input, at)),
      createPouch: (input) => run((s, at) => engineCreatePouch(s, input, at)),
      initiateDeposit: (input) => run((s, at) => engineInitiateDeposit(s, input, at)),
      confirmDeposit: (providerReference) => run((s, at) => engineConfirmDeposit(s, providerReference, at)),
      failDeposit: (providerReference, reason) => run((s, at) => engineFailDeposit(s, providerReference, reason, at)),
      fundPocket: (input) => run((s, at) => engineFundPocket(s, input, at)),
      activateAllocation: (input) => run((s, at) => engineActivate(s, input, at)),
      submitRefund: (input) => run((s, at) => engineSubmitRefund(s, input, at)),
      markRead: (id) => commit(markNotificationRead(stateRef.current, id, nowMs())),
      markAllRead: () => commit(markAllNotificationsRead(stateRef.current, nowMs())),

      dev: {
        advance: (ms) => {
          offsetRef.current += ms;
          const at = nowMs();
          commit(runBackground(stateRef.current, at, { fast: true }));
          setNow(at);
        },
        toggleFailNextPayout: () => commit({ ...stateRef.current, sim: { ...stateRef.current.sim, failNextPayout: !stateRef.current.sim.failNextPayout } }),
        reviewRefund: (id, decision) => run((s, at) => engineReviewRefund(s, id, decision, at)),
        resetDemo: () => {
          offsetRef.current = 0;
          commit(buildDemoState(Date.now()));
          setNow(Date.now());
        },
      },
    }),
    [state, now, commit, run],
  );

  return <PouchStoreContext.Provider value={value}>{children}</PouchStoreContext.Provider>;
}

export function usePouchStore() {
  const context = useContext(PouchStoreContext);
  if (!context) throw new Error('usePouchStore must be used within PouchStoreProvider');
  return context;
}
