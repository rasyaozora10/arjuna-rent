// Panel admin: musim liburan — tanggal berlaku & harga (angka atau "Harga menyesuaikan").
import { useState } from 'react';
import { api, useApi } from '../../api.js';
import { useToast } from '../../context.jsx';
import { Btn, Field, Input, Alert, PageLoading, ErrorBox, Modal } from '../../components/Bits.jsx';
import { I } from '../../components/Icons.jsx';
import { fmtRentang, rupiahPendek, cls } from '../../format.js';

const blank = () => ({ name: '', start: '', end: '', is_active: 1, prices: {} });

export default function SeasonsPanel() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi('/admin/seasons', { interval: 60000 });
  const { data: carsData } = useApi('/admin/cars', { interval: 60000 });
  const cars = carsData?.cars || [];
  const [edit, setEdit] = useState(null);
  const [adding, setAdding] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn, okMsg) => {
    setBusy(true);
    try { await fn(); if (okMsg) toast(okMsg, 'success'); reload(); return true; }
    catch (e) { toast(e.message, 'error'); return false; }
    finally { setBusy(false); }
  };
  const save = async (s, isNew) => {
    const prices = {};
    for (const [k, v] of Object.entries(s.prices)) prices[k] = v === '' || v === null ? null : Number(v);
    if (isNew) {
      const r = await api('/admin/seasons', { method: 'POST', body: { name: s.name, start: s.start, end: s.end, is_active: !!s.is_active } });
      await run(() => api(`/admin/seasons/${r.id}/prices`, { method: 'PUT', body: { prices } }), 'Musim liburan ditambahkan.');
      setAdding(null);
      return;
    }
    const a = await run(() => api(`/admin/seasons/${s.id}`, { method: 'PUT', body: { name: s.name, start: s.start, end: s.end, is_active: !!s.is_active } }));
    const b = await run(() => api(`/admin/seasons/${s.id}/prices`, { method: 'PUT', body: { prices } }), 'Harga musim tersimpan.');
    if (a && b) setEdit(null);
  };
  if (loading && !data) return <PageLoading label="Memuat musim…" />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <div className="panel">
      <div className="panel-head">
        <div><h2>Musim Liburan</h2><p className="muted small">Tanggal di dalam musim memakai harga musim (mengalahkan weekday/weekend). Kosongkan harga = <b>Harga menyesuaikan</b>.</p></div>
        <Btn variant="dark" size="sm" icon={I.plus} onClick={() => setAdding(blank())}>Tambah musim</Btn>
      </div>
      <Alert tone="info" icon={I.info}>Musim <b>Lebaran 1448 H (5–17 Mar 2027)</b> adalah data contoh; atur tanggal & harga sesuai kebijakan usaha. Satu tanggal hanya boleh masuk satu musim.</Alert>
      {adding ? <SeasonForm s={adding} setS={setAdding} cars={cars} save={() => save(adding, true)} cancel={() => setAdding(null)} busy={busy} isNew /> : null}
      <div className="season-list">
        {data.seasons.map((s) => (
          <div key={s.id} className={cls('season-card', !s.is_active && 'inactive')}>
            {edit?.id === s.id ? (
              <SeasonForm s={edit} setS={setEdit} cars={cars} save={() => save(edit, false)} cancel={() => setEdit(null)} busy={busy} />
            ) : (
              <>
                <div className="season-head">
                  <div><h3>{s.name}</h3><p className="muted small">{fmtRentang(s.start_date, s.end_date)} · {!s.is_active ? 'nonaktif' : 'aktif'}</p></div>
                  <div className="season-actions">
                    <Btn size="sm" variant="dark" icon={I.edit} onClick={() => setEdit({ ...s, start: s.start_date, end: s.end_date, is_active: s.is_active ? 1 : 0 })}>Atur harga & tanggal</Btn>
                    <Btn size="sm" variant="ghost" icon={I.trash} onClick={() => setDel(s)}>Hapus</Btn>
                  </div>
                </div>
                <div className="season-prices">
                  {cars.map((c) => <span key={c.id} className="season-price"><small>{c.name}</small>{s.prices && s.prices[c.id] !== undefined && s.prices[c.id] !== null ? <b>{rupiahPendek(s.prices[c.id])}</b> : <em>Harga menyesuaikan</em>}</span>)}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      <Modal open={!!del} onClose={() => setDel(null)} title="Hapus musim?" actions={<><Btn variant="ghost" onClick={() => setDel(null)}>Batal</Btn><Btn variant="danger" onClick={async () => { if (await run(() => api(`/admin/seasons/${del.id}`, { method: 'DELETE' }), 'Musim dihapus.')) setDel(null); }}>Hapus musim</Btn></>}>
        <p className="small muted">Musim <b>{del?.name}</b> ({del ? fmtRentang(del.start_date, del.end_date) : ''}) akan dihapus. Tanggal di dalamnya kembali memakai harga weekday/weekend. Booking yang sudah ada tidak berubah.</p>
      </Modal>
    </div>
  );
}

function SeasonForm({ s, setS, cars, save, cancel, busy, isNew }) {
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  const setPrice = (id) => (e) => setS({ ...s, prices: { ...s.prices, [id]: e.target.value } });
  const setAll = (v) => { const prices = {}; cars.forEach((c) => { prices[c.id] = v; }); setS({ ...s, prices }); };
  return (
    <div className="season-form">
      <div className="edit-grid">
        <Field label="Nama musim"><Input value={s.name} onChange={set('name')} placeholder="Misal: Nataru 2027" /></Field>
        <Field label="Mulai tanggal"><Input type="date" value={s.start} onChange={set('start')} /></Field>
        <Field label="Sampai tanggal"><Input type="date" value={s.end} onChange={set('end')} /></Field>
        <label className="switch edit-switch"><input type="checkbox" checked={!!s.is_active} onChange={(e) => setS({ ...s, is_active: e.target.checked ? 1 : 0 })} /><span className="track" /><span>Aktif</span></label>
      </div>
      <div className="season-tools"><span className="field-label">Harga per hari per mobil selama musim</span><div className="chips"><button type="button" className="chip" onClick={() => setAll('')}>Semua menyesuaikan</button><button type="button" className="chip" onClick={() => setAll('+50000')}>+50rb dari weekday</button></div></div>
      <div className="season-price-grid">
        {cars.map((c) => (
          <Field key={c.id} label={c.name} hint={`weekday ${rupiahPendek(c.price_weekday)} · weekend ${rupiahPendek(c.price_weekend)}`}>
            <Input inputMode="numeric" value={s.prices?.[c.id] ?? ''} onChange={setPrice(c.id)} placeholder="Harga menyesuaikan" />
          </Field>
        ))}
      </div>
      <div className="edit-actions"><Btn variant="ghost" onClick={cancel} disabled={busy}>Batal</Btn><Btn variant="primary" icon={I.check} onClick={save} disabled={busy}>Simpan musim</Btn></div>
    </div>
  );
}
