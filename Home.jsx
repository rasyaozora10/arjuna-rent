import { useEffect, useMemo, useState } from 'react';
import { useApi } from '../api.js';
import { useApp, useToast } from '../context.jsx';
import { SectionHead, Btn, Field, Input, ErrorBox, PageLoading, SectionLink, Modal } from '../components/Bits.jsx';
import { CarCard } from '../components/CarCard.jsx';
import { I } from '../components/Icons.jsx';
import { Motif, MotifDivider, LogoMark } from '../components/Motif.jsx';
import { rupiahPendek, fmtRentang, fmtTanggal, todayLocal, addDays, diffDays, waHref, scrollIntoViewById, cls } from '../format.js';

const GALLERY = [
  { src: '/img/foto-kantor.jpg', alt: 'Kantor Arjuna Rent Car dengan spanduk dan mobil di depannya', cap: 'Kantor Arjuna Rent Car', wide: true },
  { src: '/img/foto-innova-bandara.jpg', alt: 'Toyota Innova mengantar di area bandara', cap: 'Innova Reborn — pengantaran di bandara' },
  { src: '/img/foto-raize.jpg', alt: 'Toyota Raize hitam di depan Amelia Guest House', cap: 'Raize — pengantaran tamu penginapan' },
  { src: '/img/foto-armada.jpg', alt: 'XL7, Calya, dan hatchback Arjuna parkir berjajar', cap: 'Sebagian armada Arjuna' },
  { src: '/img/foto-xl7.jpg', alt: 'Suzuki XL7 Arjuna', cap: 'Suzuki XL7' },
  { src: '/img/logo-arjuna.jpg', alt: 'Logo Arjuna Rent Car', cap: 'Arjuna Rent Car' },
  { src: '/img/poster-harga.jpg', alt: 'Poster daftar harga sewa mobil Arjuna Rent Car', cap: 'Poster daftar harga', contain: true },
];

export default function Home() {
  return (
    <>
      <Hero />
      <Fleet />
      <HowTo />
      <Tariff />
      <Gallery />
      <Location />
    </>
  );
}

function Hero() {
  const { settings, effectiveRange, setRange, today } = useApp();
  const toast = useToast();
  const min = today || todayLocal();
  const [start, setStart] = useState(effectiveRange?.start || addDays(min, 1));
  const [end, setEnd] = useState(effectiveRange?.end || addDays(min, 2));
  useEffect(() => { if (effectiveRange) { setStart(effectiveRange.start); setEnd(effectiveRange.end); } }, [effectiveRange?.start, effectiveRange?.end]);
  const submit = (e) => {
    e.preventDefault();
    if (!start || !end) { toast('Pilih tanggal mulai dan tanggal selesai.', 'error'); return; }
    if (start < min) { toast('Tanggal mulai tidak boleh sebelum hari ini.', 'error'); return; }
    const s = start, en = end < s ? s : end;
    if (en !== end) setEnd(s);
    setRange(s, en);
    scrollIntoViewById('armada');
    toast(`Menampilkan harga & status untuk ${fmtRentang(s, en, { tahun: false })}`, 'success');
  };
  return (
    <section className="hero theme-dark">
      <div className="container hero-inner">
        <div className="hero-copy">
          <span className="eyebrow"><Motif size={12} />{settings?.tagline || 'Rental Mobil Sahabat Mahasiswa'}</span>
          <LogoMark height={120} className="hero-logo" />
          <h1><span>Sewa mobil di Semarang,</span> <em>buka 24{'\u00a0'}jam.</em></h1>
          <p className="hero-sub">Cek tanggal, pilih mobil, kirim booking lewat WhatsApp. Status tiap mobil mengikuti unit fisik — yang sudah terisi penuh tidak bisa dipilih.</p>
          <div className="hero-facts">
            <span><I.clock size={15} />{settings?.hours || 'Buka 24 jam'}</span>
            <span><I.pin size={15} />Tembalang · Undip</span>
            <span><I.whatsapp size={15} />Booking via WhatsApp</span>
          </div>
        </div>
        <form className="quick-form theme-light" onSubmit={submit} aria-label="Cek ketersediaan cepat">
          <div className="quick-head">
            <h2>Cek Ketersediaan</h2>
            <span>Harga & status tiap mobil mengikuti tanggal ini</span>
          </div>
          <div className="quick-fields">
            <Field label="Tanggal mulai"><Input type="date" value={start} min={min} onChange={(e) => setStart(e.target.value)} required /></Field>
            <Field label="Tanggal selesai"><Input type="date" value={end} min={start || min} onChange={(e) => setEnd(e.target.value)} required /></Field>
          </div>
          <Btn type="submit" block icon={I.search}>Cek Ketersediaan</Btn>
        </form>
        <figure className="hero-photo">
          <img src="/img/foto-armada.jpg" alt="Armada Arjuna Rent Car: Suzuki XL7, Toyota Calya, dan hatchback parkir berjajar" width="1216" height="577" />
          <figcaption><span className="dot" />Armada Arjuna · Tembalang, Semarang</figcaption>
        </figure>
      </div>
    </section>
  );
}

const SEATS = [5, 7];

function Fleet() {
  const { effectiveRange, setRange, today } = useApp();
  const range = effectiveRange;
  const qs = range ? `?start=${range.start}&end=${range.end}` : '';
  const { data, loading, error } = useApi(`/cars${qs}`, { interval: 20000, enabled: !!range });
  const [trans, setTrans] = useState('all');
  const [seats, setSeats] = useState('all');
  const list = useMemo(() => (data?.cars || []).filter((c) => (trans === 'all' || c.transmission === trans) && (seats === 'all' || c.seats === seats)), [data, trans, seats]);
  const soldCount = (data?.cars || []).filter((c) => c.status === 'sold').length;
  if (error) return <section id="armada" className="section theme-dark"><div className="container"><ErrorBox error={error} /></div></section>;
  return (
    <section id="armada" className="section theme-dark fleet">
      <div className="container">
        <SectionHead eyebrow="Armada" title="Pilih mobil sesuai tanggalmu" text="Filter transmisi dan jumlah kursi. Kartu menampilkan harga total dan sisa unit untuk tanggal terpilih." />
        <div className="fleet-tools">
          <div className="chips" role="group" aria-label="Transmisi">
            <button type="button" className={cls('chip', trans === 'all' && 'on')} onClick={() => setTrans('all')}>Semua</button>
            <button type="button" className={cls('chip', trans === 'matic' && 'on')} onClick={() => setTrans('matic')}>Matic</button>
            <button type="button" className={cls('chip', trans === 'manual' && 'on')} onClick={() => setTrans('manual')}>Manual</button>
          </div>
          <div className="chips" role="group" aria-label="Jumlah kursi">
            <button type="button" className={cls('chip', seats === 'all' && 'on')} onClick={() => setSeats('all')}>Semua kursi</button>
            {SEATS.map((n) => <button key={n} type="button" className={cls('chip', seats === n && 'on')} onClick={() => setSeats(n)}>{n} kursi</button>)}
          </div>
        </div>
        <div className="range-line">
          {range ? (
            <>
              <span>Tanggal</span><b>{fmtRentang(range.start, range.end)} · {diffDays(range.start, range.end) + 1} hari</b>
              <button type="button" className="link-btn" onClick={() => { setRange(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Ganti tanggal</button>
              {soldCount ? <span className="range-note">{soldCount} mobil habis untuk tanggal ini</span> : null}
            </>
          ) : <span className="muted">Belum ada tanggal dipilih — harga menampilkan tarif per hari.</span>}
        </div>
        {loading && !data ? <PageLoading label="Memuat armada…" /> : (
          <div className="car-grid">
            {list.map((c) => <CarCard key={c.id} car={c} range={range} />)}
          </div>
        )}
        {!loading && list.length === 0 ? <p className="muted">Tidak ada mobil yang cocok dengan filter ini.</p> : null}
        <p className="fleet-note"><I.info size={15} />Harga weekend (Jumat–Minggu) berlaku sampai pukul 22.00, weekday sampai 23.00. Musim liburan mengikuti harga yang ditetapkan admin.</p>
      </div>
    </section>
  );
}

const STEPS = [
  { n: '01', title: 'Pilih tanggal & mobil', text: 'Masukkan tanggal mulai dan selesai. Kalender menampilkan tanggal yang sudah terisi penuh dan tidak bisa dipilih.' },
  { n: '02', title: 'Isi form, kirim lewat WhatsApp', text: 'Booking tersimpan sebagai Menunggu Konfirmasi. Pesan berisi kode booking, mobil, tanggal, dan total terbuka otomatis di WhatsApp.' },
  { n: '03', title: 'Transfer DP, unit terkunci', text: 'Admin mengonfirmasi DP masuk. Unit fisik langsung terkunci dan statusnya berubah di halaman pelanggan.' },
];

function HowTo() {
  return (
    <section id="cara-booking" className="section theme-light howto">
      <div className="container">
        <SectionHead eyebrow="Cara Booking" title="Tiga langkah, tanpa aplikasi tambahan" text="Semua lewat website dan WhatsApp — cukup dari HP." />
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.n}>
              <span className="step-num">{s.n}<Motif size={9} /></span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
        <MotifDivider />
      </div>
    </section>
  );
}

function Tariff() {
  const { data } = useApi('/cars');
  const { data: sData } = useApi('/seasons');
  const cars = data?.cars || [];
  const min = (k) => (cars.length ? Math.min(...cars.map((c) => c[k])) : null);
  const seasons = sData?.seasons || [];
  const items = [
    { title: 'Harian Weekday', note: 'Senin – Kamis · pemakaian 00.00 – 23.00', price: min('price_weekday') },
    { title: 'Harian Weekend', note: 'Jumat – Minggu · pemakaian 00.00 – 22.00', price: min('price_weekend') },
    { title: '24 Jam Bebas', note: 'Pilih jam ambil sendiri · harga khusus', price: min('price_24h') },
    ...seasons.map((s) => ({ title: `Musim ${s.name}`, note: `${fmtTanggal(s.start, { tahun: false })} – ${fmtTanggal(s.end)}`, price: null, negotiable: true })),
  ];
  return (
    <section id="tarif" className="section theme-dark tariff">
      <div className="container">
        <SectionHead eyebrow="Tarif" title="Harga jelas sebelum kamu booking" text="Sewa beberapa hari dihitung per hari: weekday, weekend, dan hari libur dihitung sesuai jenisnya. Harga musim liburan mengalahkan harga biasa." />
        <div className="tariff-grid">
          {items.map((t) => (
            <div key={t.title} className="tariff-card">
              <h3>{t.title}</h3>
              <p>{t.note}</p>
              {t.negotiable ? <b className="tariff-price negotiable">Harga menyesuaikan</b> : <b className="tariff-price">mulai <span>{t.price ? rupiahPendek(t.price) : '—'}</span> / hari</b>}
            </div>
          ))}
        </div>
        <div className="tariff-foot">
          <span>Harga weekday adalah harga resmi. Harga weekend, 24 jam, dan musim liburan masih <b>contoh</b> untuk uji coba — konfirmasi akhir lewat WhatsApp.</span>
          <SectionLink id="armada">Lihat harga per mobil<I.arrowRight size={15} /></SectionLink>
        </div>
      </div>
    </section>
  );
}

function Gallery() {
  const [lightbox, setLightbox] = useState(null);
  return (
    <section id="galeri" className="section theme-light gallery">
      <div className="container">
        <SectionHead eyebrow="Galeri" title="Armada & kantor" text="Foto asli dari operasional Arjuna Rent Car di Semarang. Ketuk untuk memperbesar." />
        <div className="gallery-grid">
          {GALLERY.map((g) => (
            <button type="button" key={g.src} className={cls('gallery-item', g.wide && 'wide', g.contain && 'contain')} onClick={() => setLightbox(g)} aria-label={`Perbesar: ${g.cap}`}>
              <img src={g.src} alt={g.alt} loading="lazy" />
              <span className="gallery-cap">{g.cap}</span>
            </button>
          ))}
        </div>
      </div>
      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title={lightbox?.cap} wide>
        {lightbox ? <img src={lightbox.src} alt={lightbox.alt} className="lightbox-img" /> : null}
      </Modal>
    </section>
  );
}

function Location() {
  const { settings } = useApp();
  const q = encodeURIComponent(settings?.maps_query || 'Graha Kirana Mulawarman Semarang');
  return (
    <section id="lokasi" className="section theme-dark location">
      <div className="container location-grid">
        <div className="location-copy">
          <SectionHead eyebrow="Lokasi & Kontak" title="Datang langsung atau chat dulu" text="Kantor di Graha Kirana, Banyumanik — dekat kawasan Tembalang dan Undip." motif={false} />
          <dl className="contact-list">
            <div><dt><I.pin size={16} />Alamat</dt><dd>{settings?.address}</dd></div>
            <div><dt><I.clock size={16} />Jam operasional</dt><dd>{settings?.hours}</dd></div>
            <div><dt><I.whatsapp size={16} />WhatsApp</dt><dd><a href={waHref(settings?.whatsapp, 'Halo Arjuna Rent Car, saya ingin bertanya tentang sewa mobil.')} target="_blank" rel="noopener noreferrer">{`+${String(settings?.whatsapp || '').replace(/\D/g, '')}`}</a></dd></div>
          </dl>
          <div className="contact-actions">
            <a className="btn btn-wa" href={waHref(settings?.whatsapp, 'Halo Arjuna Rent Car, saya ingin bertanya tentang sewa mobil.')} target="_blank" rel="noopener noreferrer"><I.whatsapp size={18} />Chat WhatsApp</a>
            <a className="btn btn-ghost" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer"><I.pin size={18} />Buka Google Maps</a>
          </div>
          {settings?.company ? <p className="muted small">{settings.company}</p> : null}
        </div>
        <div className="map-wrap">
          <div className="map-fallback">
            <I.pin size={22} />
            <span>{settings?.address}</span>
            <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer">Buka di Google Maps</a>
          </div>
          <iframe title="Peta lokasi Arjuna Rent Car" src={`https://maps.google.com/maps?q=${q}&t=&z=16&ie=UTF8&iwloc=&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </div>
      </div>
    </section>
  );
}
