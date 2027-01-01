// Panel admin: pengaturan situs (nomor WA, alamat…), password, reset data demo, info database.
import { useEffect, useState } from 'react';
import { api, useApi } from '../../api.js';
import { useToast } from '../../context.jsx';
import { Btn, Field, Input, Alert, PageLoading, ErrorBox, Modal } from '../../components/Bits.jsx';
import { I } from '../../components/Icons.jsx';
import { fmtTanggal } from '../../format.js';

const KEYS = [
  ['whatsapp', 'Nomor WhatsApp', 'Angka saja tanpa +, format 62… (contoh 6281238667624). Dipakai tombol WA & link pesan booking.'],
  ['company', 'Nama badan usaha', ''],
  ['tagline', 'Tagline', ''],
  ['area', 'Area layanan', ''],
  ['address', 'Alamat kantor', ''],
  ['hours', 'Jam operasional', ''],
  ['maps_query', 'Kata kunci peta Google', 'Dipakai untuk peta dan tautan Google Maps.'],
];

export default function SettingsPanel({ onReset }) {
  const toast = useToast();
  const { data, loading, error, reload } = useApi('/admin/settings');
  const health = useApi('/health', { interval: 30000 });
  const audit = useApi('/admin/audit', { interval: 30000 });
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '' });
  const [resetOpen, setResetOpen] = useState(false);
  const [resetPw, setResetPw] = useState('');
  useEffect(() => { if (data) setS(data.settings); }, [data]);
  if (loading && !data) return <PageLoading label="Memuat pengaturan…" />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!s) return null;
  const save = async () => {
    setBusy(true);
    try { await api('/admin/settings', { method: 'PUT', body: s }); toast('Pengaturan tersimpan.', 'success'); reload(); }
    catch (e) { toast(e.message, 'error'); }
    finally { setBusy(false); }
  };
  const changePw = async () => {
    setBusy(true);
    try { await api('/admin/change-password', { method: 'POST', body: pw }); toast('Password diganti.', 'success'); setPw({ current: '', next: '' }); }
    catch (e) { toast(e.message, 'error'); }
    finally { setBusy(false); }
  };
  const doReset = async () => {
    setBusy(true);
    try { const r = await api('/admin/reset-demo', { method: 'POST', body: { password: resetPw } }); toast(r.message, 'success'); setResetOpen(false); setResetPw(''); reload(); health.reload(); onReset?.(); }
    catch (e) { toast(e.message, 'error'); }
    finally { setBusy(false); }
  };
  const h = health.data;
  return (
    <div className="settings-grid">
      <div className="panel">
        <div className="panel-head"><h2>Pengaturan situs</h2></div>
        <div className="form-grid">
          {KEYS.map(([k, label, hint]) => <Field key={k} label={label} hint={hint}><Input value={s[k] || ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></Field>)}
        </div>
        <div className="edit-actions"><Btn variant="primary" icon={I.check} onClick={save} disabled={busy}>Simpan pengaturan</Btn></div>
      </div>
      <div className="panel">
        <div className="panel-head"><h2>Ganti password admin</h2></div>
        <div className="form-grid">
          <Field label="Password lama"><Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="Password baru (min. 8 karakter)"><Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></Field>
        </div>
        <div className="edit-actions"><Btn variant="dark" icon={I.lock} onClick={changePw} disabled={busy || !pw.current || pw.next.length < 8}>Ganti password</Btn></div>
      </div>
      <div className="panel">
        <div className="panel-head"><h2>Database & aktivitas</h2></div>
        {h ? (
          <dl className="kv">
            <div><dt>Basis data</dt><dd>{h.database} — file di disk server (data/arjuna.db)</dd></div>
            <div><dt>Booking tersimpan</dt><dd>{h.tables.bookings} booking · {Object.entries(h.bookings_by_status).map(([k, v]) => `${k} ${v}`).join(' · ') || '—'}</dd></div>
            <div><dt>Mobil / unit / admin</dt><dd>{h.tables.cars} mobil · {h.tables.units} unit · {h.tables.admins} akun admin</dd></div>
            <div><dt>Seed terakhir</dt><dd>{data.seeded_at ? new Date(data.seeded_at).toLocaleString('id-ID') : '—'}</dd></div>
          </dl>
        ) : null}
        {audit.data?.logs?.length ? (
          <div className="audit-list">
            <span className="field-label">Riwayat aktivitas terakhir</span>
            {audit.data.logs.slice(0, 8).map((l) => <div key={l.id} className="audit-row"><span>{new Date(l.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</span><b>{l.action}</b><span>{l.detail || ''}</span></div>)}
          </div>
        ) : null}
      </div>
      <div className="panel danger-zone">
        <div className="panel-head"><h2>Reset Data Demo</h2></div>
        <Alert tone="warning" icon={I.alert}>Mengembalikan mobil, unit, harga, musim liburan, pengaturan, dan booking contoh ke kondisi awal (tanggal relatif terhadap hari ini). <b>Semua booking yang ada akan dihapus.</b> Akun admin tidak berubah.</Alert>
        <div className="edit-actions"><Btn variant="danger" icon={I.refresh} onClick={() => setResetOpen(true)}>Reset Data Demo</Btn></div>
      </div>
      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset Data Demo" actions={<><Btn variant="ghost" onClick={() => setResetOpen(false)}>Batal</Btn><Btn variant="danger" onClick={doReset} disabled={busy || !resetPw}>Ya, reset semua data demo</Btn></>}>
        <Alert tone="warning" icon={I.alert}>Semua booking (termasuk yang belum diproses) akan dihapus dan diganti dengan data contoh.</Alert>
        <Field label="Password admin (konfirmasi)"><Input type="password" value={resetPw} onChange={(e) => setResetPw(e.target.value)} autoComplete="current-password" /></Field>
      </Modal>
    </div>
  );
}
export { fmtTanggal };
