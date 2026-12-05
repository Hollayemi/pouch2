import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Frequency, ReleasePattern } from '../domain/types';
import { addDaysToKey, lagosDateKey } from '../domain/lagos';

export type AllocationDraft = {
  pouchId: string;
  /** Whole naira as typed digits. */
  amount: string;
  frequency: Frequency;
  pattern: ReleasePattern;
  releaseCount: number;
  startDate: string;
  releaseTime: string;
  destinationAccountId: string;
  consented: boolean;
};

type Value = {
  draft: AllocationDraft;
  update: (patch: Partial<AllocationDraft>) => void;
  start: (pouchId: string, destinationAccountId: string, now: number) => void;
};

const blank = (): AllocationDraft => ({
  pouchId: '',
  amount: '',
  frequency: 'daily',
  pattern: 'weekdays_only',
  releaseCount: 20,
  startDate: addDaysToKey(lagosDateKey(Date.now()), 1),
  releaseTime: '07:00',
  destinationAccountId: '',
  consented: false,
});

const Context = createContext<Value | null>(null);

/** Holds the in-progress schedule while the user moves through the allocation steps. */
export function AllocationDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<AllocationDraft>(blank);
  const update = useCallback((patch: Partial<AllocationDraft>) => setDraft((current) => ({ ...current, ...patch })), []);
  const start = useCallback((pouchId: string, destinationAccountId: string, now: number) => {
    setDraft({ ...blank(), pouchId, destinationAccountId, startDate: addDaysToKey(lagosDateKey(now), 1) });
  }, []);
  return <Context.Provider value={{ draft, update, start }}>{children}</Context.Provider>;
}

export function useAllocationDraft() {
  const value = useContext(Context);
  if (!value) throw new Error('useAllocationDraft must be used within AllocationDraftProvider');
  return value;
}
