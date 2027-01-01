// Uji otomatis API Arjuna Rent Car (stok per unit, konfirmasi, bentrok, keamanan admin).
// Pemakaian: BASE=http://127.0.0.1:3001 node scripts/api-test.mjs
const BASE = process.env.BASE || 'http://127.0.0.1:3001/api';
const ADMIN = { username: 'admin', password: 'arjuna2027' };
let cookie = '';
const results = [];
let T;

const pass = (name, detail = '') => { results.push({ ok: true, name, detail }); console.log(`  PASS  ${name}${detail ? '  → ' + detail : ''}`); };
const fail = (name, detail = '') => { results.push({ ok: false, name, detail }); console.log(`  FAIL  ${name}${detail ? '  → ' + detail : ''}`); };
const check = (cond, name, detail = '') => (cond ? pass(name, detail) : fail(name, detail));

async function req(method, path, body, { useCookie = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (useCookie && cookie) headers.Cookie = cookie;
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
  const setCookie = res.headers.getSetCookie?.() || [];
  if (setCookie.length) cookie = setCookie.map((c) => c.split(';')[0]).join('; ');
  let json = null;
  try { json = await res.json(); } catch { /* bukan JSON */ }
  return { status: res.status, json };
}
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const bySlug = (list, slug) => list.find((c) => c.slug === slug);

async function login() {
  const r = await req('POST', '/admin/login', ADMIN, { useCookie: false });
  if (r.status !== 200) throw new Error('login gagal: ' + JSON.stringify(r.json));
  return r.json.admin;
}

const section = (t) => console.log(`\n== ${t}`);

console.log('Uji API Arjuna Rent Car →', BASE);
const health = await req('GET', '/health');
check(health.status === 200 && health.json.ok && health.json.database.includes('SQLite'), 'Server & database SQLite merespons', `${health.json.database}, ${health.json.tables.bookings} booking tersimpan`);
T = health.json.today;
const admin = await login();
check(admin?.username === 'admin', 'Login admin demo berhasil', `admin: ${admin?.username}`);

// mulai dari data demo bersih
const reset = await req('POST', '/admin/reset-demo', { password: ADMIN.password });
check(reset.status === 200, 'Reset Data Demo (admin)', reset.json?.message);

section('Skenario stok (tanggal relatif terhadap hari ini)');
let cars = (await req('GET', `/cars?start=${addDays(T, 5)}&end=${addDays(T, 7)}`)).json;
let av = bySlug(cars.cars, 'avanza-matic'), br = bySlug(cars.cars, 'brio-matic');
check(av.status === 'sold' && av.free_units === 0 && av.total_units === 3, 'H+5..H+7 semua Avanza/Xenia terisi (SOLD)', `${av.free_units}/${av.total_units} bebas`);
check(br.status === 'low' && br.free_units === 1 && br.total_units === 5, 'H+5..H+7 4 dari 5 Brio terisi (Sisa 1 unit)', `${br.free_units}/${br.total_units} bebas`);
check(bySlug(cars.cars, 'innova-matic').status === 'ready', 'Model lain H+5..H+7 masih Ready to Book', 'innova 2/2');

cars = (await req('GET', `/cars?start=${addDays(T, 12)}&end=${addDays(T, 12)}`)).json;
const inn = bySlug(cars.cars, 'innova-matic');
check(inn.status === 'sold' && inn.free_units === 0, 'H+12 semua Innova terisi', `${inn.free_units}/${inn.total_units}`);

const ym = addDays(T, 12).slice(0, 7);
let cal = (await req('GET', `/cars/innova-matic/calendar?month=${ym}`)).json;
check(cal.days[addDays(T, 12)].blocked === true && cal.days[addDays(T, 10)].blocked === false && cal.days[addDays(T, 13)]?.blocked === false,
  'Kalender Innova: H+12 terblokir, H+10/H+11/H+13 bebas', `H+12 free=${cal.days[addDays(T, 12)].free}`);

let avl = (await req('GET', `/availability?car_id=${inn.id}&start=${addDays(T, 10)}&end=${addDays(T, 13)}`)).json;
check(avl.available === false && avl.fragmented === false, 'Rentang H+10..H+13 Innova tidak tersedia (melewati tanggal penuh)', avl.message);
let post = await req('POST', '/bookings', { slug: 'innova-matic', package: 'daily', start: addDays(T, 10), end: addDays(T, 13), customer_name: 'Uji Coba', customer_phone: '081234567890', pickup_location: 'Kantor' });
check(post.status === 409 && post.json.code === 'SOLD', 'Booking H+10..H+13 Innova DITOLAK server (409)', post.json.error);

section('Kasus terpecah: tiap tanggal ada sisa, tapi tidak ada satu unit kosong sepanjang rentang');
const agya = bySlug(cars.cars, 'agya-matic');
const calA = (await req('GET', `/cars/agya-matic/calendar?month=${addDays(T, 20).slice(0, 7)}`)).json;
check(calA.days[addDays(T, 20)].blocked === false && calA.days[addDays(T, 21)]?.blocked === false && calA.days[addDays(T, 21)]?.free === 1, 'Kalender Agya H+20 & H+21 masing-masing masih ada 1 unit bebas', `H+20 free=${calA.days[addDays(T, 20)].free}, H+21 free=${calA.days[addDays(T, 21)]?.free}`);
avl = (await req('GET', `/availability?car_id=${agya.id}&start=${addDays(T, 20)}&end=${addDays(T, 21)}`)).json;
check(avl.fragmented === true && avl.available === false && avl.suggestion?.other_cars?.length > 0, 'Rentang Agya H+20..H+21 terdeteksi terpecah + saran mobil lain', `${avl.suggestion?.other_cars?.length} mobil lain disarankan`);
post = await req('POST', '/bookings', { slug: 'agya-matic', package: 'daily', start: addDays(T, 20), end: addDays(T, 21), customer_name: 'Uji Coba', customer_phone: '081234567890', pickup_location: 'Kantor' });
check(post.status === 409 && post.json.code === 'FRAGMENTED', 'Booking Agya H+20..H+21 DITOLAK server (409 terpecah)', post.json.error);

section('Alur booking: pending → konfirmasi DP → stok berubah');
const start5 = addDays(T, 5), end7 = addDays(T, 7);
const p1 = await req('POST', '/bookings', { slug: 'brio-matic', package: 'daily', start: start5, end: end7, customer_name: 'Pelanggan A', customer_phone: '081238667001', pickup_location: 'Graha Kirana', return_location: 'Bandara YIA' });
const p2 = await req('POST', '/bookings', { slug: 'brio-matic', package: 'daily', start: start5, end: end7, customer_name: 'Pelanggan B', customer_phone: '081238667002', pickup_location: 'Graha Kirana' });
check(p1.status === 201 && p1.json.code?.startsWith('ARC-') && p1.json.status === 'pending', 'Booking 1 tersimpan sebagai Menunggu Konfirmasi', p1.json.code);
check(p1.json.whatsapp_url?.includes('wa.me/6281238667624') && decodeURIComponent(p1.json.whatsapp_url).includes(p1.json.code) && decodeURIComponent(p1.json.whatsapp_url).includes('Honda Brio'), 'Tautan WhatsApp berisi kode, mobil, tanggal, total, nama', decodeURIComponent(p1.json.whatsapp_url).split('\n').slice(3, 9).join(' | '));
cars = (await req('GET', `/cars?start=${start5}&end=${end7}`)).json;
check(bySlug(cars.cars, 'brio-matic').free_units === 1, 'Booking pending TIDAK mengurangi stok (Brio tetap 1 bebas)', `${bySlug(cars.cars, 'brio-matic').free_units}/5`);
check(p2.status === 201, 'Booking kedua untuk unit terakhir juga tersimpan sebagai pending (belum mengunci)', p2.json.code);

const c1 = await req('POST', `/admin/bookings/${p1.json.id}/confirm`, {});
const b1 = c1.json.booking;
check(c1.status === 200 && b1.status === 'confirmed' && b1.unit_id, 'Admin konfirmasi DP booking 1 → unit terkunci', `unit ${b1.unit_code}`);
cars = (await req('GET', `/cars?start=${start5}&end=${end7}`)).json;
check(bySlug(cars.cars, 'brio-matic').status === 'sold' && bySlug(cars.cars, 'brio-matic').free_units === 0, 'Stok berubah di halaman pelanggan (permintaan baru = perangkat lain): Brio SOLD', `${bySlug(cars.cars, 'brio-matic').free_units}/5`);
cal = (await req('GET', `/cars/brio-matic/calendar?month=${start5.slice(0, 7)}`)).json;
check(cal.days[start5].blocked && cal.days[end7].blocked, 'Kalender Brio: H+5..H+7 kini terblokir penuh');
const c2 = await req('POST', `/admin/bookings/${p2.json.id}/confirm`, {});
check(c2.status === 409 && c2.json.code === 'SOLD', 'Konfirmasi booking kedua DITOLAK server (bentrok, tidak ada double booking)', c2.json.error);
check(Array.isArray(c2.json.blockers) && c2.json.blockers.some((b) => b.booking_code === b1.code), 'Pesan bentrok menyebut booking yang menghalangi', c2.json.blockers.map((b) => b.booking_code + ' (' + b.unit_code + ')').join(', '));

const rej = await req('POST', `/admin/bookings/${p2.json.id}/reject`, { note: 'Unit habis, uji' });
check(rej.status === 200 && rej.json.booking.status === 'rejected', 'Admin menolak booking kedua');
const cancel = await req('POST', `/admin/bookings/${p1.json.id}/cancel`, { note: 'Uji pembatalan' });
check(cancel.status === 200 && cancel.json.booking.status === 'cancelled', 'Admin membatalkan booking 1');
cars = (await req('GET', `/cars?start=${start5}&end=${end7}`)).json;
check(bySlug(cars.cars, 'brio-matic').free_units === 1, 'Unit otomatis tersedia lagi setelah dibatalkan (Brio kembali 1 bebas)', `${bySlug(cars.cars, 'brio-matic').free_units}/5`);
const again = await req('POST', `/admin/bookings/${p1.json.id}/confirm`, {});
check(again.status === 409, 'Booking yang sudah dibatalkan tidak bisa dikonfirmasi ulang', again.json.error);

section('Paket 24 jam memblokir tanggal ambil & tanggal kembali');
const r24 = await req('POST', '/bookings', { slug: 'raize-matic', package: '24h', start: addDays(T, 22), pickup_time: '09:00', customer_name: 'Uji 24 Jam', customer_phone: '081238667003', pickup_location: 'Graha Kirana' });
check(r24.status === 201 && r24.json.summary.end === addDays(T, 23) && r24.json.summary.days === 2, 'Booking 24 jam H+22 → tanggal kembali H+23', `${r24.json.summary.start} → ${r24.json.summary.end}`);
const c24 = await req('POST', `/admin/bookings/${r24.json.id}/confirm`, {});
check(c24.status === 200 && c24.json.booking.status === 'confirmed' && c24.json.booking.unit_code === 'RZ-02', 'Konfirmasi 24 jam mengunci unit kedua (RZ-01 sudah terisi T+22–23)', c24.json.booking?.unit_code);
cal = (await req('GET', `/cars/raize-matic/calendar?month=${addDays(T, 22).slice(0, 7)}`)).json;
check(cal.days[addDays(T, 22)].blocked && cal.days[addDays(T, 23)]?.blocked, 'Kalender Harian Raize: H+22 & H+23 terblokir');
const cal24 = (await req('GET', `/cars/raize-matic/calendar?month=${addDays(T, 21).slice(0, 7)}&package=24h`)).json;
check(cal24.days[addDays(T, 22)].blocked && cal24.days[addDays(T, 23)]?.blocked === true, 'Kalender 24 jam: H+21, H+22, H+23 tak bisa jadi tanggal ambil', `H+21 blocked=${cal24.days[addDays(T, 21)].blocked}`);
const daily23 = await req('POST', '/bookings', { slug: 'raize-matic', package: 'daily', start: addDays(T, 23), end: addDays(T, 23), customer_name: 'Uji', customer_phone: '081238667004', pickup_location: 'x' });
check(daily23.status === 409, 'Sewa harian H+23 Raize DITOLAK (kedua unit dipakai paket 24 jam)', daily23.json.error);
const daily24 = await req('POST', '/bookings', { slug: 'raize-matic', package: 'daily', start: addDays(T, 24), end: addDays(T, 24), customer_name: 'Uji', customer_phone: '081238667004', pickup_location: 'x' });
check(daily24.status === 201, 'Sewa harian H+24 Raize DITERIMA (unit bebas lagi setelah 24 jam lewat)', daily24.json.code);
await req('POST', `/admin/bookings/${r24.json.id}/cancel`, { note: 'uji' });
await req('POST', `/admin/bookings/${daily24.json.id}/cancel`, { note: 'uji' });

section('Selesai & input manual');
const m = await req('POST', '/admin/bookings', { slug: 'xl7-matic', package: 'daily', start: addDays(T, 30), end: addDays(T, 31), customer_name: 'Walk-in Uji', customer_phone: '081238667005', pickup_location: 'Kantor', confirm_now: true, source: 'manual' });
check(m.status === 201 && m.json.booking.status === 'confirmed' && m.json.booking.unit_id, 'Input booking manual + langsung konfirmasi (unit terkunci)', m.json.booking?.unit_code);
const m2 = await req('POST', '/admin/bookings', { slug: 'xl7-matic', package: 'daily', start: addDays(T, 30), end: addDays(T, 31), customer_name: 'Walk-in Uji 2', customer_phone: '081238667006', confirm_now: false });
const mc2 = await req('POST', `/admin/bookings/${m2.json.booking.id}/confirm`, {});
check(mc2.status === 200, 'Unit XL7 kedua dikonfirmasi untuk tanggal yang sama (2 unit)', mc2.json.booking?.unit_code);
const m3 = await req('POST', '/admin/bookings', { slug: 'xl7-matic', package: 'daily', start: addDays(T, 30), end: addDays(T, 31), customer_name: 'Walk-in Uji 3', customer_phone: '081238667007', confirm_now: true });
check(m3.status === 409, 'Input manual ketiga untuk XL7 yang sama DITOLAK (bentrok)', m3.json.error);
const done = await req('POST', `/admin/bookings/${m.json.booking.id}/done`, {});
check(done.status === 200 && done.json.booking.status === 'done', 'Admin menandai booking Selesai');
avl = (await req('GET', `/availability?car_id=${bySlug(cars.cars, 'xl7-matic').id}&start=${addDays(T, 30)}&end=${addDays(T, 31)}`)).json;
check(avl.free_units === 1, 'Unit bebas lagi setelah booking Selesai (hanya 1 lagi yang terkunci)', `${avl.free_units}/2 bebas`);
await req('POST', `/admin/bookings/${mc2.json.booking.id}/cancel`, { note: 'uji' });

section('Harga: per hari, harga liburan mengalahkan harga biasa');
const sample = await req('GET', `/quote?car_id=${av.id}&package=daily&start=${addDays(T, 5)}&end=${addDays(T, 7)}`);
const q = sample.json;
const expected = q.days.reduce((s, d) => { const dow = new Date(d.date + 'T00:00:00Z').getUTCDay(); return s + ([5, 6, 0].includes(dow) ? av.price_weekend : av.price_weekday); }, 0);
check(q.days.length === 3 && q.total === expected && q.days.every((d) => ['weekday', 'weekend', 'holiday'].includes(d.type)), 'Rincian 3 hari dihitung per jenis hari (weekday/weekend)', `${q.days.map((d) => d.type).join(' + ')} = Rp ${q.total}`);
const hol = await req('GET', `/quote?car_id=${av.id}&package=daily&start=2027-03-06&end=2027-03-08`);
check(hol.json.negotiable === true && hol.json.negotiable_days === 3 && hol.json.total === null, 'Musim Lebaran tanpa harga → "Harga menyesuaikan"', `label: ${hol.json.label}`);
const sp = await req('PUT', '/admin/seasons/1/prices', { prices: { [av.id]: 500000 } });
const hol2 = (await req('GET', `/quote?car_id=${av.id}&package=daily&start=2027-03-06&end=2027-03-08`)).json;
check(sp.status === 200 && hol2.total === 1500000 && hol2.days[0].price === 500000 && hol2.days[0].type === 'holiday', 'Harga musim dari admin mengalahkan harga weekend (Sabtu 6 Mar 2027 → Rp 500.000)', `total Rp ${hol2.total}`);
const hol24 = (await req('GET', `/quote?car_id=${av.id}&package=24h&start=2027-03-06&pickup_time=10:00`)).json;
check(hol24.total === 500000 && hol24.days[0].type === 'holiday', 'Paket 24 jam pada musim liburan ikut harga musim');
const norm24 = (await req('GET', `/quote?car_id=${av.id}&package=24h&start=${addDays(T, 3)}&pickup_time=22:00`)).json;
check(norm24.total === av.price_24h && norm24.days[0].negotiable === false, 'Paket 24 jam biasa memakai harga 24 jam', `Rp ${norm24.total}, ambil ${norm24.pickup_time}`);
await req('PUT', '/admin/seasons/1/prices', { prices: { [av.id]: null } });
const mixed = (await req('GET', `/quote?car_id=${av.id}&package=daily&start=2027-03-04&end=2027-03-06`)).json;
check(mixed.negotiable === true && mixed.negotiable_days === 2 && mixed.known_total === av.price_weekday && mixed.label.includes('+'), 'Sewa yang melewati batas musim: hari biasa tetap dihitung + "menyesuaikan"', mixed.label);

section('Keamanan API admin & validasi');
const noCookieCars = await req('GET', '/cars');
check(!JSON.stringify(noCookieCars.json).includes('customer_phone') && !JSON.stringify(noCookieCars.json).includes('Contoh Pelanggan'), 'API publik /cars tidak membocorkan data pelanggan');
const pubBooking = await req('GET', `/admin/bookings`, undefined, { useCookie: false });
check(pubBooking.status === 401, '/admin/bookings tanpa login → 401');
const pubCal = await req('GET', `/admin/stock-calendar`, undefined, { useCookie: false });
check(pubCal.status === 401, '/admin/stock-calendar tanpa login → 401');
const pubReset = await req('POST', `/admin/reset-demo`, { password: ADMIN.password }, { useCookie: false });
check(pubReset.status === 401, '/admin/reset-demo tanpa login → 401');
const badLogin = await req('POST', '/admin/login', { username: 'admin', password: 'salah' }, { useCookie: false });
check(badLogin.status === 401, 'Login dengan password salah → 401');
await req('POST', '/admin/login', ADMIN); // pastikan sesi tetap
const badPhone = await req('POST', '/bookings', { slug: 'calya-manual', package: 'daily', start: addDays(T, 3), customer_name: 'X', customer_phone: 'abc', pickup_location: 'x' });
check(badPhone.status === 400, 'Nomor WA tidak valid → 400');
const pastDate = await req('POST', '/bookings', { slug: 'calya-manual', package: 'daily', start: addDays(T, -1), customer_name: 'X', customer_phone: '081238667008', pickup_location: 'x' });
check(pastDate.status === 400, 'Tanggal lampau → 400');
const badTime = await req('POST', '/bookings', { slug: 'calya-manual', package: '24h', start: addDays(T, 3), pickup_time: '25:00', customer_name: 'X', customer_phone: '081238667008', pickup_location: 'x' });
check(badTime.status === 400, 'Jam ambil 24 jam tidak valid → 400');
const fake = await req('GET', `/bookings/ARC-000000`, undefined, { useCookie: false });
check(fake.status === 404 || fake.status === 401, 'Tidak ada endpoint publik untuk melihat data booking berdasarkan kode');

section('Kelola unit, nomor WA, jumlah unit');
const wa = await req('PUT', '/admin/settings', { whatsapp: '6281238667699' });
const pubS = (await req('GET', '/settings', undefined, { useCookie: false })).json;
check(wa.status === 200 && pubS.whatsapp === '6281238667699', 'Nomor WA diubah dari admin → tampil di API publik');
await req('PUT', '/admin/settings', { whatsapp: '6281238667624' });
const admCars = (await req('GET', '/admin/cars')).json;
const brioAdmin = bySlug(admCars.cars, 'brio-matic');
const up = await req('POST', `/admin/cars/${brioAdmin.id}/units`, { count: 6 });
const down = await req('POST', `/admin/cars/${brioAdmin.id}/units`, { count: 5 });
const afterUnits = (await req('GET', '/admin/cars')).json;
check(up.json.units?.length === 6 && down.json.units?.length === 5 && bySlug(afterUnits.cars, 'brio-matic').units.length === 6, 'Jumlah unit Brio 5 → 6 → 5 (unit ek menjadi nonaktif, tidak dihapus)', `${bySlug(afterUnits.cars, 'brio-matic').units.map((u) => u.code + (u.is_active ? '' : '(nonaktif)')).join(', ')}`);
const pricePut = await req('PUT', `/admin/cars/${brioAdmin.id}`, { ...brioAdmin, price_weekday: 310000 });
const pubCars = (await req('GET', '/cars', undefined, { useCookie: false })).json;
check(pricePut.status === 200 && bySlug(pubCars.cars, 'brio-matic').price_weekday === 310000, 'Harga weekday diubah dari admin → tampil di pelanggan', `Rp ${bySlug(pubCars.cars, 'brio-matic').price_weekday}`);
const stock = (await req('GET', `/admin/stock-calendar?start=${addDays(T, 5)}&days=3`)).json;
const avRows = stock.units.filter((u) => u.car_name.includes('Avanza'));
const busy = avRows.filter((u) => stock.cells[u.id]?.[start5]?.status === 'confirmed');
check(stock.units.length === 20 && avRows.length === 3 && busy.length === 3 && stock.summary[start5][avRows[0].car_id] === 0, 'Kalender stok admin: 20 baris unit, 3 unit Avanza terisi H+5 (bebas=0)', `${stock.units.length} unit, ${busy.length}/3 Avanza terisi`);
const pw = await req('POST', '/admin/change-password', { current: 'salah', next: 'Whatever123' });
check(pw.status === 400, 'Ganti password dengan password lama salah → ditolak');

section('Kembalikan data demo');
const reset2 = await req('POST', '/admin/reset-demo', { password: ADMIN.password });
check(reset2.status === 200, 'Reset Data Demo sukses', reset2.json?.message);
cars = (await req('GET', `/cars?start=${start5}&end=${end7}`)).json;
check(bySlug(cars.cars, 'avanza-matic').status === 'sold' && bySlug(cars.cars, 'brio-matic').free_units === 1 && bySlug(cars.cars, 'brio-matic').price_weekday === 300000, 'Setelah reset: skenario demo kembali seperti awal (Avanza SOLD, Brio Sisa 1, harga 300rb)');
const out = await req('POST', '/admin/logout');
const afterLogout = await req('GET', '/admin/bookings');
check(out.status === 200 && afterLogout.status === 401, 'Logout mengakhiri sesi admin');
const wrongPw = await req('POST', '/admin/reset-demo', { password: 'admin' }, { useCookie: false });
check(wrongPw.status === 401, 'Reset demo tanpa login ditolak');

const failed = results.filter((r) => !r.ok);
console.log(`\n${failed.length ? 'GAGAL' : 'LULUS'} — ${results.length - failed.length}/${results.length} uji berhasil${failed.length ? ': ' + failed.map((f) => f.name).join('; ') : ''}`);
process.exit(failed.length ? 1 : 0);
