import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "./api";

export function useRemote<T>(path: string, pollSeconds = 0) {
  const [state, setState] = useState<{
    path: string;
    data: T | null;
    error: string;
    refreshing: boolean;
    updatedAt: number | null;
    nextRefreshAt: number | null;
  }>({
    path,
    data: null,
    error: "",
    refreshing: false,
    updatedAt: null,
    nextRefreshAt: null,
  });
  const sequence = useRef(0);
  const inFlight = useRef<{
    id: number;
    path: string;
    signal: AbortSignal;
    controller: AbortController;
    promise: Promise<T | null>;
  } | null>(null);

  const load = useCallback(
    (externalSignal?: AbortSignal): Promise<T | null> => {
      if (externalSignal?.aborted) return Promise.resolve(null);
      const current = inFlight.current;
      if (current?.path === path && !current.signal.aborted)
        return current.promise;
      current?.controller.abort();

      const controller = new AbortController();
      const signal = externalSignal
        ? AbortSignal.any([controller.signal, externalSignal])
        : controller.signal;
      const id = ++sequence.current;
      const promise = api
        .get<T>(path, signal)
        .then((data) => {
          if (!signal.aborted && sequence.current === id) {
            const now = Date.now();
            setState({
              path,
              data,
              error: "",
              refreshing: false,
              updatedAt: now,
              nextRefreshAt: pollSeconds ? now + pollSeconds * 1000 : null,
            });
          }
          return data;
        })
        .catch((error: unknown) => {
          if (!signal.aborted && sequence.current === id) {
            setState((old) => ({
              path,
              data: old.path === path ? old.data : null,
              error: errorMessage(error),
              refreshing: false,
              updatedAt: old.path === path ? old.updatedAt : null,
              nextRefreshAt: pollSeconds
                ? Date.now() + pollSeconds * 1000
                : null,
            }));
          }
          return null;
        })
        .finally(() => {
          if (inFlight.current?.id === id) inFlight.current = null;
        });
      inFlight.current = { id, path, controller, signal, promise };
      return promise;
    },
    [path, pollSeconds],
  );

  const refresh = useCallback(
    (signal?: AbortSignal) => {
      if (signal?.aborted) return Promise.resolve(null);
      setState((old) => ({ ...old, refreshing: true, nextRefreshAt: null }));
      return load(signal);
    },
    [load],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    const refreshVisible = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void refresh(controller.signal);
      }
    };
    document.addEventListener("visibilitychange", refreshVisible);
    window.addEventListener("focus", refreshVisible);
    window.addEventListener("online", refreshVisible);
    return () => {
      controller.abort();
      const current = inFlight.current;
      if (current?.path === path) current.controller.abort();
      document.removeEventListener("visibilitychange", refreshVisible);
      window.removeEventListener("focus", refreshVisible);
      window.removeEventListener("online", refreshVisible);
    };
  }, [load, path, refresh]);

  useEffect(() => {
    if (!pollSeconds || state.path !== path || state.nextRefreshAt === null)
      return;
    // Schedule from the completed request; manual refresh resets this deadline.
    const timer = window.setTimeout(
      () => {
        if (document.visibilityState === "visible" && navigator.onLine)
          void refresh();
      },
      Math.max(0, state.nextRefreshAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [path, pollSeconds, refresh, state.path, state.nextRefreshAt]);

  return {
    data: state.path === path ? state.data : null,
    error: state.path === path ? state.error : "",
    loading: state.path !== path || (!state.data && !state.error),
    refreshing: state.path === path && state.refreshing,
    updatedAt: state.path === path ? state.updatedAt : null,
    nextRefreshAt: state.path === path ? state.nextRefreshAt : null,
    pollSeconds,
    refresh,
  };
}
