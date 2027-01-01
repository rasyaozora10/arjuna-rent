// Halaman admin: login + dasbor (booking, kalender stok, mobil & harga, musim, pengaturan).
import { useState } from 'react';
import { useApi } from '../api.js';
import { Btn, Field, Input, Alert, PageLoading, Modal } from '../components/Bits.jsx';
import { I } from '../components/Icons.jsx';
import { Wordmark } from '../components/Motif.jsx';
import { cls, statusLabel } from '../format.js';
import BookingsPanel from './admin/Bookings.jsx';
import StockCalendarPanel from './admin/StockCalendar.jsx';
import CarsPanel from './admin/Cars.jsx';
import SeasonsPanel from './admin/Seasons.jsx';
import SettingsPanel from './admin/Settings.jsx';

const TABS = [
  { id: 'bookings', label: 'Booking', icon: I.calendar },
  { id: 'stock', label: 'Kalender Stok', icon: I.grid },
  { id: 'cars', label: 'Mobil & Harga', icon: I.car },
  { id: 'seasons', label: 'Musim Liburan', icon: I.clock },
  { id: 'settings', label: 'Pengaturan', icon: I.lock },
];

export default function Admin() {
  const me = useApi('/admin/me', { interval: 0 });
  const [tab, setTab] = useState(() => window.location.hash.replace('#', '') || 'bookings');
  const [focusCode, setFocusCode] = useState('');
  if (me.loading) return <div className="admin admin-boot theme-dark"><PageLoading label="Memuat halaman admin…" /></div>;
  if (me.error) return <Login onOk={() => me.reload()} />;
  const admin = me.data.admin;
  const logout = async () => {
    try { const { api } = await import('../api.js'); await api('/admin/logout', { method: 'POST' }); } catch { /* abaikan */ }
    me.reload();
  };
  const go = (id, code) => { setTab(id); if (code !== undefined) setFocusCode(code); window.scrollTo(0, 0); };
  return (
    <div className="admin theme-light">
      <header className="admin-top theme-dark">
        <div className="container admin-top-inner">
          <a href="/" className="brand" aria-label="Ke halaman pelanggan"><Wordmark dark size="sm" /></a>
          <div className="admin-who">
            <span className="who-label">Admin</span>
            <span className="who-name">{admin.name} · @{admin.username}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout} aria-label="Keluar"><I.logout size={15} /><span className="who-logout-text">Keluar</span></button>
          </div>
        </div>
        <nav className="admin-tabs" aria-label="Menu admin">
          {TABS.map((t) => (
            <button key={t.id} type="button" className={cls('admin-tab', tab === t.id && 'on')} onClick={() => go(t.id)}><t.icon size={15} />{t.label}</button>
          ))}
        </nav>
      </header>
      <main className="admin-main container">
        {tab === 'bookings' ? <BookingsPanel onGoto={go} focusCode={focusCode} /> : null}
        {tab === 'stock' ? <StockCalendarPanel onGoto={go} /> : null}
        {tab === 'cars' ? <CarsPanel /> : null}
        {tab === 'seasons' ? <SeasonsPanel /> : null}
        {tab === 'settings' ? <SettingsPanel onReset={() => go('bookings')} /> : null}
      </main>
    </div>
  );
}

export function Login({ onOk }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const { api } = await import('../api.js');
      await api('/admin/login', { method: 'POST', body: { username, password } });
      onOk();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="admin login-wrap theme-dark">
      <form className="login-card theme-dark" onSubmit={submit}>
        <div className="login-brand"><Wordmark dark size="md" /><span className="badge badge-tag">Halaman Admin</span></div>
        <div><h1>Masuk sebagai admin</h1><p className="muted small">Kelola booking, stok unit, harga, dan musim liburan.</p></div>
        <Field label="Username"><Input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required /></Field>
        <Field label="Password"><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></Field>
        {error ? <Alert tone="warning">{error}</Alert> : null}
        <Btn type="submit" block disabled={busy}>{busy ? 'Memeriksa…' : 'Masuk'}</Btn>
        <p className="demo-hint"><I.info size={14} /><span><b>Akun demo (uji coba):</b> username <code>admin</code>, password <code>arjuna2027</code>. Ganti password di menu Pengaturan sebelum dipakai sungguhan.</span></p>
        <a className="login-back" href="/">← Kembali ke halaman pelanggan</a>
      </form>
    </div>
  );
}

export { statusLabel, Modal };
