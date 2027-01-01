import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApi } from './api.js';
import { addDays, isDate } from './format.js';

const AppCtx = createContext(null);
const ToastCtx = createContext(null);

/** Status global: pengaturan situs + rentang tanggal yang dipilih (tersimpan di URL agar bisa dibagikan/di-refresh). */
export function AppProvider({ children }) {
  const settings = useApi('/settings');
  const location = useLocation();
  const navigate = useNavigate();
  const [range, setRangeState] = useState(() => readRange(location.search));
  const rangeRef = useRef(range);
  rangeRef.current = range;

  const today = settings.data?.today || null;
  const defaultRange = useMemo(() => (today ? { start: addDays(today, 1), end: addDays(today, 2) } : null), [today]);
  const effectiveRange = range || defaultRange;

  const setRange = useCallback((start, end) => {
    const next = start && end && isDate(start) && isDate(end) && end >= start ? { start, end } : null;
    setRangeState(next);
    const url = new URL(window.location.href);
    if (next) { url.searchParams.set('mulai', next.start); url.searchParams.set('selesai', next.end); }
    else { url.searchParams.delete('mulai'); url.searchParams.delete('selesai'); }
    navigate({ pathname: location.pathname, search: url.search, hash: location.hash }, { replace: true });
  }, [location.pathname, location.hash, navigate]);

  const value = useMemo(() => ({ settings: settings.data, today, range, effectiveRange, setRange }), [settings.data, today, range, effectiveRange, setRange]);
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
function readRange(search) {
  const p = new URLSearchParams(search);
  const s = p.get('mulai'), e = p.get('selesai');
  return isDate(s) && isDate(e) && e >= s ? { start: s, end: e } : null;
}
export const useApp = () => useContext(AppCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((msg, type = 'info', ms = 3400) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ms);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={t.type === 'error' ? 'toast toast-error' : t.type === 'success' ? 'toast toast-success' : 'toast'}>{t.msg}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
