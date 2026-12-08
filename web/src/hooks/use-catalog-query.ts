import { useEffect, useState } from "react";

export interface CatalogQuery<T> {
  data: T | null;
  // Why the newest load failed; null while it is running or after it succeeded.
  failure: { reason: unknown } | null;
  // Loads again. With `clear` the page drops what it showed and draws its loading state.
  retry: (clear?: boolean) => void;
}

// One catalog read for a page: it starts from what the loaded index already holds (`peek`, so
// moving between pages draws no loading state), loads again whenever `key` changes or Retry is
// pressed, and aborts the load when the page leaves or the key changes. A failure the page left
// behind (an aborted load) is not reported.
export function useCatalogQuery<T>(
  load: (signal: AbortSignal) => Promise<T>,
  peek: () => T | null,
  key = "",
): CatalogQuery<T> {
  const [data, setData] = useState<T | null>(peek);
  const [failure, setFailure] = useState<{ reason: unknown } | null>(null);
  const [attempt, setAttempt] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` names the query, so one key always has the same loader; `attempt` is Retry
  useEffect(() => {
    const controller = new AbortController();
    setFailure(null);
    load(controller.signal)
      .then(setData)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setFailure({ reason });
      });
    return () => controller.abort();
  }, [key, attempt]);
  return {
    data,
    failure,
    retry: (clear = false) => {
      if (clear) setData(null);
      setAttempt((value) => value + 1);
    },
  };
}
