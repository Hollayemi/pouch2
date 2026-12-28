import { configureStore } from "@reduxjs/toolkit";
import allocationDraftReducer from "./slices/allocationDraftSlice";
import baseApi from "./slices/baseApi";
import clockReducer from "./slices/clockSlice";
import sessionReducer from "./slices/sessionSlice";

/**
 * A new store is created once per app launch by <ReduxProvider />, never a shared global.
 */
export const makeStore = () =>
  configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      session: sessionReducer,
      clock: clockReducer,
      allocationDraft: allocationDraftReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
