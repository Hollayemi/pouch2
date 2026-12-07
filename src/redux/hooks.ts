import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { draftCleared, draftStarted, draftUpdated, type AllocationDraft } from "./slices/allocationDraftSlice";
import { signedOut } from "./slices/sessionSlice";
import baseApi from "./slices/baseApi";
import type { AppDispatch, AppStore, RootState } from "./store";

/** How often live screens refetch while they are open. */
export const POLL_MS = 15_000;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppStore = useStore.withTypes<AppStore>();

/** The access token and whether the stored session has been read yet. */
export function useSession() {
  const status = useAppSelector((s) => s.session.status);
  return { status, isAuthenticated: status === "authenticated", isLoading: status === "loading" };
}

/**
 * The current time in ms, refreshed every `intervalMs`. Includes the demo clock offset, so
 * "Advance time by 1 day" moves every relative date in the app.
 */
export function useNow(intervalMs = 15_000) {
  const offsetMs = useAppSelector((s) => s.clock.offsetMs);
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return Date.now() + offsetMs;
}

/** Signs out: drops the token and everything cached for this user. */
export function useSignOut() {
  const dispatch = useAppDispatch();
  return () => {
    dispatch(signedOut());
    dispatch(baseApi.util.resetApiState());
  };
}

/** The in-progress schedule and the actions that change it. */
export function useAllocationDraft() {
  const draft = useAppSelector((s) => s.allocationDraft);
  const dispatch = useAppDispatch();
  const actions = useMemo(
    () => ({
      update: (patch: Partial<AllocationDraft>) => dispatch(draftUpdated(patch)),
      start: (pocketId: string, destinationAccountId: string, now: number) =>
        dispatch(draftStarted({ pocketId, destinationAccountId, now })),
      clear: () => dispatch(draftCleared()),
    }),
    [dispatch],
  );
  return { draft, ...actions };
}
