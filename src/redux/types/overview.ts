import type { PouchBalances, Release, User } from "../../domain/types";
import type { HistoryItem, SetupStep } from "../../domain/selectors";
import type { ScheduleSummary } from "./schedules";

export type { SetupStep };

/** Everything the Home page shows, in one request. */
export type Overview = {
  serverTime: string;
  user: User;
  /** The Pouch: money that has been added but not allocated to a pocket. */
  pouch: PouchBalances;
  /** Totals across all pockets. */
  pockets: PouchBalances;
  pocketCount: number;
  hasVerifiedBank: boolean;
  setup: SetupStep[];
  nextRelease?: Release & { pocketName: string };
  /** Up to three, for the Home page. */
  activeSchedules: ScheduleSummary[];
  /** How many schedules are active in total. */
  activeScheduleCount: number;
  recent: HistoryItem[];
  unreadNotifications: number;
};

/** The signed-in person, plus the counts the Profile page needs. */
export type Me = {
  user: User;
  bankAccountCount: number;
  unreadNotifications: number;
  hasRefundInReview: boolean;
};
