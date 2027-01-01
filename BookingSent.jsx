import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { useToast } from '../context.jsx';
import { Btn, Alert } from '../components/Bits.jsx';
import { I } from '../components/Icons.jsx';
import { Loader, Motif } from '../components/Motif.jsx';
import { fmtRentang, rupiah, copyText, waHref } from '../format.js';

const parsePhone = (p) => String(p || '').replace(/\D/g, '').replace(/^62/, '0');

export function BookingSent() {
  const { code } = useParams();
  const { settings } = useApp();
  const toast = useToast();
  const location = useLocation();
  const [copied, setCopied] = useState(false);
  const data = location.state || readStored(code);
  const s = data?.summary;
  const copy = async () => { if (await copyText(code)) { setCopied(true); toast('Kode booking disalin', 'success'); setTimeout(() => setCopied(false), 2000); } };
  return (
    <section className="theme-dark section sent">
      <div className="container sent-inner">
        <div className="sent-card">
          <span className="sent-mark"><Motif size={40} /></span>
          <span className="eyebrow">Booking diterima</span>
          <h1>Menunggu Konfirmasi</h1>
          <p className="muted">Booking tersimpan di sistem Arjuna Rent Car. Lanjutkan ke WhatsApp untuk mengirim detail booking — admin akan memeriksa DP lalu mengonfirmasi unitnya.</p>
          <div className="sent-code">
            <span>Kode booking</span>
            <b>{code}</b>
            <button type="button" className="btn btn-ghost btn-xs" onClick={copy}><I.copy size={14} />{copied ? 'Tersalin' : 'Salin'}</button>
          </div>
          {s ? (
            <dl className="sent-summary">
              <div><dt>Mobil</dt><dd>{s.car_name}</dd></div>
              <div><dt>Paket</dt><dd>{s.package === '24h' ? '24 Jam Bebas' : `Harian · ${s.days} hari`}</dd></div>
              <div><dt>Tanggal</dt><dd>{s.package === '24h' ? `${fmtRentang(s.start, s.end)} · ambil ${String(s.pickup_time).replace(':', '.')}` : fmtRentang(s.start, s.end)}</dd></div>
              <div><dt>Nama</dt><dd>{s.customer_name}</dd></div>
              <div><dt>Lokasi ambil</dt><dd>{s.pickup_location}</dd></div>
              <div><dt>Total</dt><dd>{s.negotiable ? s.total_label : rupiah(s.total)}</dd></div>
            </dl>
          ) : (
            <Alert tone="info" icon={I.info}>Buka WhatsApp untuk mengirim detail booking ini ke admin. Simpan kode <b>{code}</b> untuk referensi.</Alert>
          )}
          {data?.whatsapp_url ? (
            <a className="btn btn-wa btn-block" href={data.whatsapp_url} target="_blank" rel="noopener noreferrer"><I.whatsapp size={18} />Buka WhatsApp & Kirim Pesan</a>
          ) : (
            <a className="btn btn-wa btn-block" href={waHref(settings?.whatsapp, `Halo Arjuna Rent Car, saya sudah mengirim booking dengan kode ${code} dari website. Mohon dibantu, terima kasih.`)} target="_blank" rel="noopener noreferrer"><I.whatsapp size={18} />Hubungi WhatsApp</a>
          )}
          <div className="sent-actions">
            <Link to="/" className="btn btn-ghost">Kembali ke beranda</Link>
            <Link to={`/#armada`} className="btn btn-ghost">Lihat mobil lain</Link>
          </div>
        </div>
        <div className="sent-steps">
          <h2>Apa selanjutnya?</h2>
          <ol>
            <li><b>Pesan terkirim</b><span>Pesan berisi kode booking, mobil, tanggal, dan total sudah siap di WhatsApp.</span></li>
            <li><b>Transfer DP</b><span>Admin memeriksa DP melalui WhatsApp, lalu menekan Konfirmasi.</span></li>
            <li><b>Unit terkunci</b><span>Unit fisik langsung terisi di kalender dan tidak bisa dipesan orang lain.</span></li>
          </ol>
        </div>
      </div>
    </section>
  );
}
function readStored(code) {
  try { return JSON.parse(sessionStorage.getItem(`arc-${code}`) || 'null'); } catch { return null; }
}

export function NotFound() {
  return (
    <section className="theme-dark section">
      <div className="container sent-inner"><div className="sent-card"><Loader size={30} /><h1>Halaman tidak ditemukan</h1><p className="muted">Tautan yang kamu buka tidak tersedia.</p><Link to="/" className="btn btn-primary">Kembali ke beranda</Link></div></div>
    </section>
  );
}
export { parsePhone };
