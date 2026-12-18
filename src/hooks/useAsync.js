import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs an async loader and tracks { data, loading, error }.
 * Reloads whenever `deps` change; with `refetchOnFocus`, also when the
 * browser tab regains focus, so lists reflect changes made elsewhere.
 */
export default function useAsync(loader, deps = [], { refetchOnFocus = false } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  const loaded = useRef(false);

  // `deps` decide when the loader reruns, as in the mobile hook.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  const run = useCallback(loader, deps);

  const load = useCallback(
    async ({ silent = false, pull = false } = {}) => {
      if (pull) setRefreshing(true);
      else if (!silent) setLoading(true);
      setError(null);
      try {
        const result = await run();
        if (mounted.current) setData(result);
      } catch (e) {
        if (mounted.current) setError(e.message || 'Something went wrong');
      } finally {
        if (mounted.current) {
          setLoading(false);
          setRefreshing(false);
          loaded.current = true;
        }
      }
    },
    [run],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    load({ silent: loaded.current });
  }, [load]);

  useEffect(() => {
    if (!refetchOnFocus) return undefined;
    const onFocus = () => load({ silent: true });
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load, refetchOnFocus]);

  return {
    data,
    loading,
    refreshing,
    error,
    reload: () => load(),
    refresh: () => load({ pull: true }),
    setData,
  };
}
