// Util tanggal. Semua tanggal disimpan sebagai teks YYYY-MM-DD (zona Asia/Jakarta).
const TZ = 'Asia/Jakarta';

export function todayStr() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function nowIso() {
  return new Date().toISOString();
}
export function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = Date.parse(s + 'T00:00:00Z');
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}
export function addDays(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export function diffDays(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}
/** 0 = Minggu … 6 = Sabtu */
export function dayOfWeek(s) {
  return new Date(s + 'T00:00:00Z').getUTCDay();
}
export function eachDay(start, end) {
  const out = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}
export function isWeekend(s) {
  const dw = dayOfWeek(s);
  return dw === 5 || dw === 6 || dw === 0;
}
export function yearMonth(s) {
  return s.slice(0, 7);
}
export function monthRange(ym) {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return { first: `${ym}-01`, last };
}
export function addMonths(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}
export function isValidTime(t) {
  return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tzDate = (s) => new Date(s + 'T12:00:00Z');

export function namaHari(s) { return HARI[dayOfWeek(s)]; }
export function namaBulan(s, pendek = false) { return (pendek ? BULAN_PENDEK : BULAN)[Number(s.slice(5, 7)) - 1]; }
export function formatTanggal(s, { hari = true, tahun = true } = {}) {
  return `${hari ? namaHari(s) + ', ' : ''}${Number(s.slice(8, 10))} ${namaBulan(s, true)}${tahun ? ' ' + s.slice(0, 4) : ''}`;
}
export function formatTanggalPendek(s) {
  return `${Number(s.slice(8, 10))} ${namaBulan(s, true)}`;
}
export function jamIndo(t) {
  return (t || '00:00').replace(':', '.');
}
