// Tugas berkala: booking lampau otomatis "Selesai", booking menunggu yang kedaluwarsa otomatis "Dibatalkan".
// Karena stok dihitung dari booking berstatus confirmed, unit otomatis tersedia lagi setelah masa sewa lewat.
import { db } from './db.js';
import { todayStr, nowIso } from './dates.js';

export function runMaintenance() {
  const today = todayStr();
  const now = nowIso();
  const done = db.prepare(`
    UPDATE bookings SET status = 'done', updated_at = ?,
      admin_note = TRIM(COALESCE(admin_note, '') || CASE WHEN COALESCE(admin_note,'') = '' THEN '' ELSE ' ' END || 'Selesai otomatis: masa sewa telah lewat.')
    WHERE status = 'confirmed' AND end_date < ?`).run(now, today);
  const expired = db.prepare(`
    UPDATE bookings SET status = 'cancelled', updated_at = ?,
      admin_note = TRIM(COALESCE(admin_note, '') || CASE WHEN COALESCE(admin_note,'') = '' THEN '' ELSE ' ' END || 'Dibatalkan otomatis: masa sewa lewat tanpa konfirmasi DP.')
    WHERE status = 'pending' AND end_date < ?`).run(now, today);
  if (done.changes || expired.changes) console.log(`[maintenance] selesai otomatis: ${Number(done.changes)}, dibatalkan otomatis: ${Number(expired.changes)}`);
  return { done: Number(done.changes), expired: Number(expired.changes) };
}
