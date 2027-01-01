// Panel admin: kelola mobil, jumlah unit, harga.
import { useEffect, useState } from 'react';
import { api, useApi } from '../../api.js';
import { useToast } from '../../context.jsx';
import { Btn, Field, Input, Select, Alert, PageLoading, ErrorBox } from '../../components/Bits.jsx';
import { I } from '../../components/Icons.jsx';
import { rupiahPendek, cls, copyText } from '../../format.js';

const editable = (c) => ({
  name: c.name, brand: c.brand, transmission: c.transmission, seats: c.seats,
  price_weekday: c.price_weekday, price_weekend: c.price_weekend, price_24h: c.price_24h,
  photo: c.photo, photos: (c.photos || []).join('\n'), description: c.description, highlights: (c.highlights || []).join('\n'),
  is_active: c.is_active, sort_order: c.sort_order,
});

export default function CarsPanel() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi('/admin/cars', { interval: 60000 });
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data) return;
    const first = data.cars.find((c) => c.id === 0);
    if (first && !edit) setEdit({ ...editable(first), id: 0, isNew: true });
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn, okMsg) => {
    setBusy(true);
    try { await fn(); if (okMsg) toast(okMsg, 'success'); reload(); return true; }
    catch (e) { toast(e.message, 'error'); return false; }
    finally { setBusy(false); }
  };
  const save = async () => {
    const body = { ...edit, photos: edit.photos.split('\n').map((s) => s.trim()).filter(Boolean), highlights: edit.highlights.split('\n').map((s) => s.trim()).filter(Boolean) };
    const ok = edit.isNew ? await run(() => api('/admin/cars', { method: 'POST', body }), 'Mobil ditambahkan.') : await run(() => api(`/admin/cars/${edit.id}`, { method: 'PUT', body }), 'Data mobil & harga tersimpan di database.');
    if (ok) setEdit(null);
  };
  const setUnits = (car, n) => n >= 0 && run(() => api(`/admin/cars/${car.id}/units`, { method: 'POST', body: { count: n } }), `Jumlah unit ${car.name}: ${n}.`);
  const patchUnit = (u, patch) => run(() => api(`/admin/units/${u.id}`, { method: 'PATCH', body: patch }));
  const delUnit = (u) => run(() => api(`/admin/units/${u.id}`, { method: 'DELETE' }), 'Unit dihapus.');
  const dup = async (t) => { if (await copyText(t)) toast('Slug disalin', 'success'); };

  if (loading && !data) return <PageLoading label="Memuat mobil…" />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const editing = data.cars.find((c) => c.id === edit?.id);
  return (
    <div className="cars-admin">
      <div className="panel-head">
        <div><h2>Mobil, unit & harga</h2><p className="muted small">Harga weekend, 24 jam, dan jumlah unit di bawah adalah <b>data contoh</b> — silakan sesuaikan. Stok dihitung dari unit fisik.</p></div>
        <Btn variant="dark" size="sm" icon={I.plus} onClick={() => setEdit({ ...editable({ name: 'Mobil Baru', brand: '', transmission: 'matic', seats: 5, price_weekday: 300000, price_weekend: 350000, price_24h: 400000, photo: '/img/mobil-avanza.jpg', photos: [], description: '', highlights: [], is_active: 1, sort_order: data.cars.length }), id: 0, isNew: true })}>Tambah mobil</Btn>
      </div>
      {edit?.isNew ? <CarEdit e={edit} setEdit={setEdit} save={save} cancel={() => setEdit(null)} busy={busy} isNew /> : null}
      <div className="admin-car-list">
        {data.cars.map((c) => {
          const activeUnits = c.units.filter((u) => u.is_active);
          return (
            <div key={c.id} className={cls('panel admin-car', !c.is_active && 'inactive')}>
              <div className="admin-car-head">
                <img src={c.photo} alt="" className="admin-car-thumb" />
                <div className="admin-car-title">
                  <h3>{c.name}</h3>
                  <small>{c.transmission === 'matic' ? 'Matic' : 'Manual'} · {c.seats} kursi · /{c.slug} <button type="button" className="link-btn" onClick={() => dup(c.slug)}>salin</button></small>
                </div>
                <div className="admin-car-actions">
                  <label className="switch"><input type="checkbox" checked={!!c.is_active} onChange={(e) => run(() => api(`/admin/cars/${c.id}`, { method: 'PUT', body: { ...editable(c), is_active: e.target.checked, photos: c.photos, highlights: c.highlights } }))} /><span className="track" /><span>{c.is_active ? 'Tampil' : 'Disembunyikan'}</span></label>
                  <Btn size="sm" variant="dark" icon={I.edit} onClick={() => setEdit({ ...editable(c), id: c.id })}>Edit harga & detail</Btn>
                </div>
              </div>
              <div className="price-line"><span>Weekday <b>{rupiahPendek(c.price_weekday)}</b></span><span>Weekend <b>{rupiahPendek(c.price_weekend)}</b></span><span>24 jam <b>{rupiahPendek(c.price_24h)}</b></span><span className="badge badge-tag">contoh: weekend & 24 jam</span></div>
              {edit?.id === c.id ? (
                <CarEdit e={edit} setEdit={setEdit} save={save} cancel={() => setEdit(null)} busy={busy} units={c.units} setUnits={(n) => setUnits(c, n)} patchUnit={patchUnit} delUnit={delUnit} />
              ) : (
                <div className="units-line"><span>Unit aktif: <b>{activeUnits.length}</b>{c.units.length !== activeUnits.length ? <small> ({c.units.length - activeUnits.length} nonaktif)</small> : null}</span>
                  <div className="stepper"><Btn size="xs" variant="ghost" aria-label="Kurangi unit" onClick={() => setUnits(c, activeUnits.length - 1)}><I.minus size={14} /></Btn><Btn size="xs" variant="ghost" aria-label="Tambah unit" onClick={() => setUnits(c, activeUnits.length + 1)}><I.plus size={14} /></Btn></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CarEdit({ e, setEdit, save, cancel, busy, isNew, units = [], setUnits, patchUnit, delUnit }) {
  const set = (k) => (ev) => setEdit({ ...e, [k]: ev.target.value });
  return (
    <div className="car-edit">
      <div className="edit-grid">
        <Field label="Nama mobil"><Input value={e.name} onChange={set('name')} /></Field>
        <Field label="Merek"><Input value={e.brand} onChange={set('brand')} /></Field>
        <Field label="Transmisi"><Select value={e.transmission} onChange={set('transmission')}><option value="matic">Matic</option><option value="manual">Manual</option></Select></Field>
        <Field label="Jumlah kursi"><Input type="number" min={2} max={20} value={e.seats} onChange={set('seats')} /></Field>
        <Field label="Urutan tampil"><Input type="number" value={e.sort_order} onChange={set('sort_order')} /></Field>
        <label className="switch edit-switch"><input type="checkbox" checked={!!e.is_active} onChange={(ev) => setEdit({ ...e, is_active: ev.target.checked })} /><span className="track" /><span>Tampilkan di website</span></label>
      </div>
      <div className="edit-grid prices">
        <Field label="Harga weekday / hari (Rp)" hint="Senin–Kamis, 00.00–23.00"><Input type="number" min={0} step={1000} value={e.price_weekday} onChange={set('price_weekday')} /></Field>
        <Field label="Harga weekend / hari (Rp)" hint="Jumat–Minggu, 00.00–22.00 · contoh"><Input type="number" min={0} step={1000} value={e.price_weekend} onChange={set('price_weekend')} /></Field>
        <Field label="Harga 24 jam (Rp)" hint="Pilih jam ambil sendiri · contoh"><Input type="number" min={0} step={1000} value={e.price_24h} onChange={set('price_24h')} /></Field>
      </div>
      <Field label="Foto utama (path)" hint="Gambar render untuk kartu, latar gelap. Contoh: /img/mobil-brio.jpg"><Input value={e.photo} onChange={set('photo')} /></Field>
      <Field label="Foto galeri (satu path per baris)"><textarea className="textarea" rows={2} value={e.photos} onChange={set('photos')} /></Field>
      <Field label="Deskripsi"><textarea className="textarea" rows={3} value={e.description} onChange={set('description')} /></Field>
      <Field label="Keunggulan (satu per baris, maks. 6)"><textarea className="textarea" rows={3} value={e.highlights} onChange={set('highlights')} /></Field>
      {!isNew ? (
        <div className="units-box">
          <span className="field-label">Unit fisik ({units.filter((u) => u.is_active).length} aktif) — tambah/kurangi lewat stepper di atas</span>
          {units.map((u) => (
            <div key={u.id} className="unit-row">
              <b>{u.code}</b>
              <Input placeholder="Plat (opsional)" value={u.plate || ''} onChange={(ev) => patchUnit(u, { plate: ev.target.value })} aria-label={`Plat ${u.code}`} />
              <Input placeholder="Catatan unit" value={u.note || ''} onChange={(ev) => patchUnit(u, { note: ev.target.value })} aria-label={`Catatan ${u.code}`} />
              <label className="switch"><input type="checkbox" checked={!!u.is_active} onChange={(ev) => patchUnit(u, { is_active: ev.target.checked })} /><span className="track" /><span>{u.is_active ? 'Aktif' : 'Nonaktif'}</span></label>
              <Btn size="xs" variant="ghost" aria-label={`Hapus ${u.code}`} onClick={() => delUnit(u)}><I.trash size={14} /></Btn>
            </div>
          ))}
          {setUnits ? <div className="units-sync"><span>Jumlah unit aktif</span><div className="stepper"><Btn size="sm" variant="ghost" onClick={() => setUnits(units.filter((u) => u.is_active).length - 1)}><I.minus size={15} /></Btn><b>{units.filter((u) => u.is_active).length}</b><Btn size="sm" variant="ghost" onClick={() => setUnits(units.filter((u) => u.is_active).length + 1)}><I.plus size={15} /></Btn></div></div> : null}
        </div>
      ) : null}
      <Alert tone="info" icon={I.info}>Perubahan harga langsung dipakai di halaman pelanggan dan perhitungan booking berikutnya.</Alert>
      <div className="edit-actions"><Btn variant="ghost" onClick={cancel} disabled={busy}>Batal</Btn><Btn variant="primary" icon={I.check} onClick={save} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</Btn></div>
    </div>
  );
}
