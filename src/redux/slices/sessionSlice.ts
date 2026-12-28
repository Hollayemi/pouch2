import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/**
 * Who is signed in. Holds the access token so axiosBaseQuery can read it synchronously.
 * <SessionPersistence /> in redux/provider.tsx keeps it in AsyncStorage across launches.
 */
export type SessionState = {
  /** "loading" until the stored session has been read on launch. */
  status: "loading" | "authenticated" | "unauthenticated";
  accessToken: string | null;
};

const initialState: SessionState = { status: "loading", accessToken: null };

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    /** Launch: the stored session was read (or there was none). */
    sessionRestored: (_state, action: PayloadAction<{ accessToken: string | null }>) =>
      action.payload.accessToken
        ? { status: "authenticated", accessToken: action.payload.accessToken }
        : { status: "unauthenticated", accessToken: null },
    signedIn: (_state, action: PayloadAction<{ accessToken: string }>) => ({
      status: "authenticated",
      accessToken: action.payload.accessToken,
    }),
    signedOut: () => ({ status: "unauthenticated", accessToken: null }) as SessionState,
  },
});

export const { sessionRestored, signedIn, signedOut } = sessionSlice.actions;
export default sessionSlice.reducer;
