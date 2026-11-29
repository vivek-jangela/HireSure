import { useEffect, useState } from 'react';
import { api } from './api';

// useApi('/offers')                -> data is the JSON
// useApi(['/offers','/consents'])  -> data is an array of JSON results (fetched in parallel)
export function useApi(paths) {
  const list = Array.isArray(paths) ? paths : [paths];
  const key = list.join('|');
  const [n, setN] = useState(0);
  const [state, setState] = useState({ data: null, loading: true, error: null });

  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.all(list.map((p) => api(p)))
      .then((r) => live && setState({ data: Array.isArray(paths) ? r : r[0], loading: false, error: null }))
      .catch((e) => live && setState({ data: null, loading: false, error: e.message }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, n]);

  return { ...state, reload: () => setN((x) => x + 1) };
}
