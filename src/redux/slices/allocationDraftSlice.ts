import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { addDaysToKey, lagosDateKey } from "../../domain/lagos";
import type { Frequency, ReleasePattern } from "../../domain/types";

/** The schedule the user is building while they move through the allocation steps. Client-only state, like luxol's cart. */
export type AllocationDraft = {
  pocketId: string;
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

const blank = (now: number): AllocationDraft => ({
  pocketId: "",
  amount: "",
  frequency: "daily",
  pattern: "weekdays_only",
  releaseCount: 20,
  startDate: addDaysToKey(lagosDateKey(now), 1),
  releaseTime: "07:00",
  destinationAccountId: "",
  consented: false,
});

const allocationDraftSlice = createSlice({
  name: "allocationDraft",
  initialState: blank(Date.now()),
  reducers: {
    draftStarted: (_state, action: PayloadAction<{ pocketId: string; destinationAccountId: string; now: number }>) => ({
      ...blank(action.payload.now),
      pocketId: action.payload.pocketId,
      destinationAccountId: action.payload.destinationAccountId,
    }),
    draftUpdated: (state, action: PayloadAction<Partial<AllocationDraft>>) => ({ ...state, ...action.payload }),
    draftCleared: () => blank(Date.now()),
  },
});

export const { draftStarted, draftUpdated, draftCleared } = allocationDraftSlice.actions;
export default allocationDraftSlice.reducer;
