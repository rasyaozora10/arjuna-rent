// Server utama: API + frontend hasil build, semua dilayani dari satu port.
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';
import { api, ApiError } from './api.js';
import { seedDemo } from './seed.js';
import { runMaintenance } from './maintenance.js';

const argPort = (process.argv.find((a) => a.startsWith('--port=')) || '').split('=')[1];
const PORT = Number(argPort) || Number(process.env.PORT) || 3000;
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const INDEX = path.join(DIST, 'index.html');

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); res.set('Referrer-Policy', 'strict-origin-when-cross-origin'); next(); });
app.use(express.json({ limit: '64kb' }));
app.use('/api', api);

app.use(express.static(DIST, { maxAge: '1h', immutable: false, index: false }));
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    if (!fs.existsSync(INDEX)) return res.status(503).send('Frontend belum di-build. Jalankan: npm run build');
    return res.sendFile(INDEX);
  }
  next();
});

// error handler
app.use((err, req, res, next) => {
  if (err instanceof ApiError) return res.status(err.status).json({ error: err.message, code: err.code, ...err.extra });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON tidak valid', code: 'VALIDATION' });
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan di server.', code: 'INTERNAL' });
});

// hanya dijalankan bila file ini adalah entry point (bukan saat di-import oleh skrip uji)
if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const seeded = seedDemo();
  console.log(seeded.seeded ? '[arjuna] data demo diisi' : '[arjuna] memakai data yang sudah ada');
  runMaintenance();
  setInterval(runMaintenance, 10 * 60 * 1000).unref();
  app.listen(PORT, '0.0.0.0', () => {
    const bookingsCount = db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n;
    console.log(`[arjuna] server jalan di http://0.0.0.0:${PORT}  |  database: ${db.location()}  (${bookingsCount} booking tersimpan)`);
  });
}
