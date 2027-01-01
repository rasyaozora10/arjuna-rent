import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, useApi } from '../api.js';
import { useApp, useToast } from '../context.jsx';
import Calendar from '../components/Calendar.jsx';
import { PriceBreakdown } from '../components/PriceBreakdown.jsx';
import { Btn, Field, Input, Select, Alert, Modal, ErrorBox, PageLoading } from '../components/Bits.jsx';
import { I } from '../components/Icons.jsx';
import { Motif, Loader } from '../components/Motif.jsx';
import { rupiahPendek, rupiah, fmtRentang, diffDays, addDays, waHref, scrollIntoViewById, cls } from '../format.js';

const TIMES = ['00:00', '06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];
const blank = { name: '', phone: '', pickupMode: 'kantor', pickup: '', returnMode: 'kantor', ret: '', notes: '' };

export default function CarDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { settings, effectiveRange, today } = useApp();
  const { data, loading, error } = useApi(`/cars/${slug}`);
  const car = data?.car;
  const min = today || undefined;

  const [pkg, setPkg] = useState('daily');
  const [range, setRange] = useState(effectiveRange);
  const [time, setTime] = useState('10:00');
  const [dailyTime, setDailyTime] = useState('00:00');
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [conflict, setConflict] = useState(null);
  const [sending, setSending] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [tick, setTick] = useState(0);
  const formRef = useRef(null);

  useEffect(() => { if (effectiveRange) setRange(effectiveRange); }, [effectiveRange?.start, effectiveRange?.end]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPkg('daily'); setRange(effectiveRange); setErrors({}); setConflict(null); setForm(blank); window.scrollTo(0, 0); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setConflict(null); setErrors({}); }, [range?.start, range?.end, pkg]);

  const complete = !!(range?.start && range?.end);
  const pickupTime = pkg === '24h' ? time : dailyTime;
  const availPath = car && complete ? `/availability?car_id=${car.id}&package=${pkg}&start=${range.start}&end=${range.end}&pickup_time=${pickupTime}&t=${tick}` : null;
  const quotePath = car && complete ? `/quote?car_id=${car.id}&package=${pkg}&start=${range.start}&end=${range.end}&pickup_time=${pickupTime}&t=${tick}` : null;
  const avail = useApi(availPath, { interval: 30000 });
  const quote = useApi(quotePath, { interval: 30000 });
  const available = complete && avail.data?.available;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const photos = useMemo(() => [car?.photo, ...(car?.photos || [])].filter(Boolean), [car]);

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Isi nama lengkap.';
    if (!/^(\+62|62|0)?\d{8,13}$/.test(form.phone.replace(/[\s-]/g, ''))) errs.phone = 'Nomor WhatsApp tidak valid, contoh 081238667624.';
    if (form.pickupMode === 'alamat' && form.pickup.trim().length < 5) errs.pickup = 'Isi alamat pengambilan.';
    if (form.returnMode === 'alamat' && form.ret.trim().length < 5) errs.ret = 'Isi alamat pengembalian.';
    return errs;
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (!car || !complete) { toast('Pilih tanggal sewa terlebih dahulu.', 'error'); scrollIntoViewById('kalender'); return; }
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); scrollIntoViewById('booking-form'); toast('Lengkapi data yang bertanda merah.', 'error'); return; }
    setSending(true);
    try {
      const r = await api('/bookings', {
        method: 'POST',
        body: {
          slug: car.slug, package: pkg, start: range.start, end: range.end, pickup_time: pickupTime,
          customer_name: form.name, customer_phone: form.phone,
          pickup_location: form.pickupMode === 'kantor' ? `Kantor Arjuna — ${settings?.address || 'Graha Kirana'}` : form.pickup,
          return_location: form.returnMode === 'kantor' ? `Kantor Arjuna — ${settings?.address || 'Graha Kirana'}` : form.ret,
          notes: form.notes,
        },
      });
      try { sessionStorage.setItem(`arc-${r.code}`, JSON.stringify(r)); } catch { /* storage penuh */ }
      window.open(r.whatsapp_url, '_blank', 'noopener,noreferrer');
      navigate(`/booking-terkirim/${r.code}`, { state: r });
    } catch (err) {
      if (err.status === 409) { setConflict(err.data); toast(err.message, 'error'); setTick((t) => t + 1); } else toast(err.message || 'Gagal mengirim booking.', 'error');
    } finally { setSending(false); }
  };

  if (error) return <section className="theme-dark section"><div className="container"><ErrorBox error={error} /></div></section>;
  if (loading || !car) return <section className="theme-dark section"><div className="container"><PageLoading label="Memuat mobil…" /></div></section>;

  const conflictMsg = conflict?.error || (avail.data && !avail.data.available ? avail.data.message : null);
  const suggestion = conflict?.suggestion || avail.data?.suggestion;

  return (
    <section className={cls('detail theme-dark', 'has-sticky')}>
      <div className="container detail-grid">
        <div className="detail-main">
          <Link to="/" className="back-link"><I.arrowLeft size={16} />Kembali ke armada</Link>
          <div className="car-hero">
            <img src={car.photo} alt={car.name} width="370" height="220" />
            <span className={cls('badge', !complete ? 'badge-tag' : available ? avail.data.free_units < avail.data.total_units ? 'badge-low' : 'badge-ready' : 'badge-sold')}>
              {!complete ? 'Pilih tanggal' : available ? (avail.data.free_units < avail.data.total_units ? `Sisa ${avail.data.free_units} unit` : 'Ready to Book') : 'SOLD'}
            </span>
          </div>
          <h1>{car.name}</h1>
          <div className="spec-row detail-spec">
            <span><I.gearbox size={16} />{car.transmission === 'matic' ? 'Matic' : 'Manual'}</span>
            <span><I.seat size={16} />{car.seats} kursi</span>
            <span><I.fuel size={16} />{car.fuel}</span>
            <span><I.car size={16} />{data.units?.total || 0} unit</span>
          </div>
          <div className="price-strip">
            <div><small>Weekday</small><b>{rupiah(car.price_weekday)}</b><small>/hari · s.d. 23.00</small></div>
            <div><small>Weekend</small><b>{rupiah(car.price_weekend)}</b><small>/hari · s.d. 22.00</small></div>
            <div><small>24 jam</small><b>{rupiah(car.price_24h)}</b><small>bebas pilih jam</small></div>
          </div>
          {data.seasons?.length ? (
            <div className="season-row">
              {data.seasons.map((s) => <span key={s.id} className="badge badge-holiday"><I.clock size={13} />{s.name}: {fmtRentang(s.start, s.end)} · {s.price === null ? 'Harga menyesuaikan' : rupiah(s.price)}</span>)}
            </div>
          ) : null}
          <p className="detail-desc">{car.description}</p>
          {car.highlights?.length ? <ul className="highlights">{car.highlights.map((h) => <li key={h}><I.check size={15} />{h}</li>)}</ul> : null}
          {photos.length > 1 ? (
            <>
              <h2 className="detail-sub">Galeri</h2>
              <div className="thumb-row">
                {photos.map((p) => <button type="button" key={p} className="thumb" onClick={() => setLightbox(p)} aria-label="Perbesar foto"><img src={p} alt={`${car.name}`} loading="lazy" /></button>)}
              </div>
            </>
          ) : null}
        </div>

        <aside className="detail-side">
          <div className="booking-card">
            <div className="pkg-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={pkg === 'daily'} className={cls('pkg-tab', pkg === 'daily' && 'on')} onClick={() => { setPkg('daily'); if (range?.start) setRange({ start: range.start, end: null }); }}>Harian<small>1–60 hari · per hari</small></button>
              <button type="button" role="tab" aria-selected={pkg === '24h'} className={cls('pkg-tab', pkg === '24h' && 'on')} onClick={() => { setPkg('24h'); if (range?.start) setRange({ start: range.start, end: addDays(range.start, 1) }); }}>24 Jam<small>pilih jam ambil</small></button>
            </div>
            {pkg === '24h' ? (
              <Field label="Jam ambil"><Select value={time} onChange={(e) => setTime(e.target.value)}>{TIMES.map((t) => <option key={t} value={t}>{t.replace(':', '.')}</option>)}</Select></Field>
            ) : null}
            <div id="kalender">
              <Calendar slug={car.slug} mode={pkg} value={range} onChange={setRange} minDate={min} seasons={data.seasons || []} refreshKey={tick} />
            </div>
            {range?.start ? (
              <div className="range-summary"><span>{pkg === '24h' ? `${fmtRentang(range.start, addDays(range.start, 1))}` : complete ? fmtRentang(range.start, range.end) : 'Pilih tanggal selesai'}</span><b>{complete ? (pkg === '24h' ? '24 jam' : `${diffDays(range.start, range.end) + 1} hari`) : ''}</b></div>
            ) : <p className="muted small">Pilih tanggal mulai (dan selesai) pada kalender.</p>}

            {complete && avail.loading ? <div className="inline-loading"><Loader size={24} label="Cek ketersediaan…" /></div> : null}
            {complete && !avail.loading && (!available || conflict) ? (
              <div className="conflict-box">
                <Alert tone="warning" icon={I.alert}>
                  <b>{conflict?.code === 'FRAGMENTED' || avail.data?.fragmented ? 'Tidak ada satu unit yang kosong sepanjang rentang ini.' : 'Mobil ini sudah ter-booking pada tanggal yang dipilih.'}</b><br />
                  {conflictMsg}
                </Alert>
                {suggestion ? (
                  <div className="suggestion">
                    {suggestion.alt_start ? <span>Coba mulai <b>{fmtRentang(suggestion.alt_start.start, suggestion.alt_start.end, { tahun: false })}</b> untuk mobil ini.</span> : null}
                    {suggestion.other_cars?.length ? (
                      <span>Mobil lain untuk tanggal yang sama: {suggestion.other_cars.map((c) => <Link key={c.id} to={`/mobil/${c.slug}`}>{c.name}</Link>)}</span>
                    ) : null}
                  </div>
                ) : null}
                <div className="conflict-actions">
                  <Btn variant="ghost" size="sm" icon={I.arrowLeft} onClick={() => { setRange(null); scrollIntoViewById('kalender'); }}>Ganti tanggal</Btn>
                  <Link className="btn btn-primary btn-sm" to="/#armada">Lihat mobil lain</Link>
                </div>
              </div>
            ) : null}

            {complete && available && !conflict ? (
              <>
                <div className="avail-line"><I.check size={16} />{avail.data.free_units < avail.data.total_units ? `Sisa ${avail.data.free_units} dari ${avail.data.total_units} unit untuk tanggal ini` : `Semua ${avail.data.total_units} unit tersedia`}</div>
                {quote.data ? <PriceBreakdown quote={quote.data} pkg={pkg} /> : <InlineLoadingSafe />}
                <form ref={formRef} id="booking-form" className="form-section" onSubmit={submit} noValidate>
                  <span className="form-title"><Motif size={10} />Data penyewa</span>
                  <div className="form-grid">
                    <Field label="Nama lengkap" required error={errors.name}><Input value={form.name} onChange={set('name')} placeholder="Nama sesuai KTP/ID" autoComplete="name" /></Field>
                    <Field label="Nomor WhatsApp" required error={errors.phone} hint="Kode booking & konfirmasi dikirim ke nomor ini."><Input inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="0812 3456 7890" autoComplete="tel" /></Field>
                    {pkg === 'daily' ? <Field label="Perkiraan jam ambil" hint="Weekday sampai 23.00, weekend sampai 22.00."><Select value={dailyTime} onChange={(e) => setDailyTime(e.target.value)}>{TIMES.map((t) => <option key={t} value={t}>{t.replace(':', '.')}</option>)}</Select></Field> : null}
                    <Field label="Lokasi ambil" required>
                      <Select value={form.pickupMode} onChange={set('pickupMode')}><option value="kantor">Ambil di kantor Arjuna (Graha Kirana)</option><option value="alamat">Antar ke alamat saya</option></Select>
                    </Field>
                    {form.pickupMode === 'alamat' ? <Field label="Alamat pengambilan" required error={errors.pickup}><Input value={form.pickup} onChange={set('pickup')} placeholder="Nama tempat / alamat lengkap" /></Field> : null}
                    <Field label="Lokasi pengembalian" required>
                      <Select value={form.returnMode} onChange={set('returnMode')}><option value="kantor">Kembali di kantor Arjuna</option><option value="alamat">Diambil di alamat saya</option></Select>
                    </Field>
                    {form.returnMode === 'alamat' ? <Field label="Alamat pengembalian" required error={errors.ret}><Input value={form.ret} onChange={set('ret')} placeholder="Nama tempat / alamat lengkap" /></Field> : null}
                    <Field label="Catatan (opsional)"><textarea className="textarea" rows={2} value={form.notes} onChange={set('notes')} placeholder="Misal: kebutuhan child seat, antar malam, dll." /></Field>
                  </div>
                  <Btn type="submit" block icon={I.whatsapp} disabled={sending}>{sending ? 'Menyimpan booking…' : 'Kirim Booking & Buka WhatsApp'}</Btn>
                  <p className="form-note"><I.lock size={14} /><span>Booking tersimpan sebagai <b>Menunggu Konfirmasi</b>. Unit terkunci setelah DP dikonfirmasi admin.</span></p>
                </form>
              </>
            ) : null}
          </div>
          <p className="side-help">Butuh bantuan? <a href={waHref(settings?.whatsapp, `Halo Arjuna Rent Car, saya ingin bertanya tentang sewa ${car.name}.`)} target="_blank" rel="noopener noreferrer">Chat WhatsApp</a></p>
        </aside>
      </div>
      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title={car.name}>
        {lightbox ? <img src={lightbox} alt={car.name} className="lightbox-img" /> : null}
      </Modal>
      {complete && available && !conflict ? (
        <div className="sticky-bar theme-dark">
          <div className="sticky-info"><span className="sticky-car">{car.name}</span><b>{quote.data ? (quote.data.negotiable ? 'Harga menyesuaikan' : rupiah(quote.data.total)) : '…'}<small>{pkg === '24h' ? ' · 24 jam' : ` · ${diffDays(range.start, range.end) + 1} hari`}</small></b></div>
          <Btn variant="primary" icon={I.whatsapp} onClick={() => formRef.current?.requestSubmit()}>Kirim Booking</Btn>
        </div>
      ) : null}
    </section>
  );
}
const InlineLoadingSafe = () => <div className="inline-loading"><Loader size={22} /></div>;
