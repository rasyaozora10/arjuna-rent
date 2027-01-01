// Data uji coba (demo). Dijalankan saat server pertama kali dijalankan dan lewat tombol "Reset Data Demo".
import { db, transaction, setSetting } from './db.js';
import { addDays, nowIso, todayStr } from './dates.js';
import { buildQuote } from './pricing.js';
import { hashPassword } from './auth.js';

export const DEMO_ADMIN = { username: 'admin', password: 'arjuna2027', name: 'Admin Arjuna' };

const CARS = [
  { slug: 'calya-manual', name: 'Toyota Calya Manual', brand: 'Toyota', transmission: 'manual', seats: 7, prices: [250000, 300000, 350000], photo: '/img/mobil-calya.jpg', photos: ['/img/foto-calya.jpg'], prefix: 'CM', count: 2,
    description: 'MPV ringan yang paling ramah di kantong. Cocok untuk harian kampus, pulang kampung, atau antar keluarga dalam kota.',
    highlights: ['Hemat bahan bakar', '7 kursi', 'Pilihan termurah di armada'] },
  { slug: 'calya-matic', name: 'Toyota Calya Matic', brand: 'Toyota', transmission: 'matic', seats: 7, prices: [300000, 350000, 400000], photo: '/img/mobil-calya.jpg', photos: ['/img/foto-calya.jpg'], prefix: 'CC', count: 2,
    description: 'Calya dengan transmisi matic, nyaman untuk macet kota dan perjalanan jauh bersama keluarga.',
    highlights: ['Matic, mudah dikemudikan', '7 kursi', 'Kabin lega'] },
  { slug: 'brio-matic', name: 'Honda Brio Matic', brand: 'Honda', transmission: 'matic', seats: 5, prices: [300000, 350000, 400000], photo: '/img/mobil-brio.jpg', photos: ['/img/foto-brio.jpg'], prefix: 'BR', count: 5,
    description: 'Hatchback lincah untuk kota. Irit, mudah diparkir, dan paling banyak diminati untuk berdua atau bertiga.',
    highlights: ['Matic', '5 kursi', 'Paling banyak unitnya'] },
  { slug: 'agya-matic', name: 'Toyota Agya Matic', brand: 'Toyota', transmission: 'matic', seats: 5, prices: [300000, 350000, 400000], photo: '/img/mobil-agya.jpg', photos: ['/img/foto-hatchback-hitam.jpg'], prefix: 'AG', count: 2,
    description: 'City car kecil dengan konsumsi bahan bakar hemat, pas untuk perjalanan harian di Semarang.',
    highlights: ['Matic', '5 kursi', 'Konsumsi BBM hemat'] },
  { slug: 'avanza-matic', name: 'Toyota Avanza / Daihatsu Xenia Matic', brand: 'Toyota · Daihatsu', transmission: 'matic', seats: 7, prices: [350000, 400000, 450000], photo: '/img/mobil-avanza.jpg', photos: ['/img/mobil-xenia.jpg'], prefix: 'AV', count: 3,
    description: 'MPV keluarga paling serbaguna. Kursi baris ketiga dapat dilipat untuk koper, kabin sejuk untuk perjalanan jauh.',
    highlights: ['Matic', '7 kursi', 'Unit Avanza dan Xenia'] },
  { slug: 'xl7-matic', name: 'Suzuki XL7 Matic', brand: 'Suzuki', transmission: 'matic', seats: 7, prices: [375000, 425000, 475000], photo: '/img/mobil-xl7.jpg', photos: ['/img/foto-xl7.jpg'], prefix: 'XL', count: 2,
    description: 'SUV crossover bergaya dengan ground clearance tinggi, nyaman untuk jalan perkampungan dan jalur luar kota.',
    highlights: ['Matic', '7 kursi', 'Tampilan SUV'] },
  { slug: 'raize-matic', name: 'Toyota Raize Matic', brand: 'Toyota', transmission: 'matic', seats: 5, prices: [400000, 450000, 500000], photo: '/img/mobil-raize.jpg', photos: ['/img/foto-raize.jpg'], prefix: 'RZ', count: 2,
    description: 'SUV compact modern, favorit untuk perjalanan santai. Kabin tenang dan tampilan segar.',
    highlights: ['Matic', '5 kursi', 'SUV compact'] },
  { slug: 'innova-matic', name: 'Toyota Innova Reborn Matic', brand: 'Toyota', transmission: 'matic', seats: 7, prices: [550000, 600000, 700000], photo: '/img/mobil-innova.jpg', photos: ['/img/foto-innova-bandara.jpg'], prefix: 'IN', count: 2,
    description: 'MPV premium untuk perjalanan keluarga jauh, jemput bandara, atau perjalanan dinas dengan nyaman.',
    highlights: ['Matic', '7 kursi', 'Mesin bertenaga, kabin lega'] },
];

const SETTINGS = {
  whatsapp: '6281238667624',
  company: 'PT. Armada Juang Pradana',
  brand: 'Arjuna Rent Car',
  tagline: 'Rental Mobil Sahabat Mahasiswa',
  area: 'Tembalang · Undip, Semarang',
  address: 'Graha Kirana, Jl. Mulawarman Selatan Raya No. Kav 1290, Padangsari, Banyumanik, Kota Semarang 50266',
  hours: 'Buka 24 jam',
  maps_query: 'Graha Kirana Jl. Mulawarman Selatan Raya No. Kav 1290 Semarang',
};

export function seedDemo({ reset = false } = {}) {
  return transaction(() => {
    // Admin demo dibuat hanya bila belum ada admin sama sekali (tidak menimpa akun yang sudah diubah).
    const adminCount = db.prepare('SELECT COUNT(*) AS n FROM admins').get().n;
    if (adminCount === 0) {
      const { hash, salt } = hashPassword(DEMO_ADMIN.password);
      db.prepare('INSERT INTO admins (username, password_hash, password_salt, name, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(DEMO_ADMIN.username, hash, salt, DEMO_ADMIN.name, nowIso());
    }
    for (const [k, v] of Object.entries(SETTINGS)) {
      if (reset || db.prepare('SELECT 1 FROM settings WHERE key = ?').get(k) === undefined) setSetting(k, v);
    }

    if (reset) {
      db.prepare("DELETE FROM bookings").run();
      db.prepare("DELETE FROM audit_logs").run();
      db.prepare("DELETE FROM season_prices").run();
      db.prepare("DELETE FROM seasons").run();
      db.prepare("DELETE FROM units").run();
      db.prepare("DELETE FROM cars").run();
    } else if (db.prepare('SELECT COUNT(*) AS n FROM cars').get().n > 0) {
      db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('seeded_at', ?)").run(nowIso());
      return { seeded: false, reason: 'already' };
    }

    const now = nowIso();
    const today = todayStr();
    const ids = {};
    const unitIds = {};
    CARS.forEach((c, i) => {
      const r = db.prepare(`INSERT INTO cars (slug, name, brand, transmission, seats, fuel, price_weekday, price_weekend, price_24h, photo, photos, description, highlights, is_active, sort_order, created_at)
        VALUES (?, ?, ?, ?, ?, 'Bensin', ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`)
        .run(c.slug, c.name, c.brand, c.transmission, c.seats, c.prices[0], c.prices[1], c.prices[2], c.photo, JSON.stringify(c.photos), c.description, JSON.stringify(c.highlights), i, now);
      ids[c.slug] = Number(r.lastInsertRowid);
      unitIds[c.prefix] = [];
      for (let n = 1; n <= c.count; n++) {
        // Avanza/Xenia: dua unit Avanza dan satu unit Xenia
        const code = c.slug === 'avanza-matic' ? (n <= 2 ? `AV-0${n}` : 'XN-01') : `${c.prefix}-0${n}`;
        const u = db.prepare('INSERT INTO units (car_id, code, plate, note, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)')
          .run(ids[c.slug], code, '', '', now);
        unitIds[c.prefix].push(Number(u.lastInsertRowid));
      }
    });

    // Musim liburan Lebaran (tanggal tetap sesuai data uji coba). Harga kosong = "Harga menyesuaikan".
    db.prepare('INSERT INTO seasons (name, start_date, end_date, is_active) VALUES (?, ?, ?, 1)')
      .run('Lebaran 1448 H', '2027-03-05', '2027-03-17');

    const insert = db.prepare(`INSERT INTO bookings (code, car_id, unit_id, package, start_date, end_date, days, pickup_time, breakdown_json, total, price_negotiable, final_total,
      customer_name, customer_phone, pickup_location, return_location, notes, status, source, admin_note, created_at, updated_at, confirmed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    let seq = 100;
    const add = ({ slug, unitIdx = 0, pkg = 'daily', start, end = start, time = '00:00', name, phone = '081200000000', pickup = 'Kantor Arjuna (Graha Kirana)', ret = 'Kantor Arjuna (Graha Kirana)', notes = '', status = 'confirmed', source = 'manual', adminNote = '' }) => {
      seq += 1;
      const car = db.prepare('SELECT * FROM cars WHERE slug = ?').get(slug);
      const endD = pkg === '24h' ? addDays(start, 1) : end;
      const q = buildQuote(car, pkg, start, endD, time);
      const unitId = status === 'confirmed' || status === 'done' ? unitIds[slugToPrefix(slug)]?.[unitIdx] : null;
      const created = new Date(Date.now() - (100 - seq) * 3600 * 1000).toISOString();
      insert.run(`ARC-D${String(seq).padStart(4, '0')}`, ids[slug], unitId, pkg, start, endD, pkg === '24h' ? 2 : Math.round((Date.parse(endD) - Date.parse(start)) / 86400000) + 1, time, JSON.stringify(q), q.total, q.negotiable ? 1 : 0, null,
        name, phone, pickup, ret, notes, status, source, adminNote, created, created, status === 'confirmed' ? created : null);
    };
    const slugToPrefix = (slug) => CARS.find((c) => c.slug === slug).prefix;

    // Skenario uji: H+5..H+7 semua Avanza/Xenia terisi (3 unit)
    ['Contoh Pelanggan 01', 'Contoh Pelanggan 02', 'Contoh Pelanggan 03'].forEach((n, i) => add({ slug: 'avanza-matic', unitIdx: i, start: addDays(today, 5), end: addDays(today, 7), name: n }));
    // Skenario uji: H+5..H+7 4 dari 5 Brio terisi → Sisa 1 unit
    ['Contoh Pelanggan 04', 'Contoh Pelanggan 05', 'Contoh Pelanggan 06', 'Contoh Pelanggan 07'].forEach((n, i) => add({ slug: 'brio-matic', unitIdx: i, start: addDays(today, 5), end: addDays(today, 7), name: n }));
    // Skenario uji: H+12 semua Innova terisi → rentang H+10..H+13 tertolak
    ['Contoh Pelanggan 08', 'Contoh Pelanggan 09'].forEach((n, i) => add({ slug: 'innova-matic', unitIdx: i, start: addDays(today, 12), name: n }));
    // Skenario uji: tidak ada satu unit yang kosong sepanjang rentang (Agya H+20 pada unit 1, H+21 pada unit 2)
    add({ slug: 'agya-matic', unitIdx: 0, start: addDays(today, 20), name: 'Contoh Pelanggan 10' });
    add({ slug: 'agya-matic', unitIdx: 1, start: addDays(today, 21), name: 'Contoh Pelanggan 11' });
    // Paket 24 jam: memblokir tanggal ambil dan tanggal kembali
    add({ slug: 'raize-matic', unitIdx: 0, pkg: '24h', start: addDays(today, 22), time: '10:00', name: 'Contoh Pelanggan 12' });
    // Menunggu konfirmasi, selesai (lampau), dan dibatalkan
    add({ slug: 'calya-matic', unitIdx: 0, pkg: 'daily', start: addDays(today, 9), end: addDays(today, 10), name: 'Contoh Pelanggan 13', status: 'pending', source: 'web', notes: 'Contoh booking dari website.' });
    add({ slug: 'calya-manual', unitIdx: 0, start: addDays(today, -3), end: addDays(today, -2), name: 'Contoh Pelanggan 14', status: 'done' });
    add({ slug: 'xl7-matic', unitIdx: 0, start: addDays(today, 15), name: 'Contoh Pelanggan 15', status: 'cancelled', source: 'web', adminNote: 'Contoh: dibatalkan pelanggan.' });

    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('seeded_at', ?)").run(nowIso());
    return { seeded: true };
  });
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  console.log(process.argv.includes('--reset') ? seedDemo({ reset: true }) : seedDemo());
}
