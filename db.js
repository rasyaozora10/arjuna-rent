// Database SQLite (file di disk) + skema.
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
export const DB_PATH = path.join(DATA_DIR, 'arjuna.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
db.exec('PRAGMA busy_timeout = 5000');

db.exec(`
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admins (
  id            INTEGER PRIMARY KEY,
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  name          TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  admin_id   INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  user_agent TEXT
);

CREATE TABLE IF NOT EXISTS cars (
  id            INTEGER PRIMARY KEY,
  slug          TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  brand         TEXT NOT NULL,
  transmission  TEXT NOT NULL CHECK (transmission IN ('matic','manual')),
  seats         INTEGER NOT NULL,
  fuel          TEXT NOT NULL DEFAULT 'Bensin',
  year_label    TEXT,
  price_weekday INTEGER NOT NULL,
  price_weekend INTEGER NOT NULL,
  price_24h     INTEGER NOT NULL,
  photo         TEXT NOT NULL,
  photos        TEXT NOT NULL DEFAULT '[]',
  description   TEXT NOT NULL DEFAULT '',
  highlights    TEXT NOT NULL DEFAULT '[]',
  is_active     INTEGER NOT NULL DEFAULT 1,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS units (
  id         INTEGER PRIMARY KEY,
  car_id     INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  code       TEXT UNIQUE NOT NULL,
  plate      TEXT,
  note       TEXT,
  is_active  INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seasons (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date   TEXT NOT NULL,
  is_active  INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS season_prices (
  season_id INTEGER NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  car_id    INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  price     INTEGER,
  PRIMARY KEY (season_id, car_id)
);

CREATE TABLE IF NOT EXISTS bookings (
  id               INTEGER PRIMARY KEY,
  code             TEXT UNIQUE NOT NULL,
  car_id           INTEGER NOT NULL REFERENCES cars(id),
  unit_id          INTEGER REFERENCES units(id),
  package          TEXT NOT NULL CHECK (package IN ('daily','24h')),
  start_date       TEXT NOT NULL,
  end_date         TEXT NOT NULL,
  days             INTEGER NOT NULL,
  pickup_time      TEXT NOT NULL DEFAULT '00:00',
  breakdown_json   TEXT NOT NULL,
  total            INTEGER,
  price_negotiable INTEGER NOT NULL DEFAULT 0,
  final_total      INTEGER,
  customer_name    TEXT NOT NULL,
  customer_phone   TEXT NOT NULL,
  pickup_location  TEXT,
  return_location  TEXT,
  notes            TEXT,
  status           TEXT NOT NULL CHECK (status IN ('pending','confirmed','rejected','cancelled','done')),
  source           TEXT NOT NULL DEFAULT 'web',
  admin_note       TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  confirmed_at     TEXT
);
CREATE INDEX IF NOT EXISTS idx_bookings_unit ON bookings(unit_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(status, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

CREATE TABLE IF NOT EXISTS audit_logs (
  id         INTEGER PRIMARY KEY,
  admin_id   INTEGER,
  booking_id INTEGER,
  action     TEXT NOT NULL,
  detail     TEXT,
  created_at TEXT NOT NULL
);
`);

export function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}
export function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value));
}
export function getSettings() {
  const out = {};
  for (const r of db.prepare('SELECT key, value FROM settings').all()) out[r.key] = r.value;
  return out;
}

/** Jalankan fn dalam satu transaksi tulis (BEGIN IMMEDIATE) – mencegah double booking saat konfirmasi bersamaan. */
export function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    throw e;
  }
}
