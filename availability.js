// Logika stok: per unit fisik. Hanya booking "confirmed" yang memblokir unit.
import { db } from './db.js';
import { todayStr, eachDay, monthRange, addDays } from './dates.js';

export function carById(id) {
  return db.prepare('SELECT * FROM cars WHERE id = ?').get(id);
}
export function carBySlug(slug) {
  return db.prepare('SELECT * FROM cars WHERE slug = ?').get(slug);
}
export function activeUnits(carId) {
  return db.prepare('SELECT * FROM units WHERE car_id = ? AND is_active = 1 ORDER BY code').all(carId);
}

/** Booking bersatus confirmed yang menimpa rentang [start, end] pada mobil tertentu. */
export function blockingBookings(carId, start, end) {
  return db.prepare(`
    SELECT b.* FROM bookings b JOIN units u ON u.id = b.unit_id
    WHERE u.car_id = ? AND u.is_active = 1 AND b.status = 'confirmed'
      AND b.start_date <= ? AND b.end_date >= ?
    ORDER BY b.start_date, u.code`).all(carId, end, start);
}

/** Daftar unit aktif yang bebas di SELURUH rentang. */
export function freeUnitsForRange(carId, start, end) {
  const busy = new Set(blockingBookings(carId, start, end).map((b) => b.unit_id));
  return activeUnits(carId).filter((u) => !busy.has(u.id));
}

/** Ringkasan ketersediaan satu mobil untuk rentang, plus deteksi "terpecah" (tiap tanggal ada sisa, tapi tidak ada satu unit yang kosong penuh). */
export function carAvailability(carId, start, end) {
  const units = activeUnits(carId);
  const freeUnits = freeUnitsForRange(carId, start, end);
  const total = units.length;
  const free = freeUnits.length;
  let fragmented = false;
  let suggestion = null;
  if (total > 0 && free === 0) {
    const perDay = eachDay(start, end).map((d) => freeUnitsForRange(carId, d, d).length);
    const minFree = Math.min(...perDay);
    if (minFree > 0) {
      fragmented = true;
      suggestion = buildSuggestion(carId, start, end);
    }
  }
  return {
    total_units: total,
    free_units: free,
    available: free > 0,
    fragmented,
    suggestion,
    status: total === 0 || free === 0 ? 'sold' : free < total ? 'low' : 'ready',
  };
}

/** Status beberapa mobil sekaligus untuk rentang yang sama (kartu armada). */
export function carsStatusForRange(cars, start, end) {
  const out = {};
  for (const c of cars) {
    if (!start || !end) {
      const total = activeUnits(c.id).length;
      out[c.id] = { total_units: total, free_units: total, status: 'ready', available: total > 0 };
      continue;
    }
    out[c.id] = carAvailability(c.id, start, end);
  }
  return out;
}

/** Kalender satu bulan: jumlah unit bebas per tanggal. mode '24h' → tanggal d butuh unit bebas di d dan d+1. */
export function calendarForCar(carId, ym, mode = 'daily') {
  const { first, last } = monthRange(ym);
  const units = activeUnits(carId);
  const winEnd = mode === '24h' ? addOneDay(last) : last;
  const bookings = db.prepare(`
    SELECT b.unit_id, b.start_date, b.end_date FROM bookings b JOIN units u ON u.id = b.unit_id
    WHERE u.car_id = ? AND u.is_active = 1 AND b.status = 'confirmed'
      AND b.start_date <= ? AND b.end_date >= ?`).all(carId, winEnd, first);
  const busyOn = (d) => {
    const s = new Set();
    for (const b of bookings) if (b.unit_id !== null && b.start_date <= d && b.end_date >= d) s.add(b.unit_id);
    return s;
  };
  const today = todayStr();
  const days = {};
  for (const d of eachDay(first, winEnd)) {
    const busy = busyOn(d);
    const free = units.filter((u) => !busy.has(u.id)).length;
    let pairFree = free;
    if (mode === '24h') {
      const busyNext = busyOn(addOneDay(d));
      pairFree = units.filter((u) => !busy.has(u.id) && !busyNext.has(u.id)).length;
    }
    days[d] = {
      date: d,
      free,
      total: units.length,
      pair_free: pairFree,
      blocked: mode === '24h' ? pairFree === 0 : free === 0,
      past: d < today,
    };
  }
  return { month: ym, mode, days, first, last };
}

function addOneDay(d) {
  return addDays(d, 1);
}

/** Saran saat rentang terpecah: tanggal mulai lain untuk mobil yang sama + mobil lain yang tersedia. */
function buildSuggestion(carId, start, end) {
  const len = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1);
  let altStart = null;
  for (let i = 1; i <= 45; i++) {
    const s = addDays(start, i);
    const e = addDays(s, len - 1);
    if (freeUnitsForRange(carId, s, e).length > 0) { altStart = { start: s, end: e }; break; }
  }
  const otherCars = db.prepare('SELECT * FROM cars WHERE is_active = 1 AND id != ? ORDER BY sort_order, id').all(carId)
    .filter((c) => freeUnitsForRange(c.id, start, end).length > 0)
    .map((c) => ({ id: c.id, slug: c.slug, name: c.name }));
  return { alt_start: altStart, other_cars: otherCars };
}
