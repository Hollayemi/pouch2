import { createSlice } from "@reduxjs/toolkit";
import { devApi } from "./devApi";
import { signedOut } from "./sessionSlice";

/**
 * How far the demo clock has been moved forward by the developer tools
 * ("Advance time by 1 day"). It is always 0 against a real backend.
 */
const clockSlice = createSlice({
  name: "clock",
  initialState: { offsetMs: 0 },
  reducers: {},
  extraReducers: (builder) => {
    const set = (_: { offsetMs: number }, action: { payload: { data: { clockOffsetMs: number } } }) => ({
      offsetMs: action.payload.data.clockOffsetMs,
    });
    builder
      .addMatcher(devApi.endpoints.getDevState.matchFulfilled, set)
      .addMatcher(devApi.endpoints.advanceTime.matchFulfilled, set)
      .addMatcher(devApi.endpoints.resetDemo.matchFulfilled, set)
      .addMatcher(signedOut.match, () => ({ offsetMs: 0 }));
  },
});

export default clockSlice.reducer;
