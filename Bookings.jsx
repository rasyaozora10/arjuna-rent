// Panel admin: daftar booking, konfirmasi DP, tolak, batalkan, selesai, input manual.
import { useEffect, useState } from 'react';
import { api, useApi } from '../../api.js';
import { useToast } from '../../context.jsx';
import { Btn, Field, Input, Select, Alert, Modal, PageLoading, ErrorBox } from '../../components/Bits.jsx';
import { I } from '../../components/Icons.jsx';
import { rupiah, rupiahPendek, fmtRentang, cls, statusLabel, waHref, addDays, todayLocal, diffDays } from '../../format.js';

const FILTERS = [['pending', 'Menunggu'], ['confirmed', 'Dikonfirmasi'], ['done', 'Selesai'], ['rejected', 'Ditolak'], ['cancelled', 'Dibatalkan'], ['all', 'Semua']];
const BADGE = { pending: 'badge-pending', confirmed: 'badge-confirmed', rejected: 'badge-rejected', cancelled: 'badge-cancelled', done: 'badge-done' };
const TIMES = ['00:00', '06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];

export default function BookingsPanel({ onGoto, focusCode }) {
  const toast = useToast();
  const [filter, setFilter] = useState('pending');
  const [q, setQ] = useState(focusCode || '');
  useEffect(() => { if (focusCode) { setQ(focusCode); setFilter('all'); } }, [focusCode]);
  const { data, loading, error, reload } = useApi(`/admin/bookings?status=${filter === 'all' ? '' : filter}&q=${encodeURIComponent(q)}`, { interval: 10000 });
  const [modal, setModal] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);

  const run = async (fn, okMsg) => {
    try { const r = await fn(); toast(okMsg || r?.message || 'Berhasil.', 'success'); reload(); return r; }
    catch (e) {
      if (e.status === 409) setModal({ type: 'conflict', data: e.data, booking: modal?.booking || null });
      else toast(e.message, 'error');
      return null;
    }
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <div><h2>Booking</h2><p className="muted small">Menunggu Konfirmasi → cek DP → Konfirmasi (unit terkunci). Selesai/Batalkan melepaskan unit.</p></div>
        <Btn variant="dark" size="sm" icon={I.plus} onClick={() => setManualOpen(true)}>Input booking manual</Btn>
      </div>
      <div className="booking-filters">
        <div className="filters">
          {FILTERS.map(([k, label]) => (
            <button key={k} type="button" className={cls('chip', filter === k && 'on')} onClick={() => setFilter(k)}>{label}<span className="count">{data?.counts?.[k] ?? (k === 'all' ? Object.values(data?.counts || {}).reduce((a, b) => a + b, 0) : '')}</span></button>
          ))}
        </div>
        <div className="input-wrap"><I.search size={16} /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kode / nama / nomor" aria-label="Cari booking" /></div>
      </div>
      {error ? <ErrorBox error={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading label="Memuat booking…" /> : null}
      {data && data.bookings.length === 0 ? <p className="muted empty">Tidak ada booking pada filter ini.</p> : null}
      <div className="booking-list">
        {data?.bookings.map((b) => (
          <BookingRow key={b.id} b={b} onAct={(type) => {
            if (type === 'done-direct') run(() => api(`/admin/bookings/${b.id}/done`, { method: 'POST' }), 'Booking ditandai Selesai.');
            else if (type === 'delete') run(() => api(`/admin/bookings/${b.id}`, { method: 'DELETE' }), 'Booking dihapus dari daftar.');
            else setModal({ type, booking: b });
          }} />
        ))}
      </div>

      <Modal open={modal?.type === 'confirm'} onClose={() => setModal(null)} title="Konfirmasi DP" actions={<>
        <Btn variant="ghost" onClick={() => setModal(null)}>Batal</Btn><Btn variant="primary" icon={I.check} onClick={async () => { const r = await run(() => api(`/admin/bookings/${modal.booking.id}/confirm`, { method: 'POST', body: { unit_id: modal.unitId, final_total: modal.finalTotal } }), 'DP dikonfirmasi. Unit terkunci & stok diperbarui.'); if (r) setModal(null); }}>Konfirmasi & Kunci Unit</Btn></>}>
        {modal?.booking ? <ConfirmBody modal={modal} setModal={setModal} /> : null}
      </Modal>

      <Modal open={modal?.type === 'reject'} onClose={() => setModal(null)} title="Tolak booking?" actions={<>
        <Btn variant="ghost" onClick={() => setModal(null)}>Kembali</Btn><Btn variant="danger" onClick={async () => { const r = await run(() => api(`/admin/bookings/${modal.booking.id}/reject`, { method: 'POST', body: { note: modal.note } }), 'Booking ditolak.'); if (r) setModal(null); }}>Tolak Booking</Btn></>}>
        <p className="small muted">Booking <b>{modal?.booking?.code}</b> ({modal?.booking?.customer_name}) akan ditandai ditolak dan tidak mengunci unit.</p>
        <Field label="Catatan (opsional)"><Input value={modal?.note || ''} onChange={(e) => setModal({ ...modal, note: e.target.value })} placeholder="Misal: DP tidak masuk dalam 1x24 jam" /></Field>
      </Modal>

      <Modal open={modal?.type === 'cancel'} onClose={() => setModal(null)} title="Batalkan booking?" actions={<>
        <Btn variant="ghost" onClick={() => setModal(null)}>Kembali</Btn><Btn variant="danger" onClick={async () => { const r = await run(() => api(`/admin/bookings/${modal.booking.id}/cancel`, { method: 'POST', body: { note: modal.note } }), 'Booking dibatalkan. Unit kembali tersedia.'); if (r) setModal(null); }}>Batalkan Booking</Btn></>}>
        <p className="small muted">Booking <b>{modal?.booking?.code}</b> ({modal?.booking?.customer_name}){modal?.booking?.unit_code ? <> pada unit <b>{modal.booking.unit_code}</b></> : null} akan dibatalkan. Unit langsung tersedia lagi.</p>
        <Field label="Catatan (opsional)"><Input value={modal?.note || ''} onChange={(e) => setModal({ ...modal, note: e.target.value })} placeholder="Alasan pembatalan" /></Field>
      </Modal>

      <Modal open={modal?.type === 'conflict'} onClose={() => setModal(null)} title="Konfirmasi ditolak: bentrok" actions={<Btn variant="primary" onClick={() => setModal(null)}>Tutup</Btn>}>
        <div className="conflict-modal">
          <Alert tone="warning" icon={I.alert}>{modal?.data?.error}</Alert>
          {modal?.data?.blockers?.length ? (
            <div className="table-wrap"><table className="data"><thead><tr><th>Kode</th><th>Unit</th><th>Tanggal</th><th>Pelanggan</th></tr></thead>
              <tbody>{modal.data.blockers.map((b) => <tr key={b.booking_code}><td>{b.booking_code}</td><td>{b.unit_code}</td><td>{fmtRentang(b.start_date, b.end_date)}</td><td>{b.customer_name}</td></tr>)}</tbody></table></div>
          ) : null}
          {modal?.data?.suggestion?.other_cars?.length ? <p className="small muted">Sarankan pelanggan mobil lain: {modal.data.suggestion.other_cars.map((c) => c.name).join(', ')}</p> : null}
          {modal?.data?.suggestion?.alt_start ? <p className="small muted">Atau tanggal lain mulai {fmtRentang(modal.data.suggestion.alt_start.start, modal.data.suggestion.alt_start.end)}.</p> : null}
        </div>
      </Modal>

      <ManualBooking open={manualOpen} onClose={() => setManualOpen(false)} onDone={() => { setManualOpen(false); reload(); }} onConflict={(d) => { setManualOpen(false); setModal({ type: 'conflict', data: d, booking: null }); }} />
    </div>
  );
}

function ConfirmBody({ modal, setModal }) {
  const { data, loading } = useApi(modal?.booking ? `/admin/bookings/${modal.booking.id}/free-units` : null);
  const b = modal.booking;
  useEffect(() => { if (data && !modal.unitId) setModal({ ...modal, unitId: data.units[0]?.id || null }); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="confirm-body">
      <dl className="kv">
        <div><dt>Kode</dt><dd>{b.code}</dd></div>
        <div><dt>Pelanggan</dt><dd>{b.customer_name} · {b.customer_phone}</dd></div>
        <div><dt>Mobil</dt><dd>{b.car_name} · {b.package === '24h' ? '24 jam' : `${b.days} hari`}</dd></div>
        <div><dt>Tanggal</dt><dd>{b.package === '24h' ? `${fmtRentang(b.start_date, b.end_date)} · ambil ${b.pickup_time.replace(':', '.')}` : fmtRentang(b.start_date, b.end_date)}</dd></div>
        <div><dt>Ambil / antar</dt><dd>{b.pickup_location}<br />{b.return_location}</dd></div>
        <div><dt>Total</dt><dd>{b.price_negotiable ? `${rupiah(b.total || 0)} + harga menyesuaikan` : rupiah(b.total)}</dd></div>
      </dl>
      {loading ? <p className="muted small">Memeriksa unit yang bebas…</p> : data && (
        <Field label="Unit yang dikunci" hint={`Ada ${data.units.length} dari ${data.total} unit bebas di seluruh rentang ini.`}>
          <Select value={modal.unitId || ''} onChange={(e) => setModal({ ...modal, unitId: Number(e.target.value) })}>
            {data.units.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
          </Select>
        </Field>
      )}
      <Field label="Total final (Rp)" hint="Isi bila harga disepakati berbeda (misal saat harga menyesuaikan).">
        <Input inputMode="numeric" value={modal.finalTotal || ''} onChange={(e) => setModal({ ...modal, finalTotal: e.target.value })} placeholder={b.price_negotiable ? 'Harga yang disepakati' : `Sesuai perhitungan (${rupiah(b.total)})`} />
      </Field>
      <p className="small muted">Server mengecek ulang bentrok pada unit fisik sebelum mengunci — bila unit sudah terisi, konfirmasi akan ditolak.</p>
    </div>
  );
}

function BookingRow({ b, onAct }) {
  const today = todayLocal();
  const overdue = b.status === 'pending' && b.start_date < today;
  return (
    <div className={cls('booking-row', `st-${b.status}`)}>
      <div className="br-main">
        <span className="br-code">{b.code}</span>
        <h3>{b.car_name}</h3>
        <span className="br-meta">{b.package === '24h' ? '24 jam' : `${b.days} hari`} · {b.source === 'manual' ? 'input admin' : 'dari website'}</span>
      </div>
      <div className="br-dates"><I.calendar size={15} /><span>{b.package === '24h' ? `${fmtRentang(b.start_date, b.end_date)} · ${String(b.pickup_time).replace(':', '.')}` : fmtRentang(b.start_date, b.end_date)}{overdue ? <em className="br-overdue">lewat tanggal mulai</em> : null}</span></div>
      <div className="br-cust"><b>{b.customer_name}</b><a href={waHref(b.customer_phone, `Halo ${b.customer_name}, dari Arjuna Rent Car soal booking ${b.code}.`)} target="_blank" rel="noopener noreferrer"><I.whatsapp size={13} />{b.customer_phone.replace(/^62/, '0')}</a></div>
      <div className="br-total"><b>{b.final_total ? rupiah(b.final_total) : b.price_negotiable ? `${rupiah(b.total || 0)} +` : rupiah(b.total)}</b>{b.unit_code ? <span>Unit {b.unit_code}</span> : <span>Belum ada unit</span>}</div>
      <span className={cls('badge', BADGE[b.status])}>{statusLabel[b.status]}</span>
      <div className="br-actions">
        {b.status === 'pending' ? <><Btn size="sm" variant="primary" icon={I.check} onClick={() => onAct('confirm')}>Konfirmasi DP</Btn><Btn size="sm" variant="outline-danger" onClick={() => onAct('reject')}>Tolak</Btn></> : null}
        {b.status === 'confirmed' ? <><Btn size="sm" variant="dark" icon={I.check} onClick={() => onAct('done-direct')}>Selesai</Btn><Btn size="sm" variant="outline-danger" onClick={() => onAct('cancel')}>Batalkan</Btn></> : null}
        {!['pending', 'confirmed'].includes(b.status) ? <Btn size="sm" variant="ghost" icon={I.trash} onClick={() => onAct('delete')}>Hapus</Btn> : null}
      </div>
    </div>
  );
}

function ManualBooking({ open, onClose, onDone, onConflict }) {
  const toast = useToast();
  const { data } = useApi('/admin/cars', { enabled: open });
  const cars = data?.cars || [];
  const today = todayLocal();
  const blank = () => ({ car_id: '', package: 'daily', start: addDays(today, 1), end: addDays(today, 1), pickup_time: '10:00', customer_name: '', customer_phone: '', pickup_location: 'Kantor Arjuna — Graha Kirana', return_location: 'Kantor Arjuna — Graha Kirana', notes: '', admin_note: 'Pesanan via WhatsApp / datang ke kantor.', confirm_now: true, final_total: '' });
  const [f, setF] = useState(blank);
  useEffect(() => { if (open) setF((prev) => ({ ...blank(), car_id: cars[0]?.id || prev.car_id })); }, [open, cars[0]?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => { const v = e.target.value; setF((p) => ({ ...p, [k]: v, ...(k === 'package' ? { end: k === '24h' ? addDays(p.start, 1) : p.end } : {}) })); };
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!f.car_id) { toast('Pilih mobil.', 'error'); return; }
    setBusy(true);
    try {
      const r = await api('/admin/bookings', { method: 'POST', body: f });
      toast(r.booking.status === 'confirmed' ? `Booking manual ${r.booking.code} dibuat & dikonfirmasi (unit ${r.booking.unit_code}).` : `Booking manual ${r.booking.code} disimpan sebagai menunggu konfirmasi.`, 'success');
      onDone();
    } catch (err) { if (err.status === 409) onConflict(err.data); else toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  const car = cars.find((c) => c.id === Number(f.car_id));
  return (
    <Modal open={open} onClose={onClose} title="Input booking manual" wide actions={<><Btn variant="ghost" onClick={onClose}>Batal</Btn><Btn variant="primary" icon={I.check} onClick={submit} disabled={busy}>{f.confirm_now ? 'Simpan & Konfirmasi' : 'Simpan sebagai Menunggu'}</Btn></>}>
      <form className="manual-form" onSubmit={submit}>
        <div className="manual-grid">
          <Field label="Mobil" required><Select value={f.car_id} onChange={set('car_id')}>{cars.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.units.filter((u) => u.is_active).length} unit)</option>)}</Select></Field>
          <Field label="Paket"><Select value={f.package} onChange={set('package')}><option value="daily">Harian (per hari)</option><option value="24h">24 Jam Bebas</option></Select></Field>
          <Field label="Tanggal mulai" required><Input type="date" value={f.start} min={today} onChange={(e) => { const s = e.target.value; setF((p) => ({ ...p, start: s, end: p.package === '24h' ? addDays(s, 1) : p.end < s ? s : p.end })); }} /></Field>
          {f.package === 'daily' ? <Field label="Tanggal selesai" required><Input type="date" value={f.end} min={f.start} onChange={set('end')} /></Field> : <Field label="Jam ambil"><Select value={f.pickup_time} onChange={set('pickup_time')}>{TIMES.map((t) => <option key={t} value={t}>{t.replace(':', '.')}</option>)}</Select></Field>}
          <Field label="Nama pelanggan" required><Input value={f.customer_name} onChange={set('customer_name')} /></Field>
          <Field label="Nomor WhatsApp" required hint="Contoh 081238667624"><Input inputMode="tel" value={f.customer_phone} onChange={set('customer_phone')} /></Field>
          <Field label="Lokasi ambil"><Input value={f.pickup_location} onChange={set('pickup_location')} /></Field>
          <Field label="Lokasi antar"><Input value={f.return_location} onChange={set('return_location')} /></Field>
        </div>
        <div className="manual-grid">
          <Field label="Total final (Rp)" hint={car ? `Perhitungan: weekday ${rupiahPendek(car.price_weekday)} / weekend ${rupiahPendek(car.price_weekend)} / 24 jam ${rupiahPendek(car.price_24h)} per hari. Kosongkan untuk memakai perhitungan otomatis.` : ''}><Input inputMode="numeric" value={f.final_total} onChange={set('final_total')} placeholder="Kosongkan = otomatis" /></Field>
          <Field label="Catatan untuk pelanggan / catatan armada"><Input value={f.notes} onChange={set('notes')} /></Field>
        </div>
        <Field label="Catatan admin"><Input value={f.admin_note} onChange={set('admin_note')} /></Field>
        <label className="check"><input type="checkbox" checked={f.confirm_now} onChange={(e) => setF((p) => ({ ...p, confirm_now: e.target.checked }))} />Langsung konfirmasi (DP sudah masuk) — unit langsung dikunci; server tetap mengecek bentrok.</label>
      </form>
    </Modal>
  );
}
export { diffDays };
