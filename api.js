import { useCallback, useEffect, useRef, useState } from 'react';

/** Panggil API same-origin. Melempar Error dengan .status, .code, .data bila gagal. */
export async function api(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    signal,
    headers: body !== undefined ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* bukan JSON */ }
  if (!res.ok) {
    const err = new Error(data?.error || `Terjadi kesalahan (${res.status})`);
    err.status = res.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }
  return data;
}

/** Ambil data + muat ulang berkala (agar perubahan stok dari perangkat lain ikut tampil). */
export function useApi(path, { interval = 0, enabled = true, deps = [] } = {}) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const alive = useRef(true);
  const lastPath = useRef(null);
  const load = useCallback(async (silent = false) => {
    if (!path) { setState({ data: null, loading: false, error: null }); return null; }
    if (!silent) alive.current = true;
    const forPath = path;
    try {
      const data = await api(forPath);
      if (!alive.current || lastPath.current !== forPath) return data;
      setState({ data, loading: false, error: null });
      return data;
    } catch (e) {
      if (!alive.current || lastPath.current !== forPath) return null;
      if (e.name !== 'AbortError') setState({ data: null, loading: false, error: e });
      return null;
    }
  }, [path]);

  useEffect(() => {
    alive.current = true;
    lastPath.current = path;
    if (!enabled || !path) { setState({ data: null, loading: false, error: null }); return undefined; }
    load();
    let timer = null;
    if (interval) timer = setInterval(() => load(true), interval);
    const onVisible = () => { if (document.visibilityState === 'visible' && interval) load(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { alive.current = false; if (timer) clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, enabled, interval, ...deps]);

  return { ...state, reload: load };
}
