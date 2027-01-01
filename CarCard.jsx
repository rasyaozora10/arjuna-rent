import { Link } from 'react-router-dom';
import { I } from './Icons.jsx';
import { rupiah, rupiahPendek, fmtRentang, diffDays, cls } from '../format.js';

function StatusBadge({ status, free }) {
  if (status === 'sold') return <span className="badge badge-sold">SOLD</span>;
  if (status === 'low') return <span className="badge badge-low">Sisa {free} unit</span>;
  return <span className="badge badge-ready">Ready to Book</span>;
}

export function CarCard({ car, range }) {
  const sold = car.status === 'sold';
  const low = car.status === 'low';
  const q = car.quote;
  const days = range ? diffDays(range.start, range.end) + 1 : 0;
  return (
    <article className={cls('car-card', sold && 'is-sold')}>
      <Link to={`/mobil/${car.slug}`} className="car-media" aria-label={`Lihat detail ${car.name}`} tabIndex={sold ? -1 : undefined}>
        <img src={car.photo} alt={car.name} loading="lazy" width="330" height="180" />
        <span className="car-badge"><StatusBadge status={car.status} free={car.free_units} /></span>
      </Link>
      <div className="car-body">
        <h3><Link to={`/mobil/${car.slug}`}>{car.name}</Link></h3>
        <div className="spec-row">
          <span><I.gearbox size={15} />{car.transmission === 'matic' ? 'Matic' : 'Manual'}</span>
          <span><I.seat size={15} />{car.seats} kursi</span>
          <span><I.fuel size={15} />{car.fuel}</span>
        </div>
        <div className="price-row">
          <div>
            <b className="price">{rupiahPendek(car.price_weekday)}</b>
            <span className="unit">/ hari weekday</span>
          </div>
          <div className="price-sub">Weekend {rupiahPendek(car.price_weekend)} · 24 jam {rupiahPendek(car.price_24h)}</div>
        </div>
        {range && q ? (
          <div className="quote-row">
            {q.negotiable ? <><b>Harga menyesuaikan</b><span>{days} hari · {fmtRentang(range.start, range.end, { tahun: false })}</span></>
              : <><b>{rupiah(q.total)}</b><span>untuk {days} {days === 1 ? 'hari' : 'hari'} · {fmtRentang(range.start, range.end, { tahun: false })}</span></>}
          </div>
        ) : null}
        <div className="car-foot">
          <span className={cls('stock-line', sold && 'sold', low && 'low')}>
            {sold ? `Habis · ${car.total_units} unit terisi penuh` : low ? `Tersisa ${car.free_units} dari ${car.total_units} unit` : `${car.total_units} unit tersedia`}
          </span>
          {sold
            ? <button type="button" className="btn btn-dark btn-sm" disabled>SOLD</button>
            : <Link to={`/mobil/${car.slug}`} className="btn btn-primary btn-sm">Lihat & Booking<I.arrowRight size={15} /></Link>}
        </div>
      </div>
    </article>
  );
}
