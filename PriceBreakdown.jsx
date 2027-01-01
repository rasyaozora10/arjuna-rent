import { rupiah, fmtTanggal, fmtRentang, cls } from '../format.js';
import { Alert } from './Bits.jsx';
import { I } from './Icons.jsx';
import { Motif } from './Motif.jsx';

/** Rincian harga otomatis (per hari / 24 jam), total, dan catatan "Harga menyesuaikan". */
export function PriceBreakdown({ quote, pkg, compact = false }) {
  if (!quote) return null;
  const rows = pkg === '24h'
    ? [{ ...quote.days[0], label: `${fmtRentang(quote.start || quote.days[0].date, quote.end || quote.days[0].end_date || quote.days[0].date)}` }]
    : quote.days.map((d) => ({ ...d, label: fmtTanggal(d.date) }));
  return (
    <div className={cls('breakdown', compact && 'compact')}>
      <div className="breakdown-title"><Motif size={10} />Rincian harga</div>
      <ul className="breakdown-list">
        {rows.map((d, i) => (
          <li key={i}>
            <span className="bd-day">{d.label}<small>{d.type === 'holiday' ? `Musim liburan · ${d.season || ''}` : d.type === 'weekend' ? 'Weekend · sampai 22.00' : d.type === 'weekday' ? 'Weekday · sampai 23.00' : '24 jam'}</small></span>
            <b className="bd-price">{d.negotiable ? 'Menyesuaikan' : rupiah(d.price)}</b>
          </li>
        ))}
      </ul>
      <div className="breakdown-total">
        <span>Total sewa{quote.negotiable ? <small>Sebagian menyesuaikan</small> : null}</span>
        <b>{quote.negotiable ? (quote.known_total ? `${rupiah(quote.known_total)} +` : '') : null} {quote.negotiable ? <em>Harga menyesuaikan</em> : null}{!quote.negotiable ? rupiah(quote.total) : null}</b>
      </div>
      {quote.has_holiday ? <Alert tone="warning" icon={I.info}>Sebagian tanggal masuk musim liburan. Harga akhir untuk tanggal tersebut dikonfirmasi admin lewat WhatsApp.</Alert> : null}
      {pkg === 'daily' ? <p className="bd-note">Pemakaian harian: weekday 00.00–23.00, weekend 00.00–22.00. Setiap hari dihitung sesuai jenis harinya.</p> : null}
      {pkg === '24h' ? <p className="bd-note">24 jam bebas: mobil dipakai penuh 24 jam dari jam ambil, tanggal ambil dan tanggal kembali ikut tercadangkan.</p> : null}
    </div>
  );
}
