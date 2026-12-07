import type { Allocation, BankAccount, Frequency, Release, ReleasePattern, ScheduleStatus } from "../../domain/types";
import type { SchedulePreview } from "../../domain/schedule";

export type { Allocation, Release, SchedulePreview };

/** How far a schedule has got. `releases` are in order. */
export type ScheduleProgress = {
  releases: Release[];
  sentCount: number;
  pendingCount: number;
  sentKobo: number;
  totalKobo: number;
  /** The next release to go out (or be retried). Absent once the schedule is done. */
  next?: Release;
};

/** A schedule as shown in a list or on a card. `releases` is left out of `progress` to keep lists light. */
export type ScheduleSummary = {
  allocation: Allocation;
  pocketName: string;
  progress: Omit<ScheduleProgress, "releases">;
};

export type ListSchedulesRequest = {
  pocketId?: string;
  status?: ScheduleStatus;
};

export type ListSchedulesResponse = {
  schedules: ScheduleSummary[];
};

export type ScheduleDetail = {
  allocation: Allocation;
  pocketName: string;
  progress: ScheduleProgress;
  destination: BankAccount | null;
};

/** The inputs to a schedule. Amounts are integer kobo, dates are Africa/Lagos YYYY-MM-DD, times are HH:mm. */
export type ScheduleInput = {
  pocketId: string;
  amountKobo: number;
  frequency: Frequency;
  pattern: ReleasePattern;
  releaseCount: number;
  startDate: string;
  releaseTime: string;
};

export type PreviewScheduleRequest = ScheduleInput;
export type PreviewScheduleResponse = SchedulePreview;

export type ActivateScheduleRequest = ScheduleInput & {
  destinationAccountId: string;
  /** The user has confirmed that the schedule is fixed once activated. */
  consented: boolean;
};

export type ActivateScheduleResponse = {
  allocationId: string;
};
