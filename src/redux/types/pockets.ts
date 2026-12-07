import type { Pouch, PouchBalanceState, PouchBalances } from "../../domain/types";
import type { HistoryItem } from "../../domain/selectors";
import type { ScheduleSummary } from "./schedules";

export type { PouchBalanceState, PouchBalances };

/** A pocket is a named purpose (Feeding, Wifi, Rent) funded from the Pouch. */
export type Pocket = Pouch;

export type PocketSummary = {
  pocket: Pocket;
  balances: PouchBalances;
  state: PouchBalanceState;
};

export type ListPocketsResponse = {
  pockets: PocketSummary[];
};

export type CreatePocketRequest = {
  name: string;
  category: string;
};

export type PocketDetail = PocketSummary & {
  /** What the Pouch holds and could still be allocated to this pocket. */
  pouchAvailableKobo: number;
  schedules: ScheduleSummary[];
  recent: HistoryItem[];
};
