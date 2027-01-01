// Format angka & tanggal (Bahasa Indonesia). Tanggal: teks YYYY-MM-DD.
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export const parse = (s) => new Date(s + 'T00:00:00');
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return toKey(d); };
export const toKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayLocal = () => toKey(new Date());
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
export const dayOfWeek = (s) => parse(s).getDay();
export const monthKey = (s) => s.slice(0, 7);
export const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const daysInMonth = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
export const eachDay = (a, b) => { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };

export const rupiah = (n) => (n === null || n === undefined ? 'Harga menyesuaikan' : 'Rp ' + Number(n).toLocaleString('id-ID'));
export const rupiahPendek = (n) => (n >= 1000 && n % 1000 === 0 && n < 1000000 ? `${n / 1000}rb` : rupiah(n));
export const namaHari = (s) => HARI[dayOfWeek(s)];
export const namaBulan = (s, pendek = false) => (pendek ? BULAN_PENDEK : BULAN)[Number(s.slice(5, 7)) - 1];
export const fmtTanggal = (s, { hari = false, tahun = true } = {}) => `${hari ? namaHari(s) + ', ' : ''}${Number(s.slice(8, 10))} ${namaBulan(s, true)}${tahun ? ' ' + s.slice(0, 4) : ''}`;
export const fmtRentang = (a, b, { tahun = true } = {}) => (a === b ? fmtTanggal(a, { tahun }) : `${Number(a.slice(8, 10))} ${namaBulan(a, true)} – ${fmtTanggal(b, { tahun })}`);
export const fmtBulan = (ym) => `${BULAN[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
export const jamIndo = (t) => (t || '00:00').replace(':', '.');
export const waHref = (number, text) => `https://wa.me/${String(number || '').replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const waDisplay = (number) => {
  const d = String(number || '').replace(/\D/g, '');
  if (d.startsWith('62')) return `+62 ${d.slice(2, 5)} ${d.slice(5, 9)} ${d.slice(9)}`;
  return d.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
};
export const statusLabel = { pending: 'Menunggu Konfirmasi', confirmed: 'Dikonfirmasi (DP masuk)', rejected: 'Ditolak', cancelled: 'Dibatalkan', done: 'Selesai' };
export const paketLabel = { daily: 'Harian', '24h': '24 Jam Bebas' };
export const cls = (...a) => a.filter(Boolean).join(' ');
export const scrollIntoViewById = (id) => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
export const copyText = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
