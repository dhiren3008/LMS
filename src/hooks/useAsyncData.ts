import { useCallback, useEffect, useState } from 'react';

interface AsyncDataState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Simple hook to fetch async data with loading, error, and manual reload support.
 * Pass a memoized `fetcher` (with `useCallback`) so it only re-runs when dependencies change.
 */
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  errorMessage: string,
): AsyncDataState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let ignore = false;

    fetcher()
      .then((result) => {
        if (!ignore) {
          setData(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          const isAxiosError =
            typeof err === 'object' && err !== null && 'isAxiosError' in err;
          const message =
            !isAxiosError && err instanceof Error && err.message
              ? err.message
              : errorMessage;
          setError(message);
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [fetcher, errorMessage, reloadKey]);

  return { data, loading, error, reload };
}
