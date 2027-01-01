// Perhitungan harga: per hari, harga musim liburan mengalahkan harga biasa.
import { db } from './db.js';
import { eachDay, isWeekend, jamIndo } from './dates.js';

export function activeSeasons() {
  return db.prepare('SELECT * FROM seasons WHERE is_active = 1 ORDER BY start_date').all();
}
export function seasonFor(seasons, date) {
  return seasons.find((s) => s.start_date <= date && date <= s.end_date) || null;
}
/** Harga mobil pada musim tertentu; null = "Harga menyesuaikan". */
export function seasonPriceFor(seasonId, carId) {
  const r = db.prepare('SELECT price FROM season_prices WHERE season_id = ? AND car_id = ?').get(seasonId, carId);
  return r && r.price !== null && r.price !== undefined ? r.price : null;
}

/**
 * Rincian harga sewa.
 * daily : satu baris per tanggal (weekday / weekend / holiday).
 * 24h   : satu baris; memblokir tanggal ambil dan tanggal berikutnya.
 * total = null bila ada hari "Harga menyesuaikan".
 */
export function buildQuote(car, pkg, start, end, pickupTime) {
  const seasons = activeSeasons();
  const days = [];
  if (pkg === '24h') {
    const season = seasonFor(seasons, start);
    let price = car.price_24h;
    let negotiable = false;
    let label = `24 jam bebas (ambil ${jamIndo(pickupTime)}, kembali ${jamIndo(pickupTime)} hari berikutnya)`;
    if (season) {
      const p = seasonPriceFor(season.id, car.id);
      if (p !== null) price = p; else { price = null; negotiable = true; }
      label = `24 jam bebas · musim ${season.name}`;
    }
    days.push({ date: start, end_date: end, type: season ? 'holiday' : '24h', label, price, negotiable, season: season ? season.name : null });
  } else {
    for (const d of eachDay(start, end)) {
      const season = seasonFor(seasons, d);
      if (season) {
        const p = seasonPriceFor(season.id, car.id);
        days.push({ date: d, type: 'holiday', label: `Musim ${season.name}`, price: p, negotiable: p === null, season: season.name });
      } else if (isWeekend(d)) {
        days.push({ date: d, type: 'weekend', label: 'Weekend · 00.00–22.00', price: car.price_weekend, negotiable: false, season: null });
      } else {
        days.push({ date: d, type: 'weekday', label: 'Weekday · 00.00–23.00', price: car.price_weekday, negotiable: false, season: null });
      }
    }
  }
  const negotiableDays = days.filter((d) => d.negotiable).length;
  const knownTotal = days.reduce((s, d) => s + (d.price || 0), 0);
  return {
    days,
    total: negotiableDays ? null : knownTotal,
    negotiable: negotiableDays > 0,
    negotiable_days: negotiableDays,
    known_total: knownTotal,
    has_holiday: days.some((d) => d.type === 'holiday'),
  };
}
