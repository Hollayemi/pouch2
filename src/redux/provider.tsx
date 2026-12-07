import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { useAppDispatch, useAppStore } from "./hooks";
import { sessionRestored } from "./slices/sessionSlice";
import { makeStore, type AppStore } from "./store";

const SESSION_STORAGE_KEY = "pouch:session:v1";

/**
 * Reads the stored access token on launch and writes it back whenever it changes.
 * Storage can fail (private mode, full disk); the session then simply lasts until the app closes.
 */
function SessionPersistence() {
  const dispatch = useAppDispatch();
  const store = useAppStore();

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(SESSION_STORAGE_KEY)
      .then((raw) => {
        const token = raw ? (JSON.parse(raw) as { accessToken?: unknown }).accessToken : null;
        if (active) dispatch(sessionRestored({ accessToken: typeof token === "string" ? token : null }));
      })
      .catch(() => {
        if (active) dispatch(sessionRestored({ accessToken: null }));
      });

    let last: string | null | undefined;
    const unsubscribe = store.subscribe(() => {
      const { status, accessToken } = store.getState().session;
      if (status === "loading" || accessToken === last) return;
      last = accessToken;
      const write = accessToken
        ? AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ accessToken }))
        : AsyncStorage.removeItem(SESSION_STORAGE_KEY);
      write.catch(() => {});
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [dispatch, store]);

  return null;
}

export default function ReduxProvider({ children }: { children: ReactNode }) {
  const [store] = useState<AppStore>(makeStore);

  return (
    <Provider store={store}>
      <SessionPersistence />
      {children}
    </Provider>
  );
}
