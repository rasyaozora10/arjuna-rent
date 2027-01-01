// Auth admin: scrypt + sesi di database (cookie HttpOnly).
import crypto from 'node:crypto';
import { db } from './db.js';
import { nowIso } from './dates.js';

export const SESSION_COOKIE = 'arjuna_sid';
export const SESSION_HOURS = 12;

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}
export function verifyPassword(password, salt, hash) {
  const h = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return h.length === expected.length && crypto.timingSafeEqual(h, expected);
}

export function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function createSession(adminId, userAgent) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_HOURS * 3600 * 1000);
  db.prepare('INSERT INTO sessions (token, admin_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?)')
    .run(token, adminId, now.toISOString(), expires.toISOString(), String(userAgent || '').slice(0, 200));
  return { token, expires };
}
export function destroySession(token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function currentAdmin(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const row = db.prepare(`
    SELECT a.id, a.username, a.name, s.token, s.expires_at FROM sessions s JOIN admins a ON a.id = s.admin_id
    WHERE s.token = ?`).get(token);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) { destroySession(token); return null; }
  return row;
}

/** Middleware: tolak akses tanpa login (termasuk data pribadi pelanggan di API). */
export function requireAdmin(req, res, next) {
  const admin = currentAdmin(req);
  if (!admin) return res.status(401).json({ error: 'Belum login. Silakan masuk sebagai admin.', code: 'UNAUTHORIZED' });
  req.admin = admin;
  next();
}

const attempts = new Map();
/** Pembatas percobaan login sederhana: 8 kali gagal per 5 menit per IP. */
export function loginAllowed(ip) {
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || a.resetAt < now) return true;
  return a.count < 8;
}
export function recordLoginFailure(ip) {
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || a.resetAt < now) attempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
  else a.count += 1;
}
export function clearLoginFailures(ip) {
  attempts.delete(ip);
}

export function audit(adminId, bookingId, action, detail) {
  db.prepare('INSERT INTO audit_logs (admin_id, booking_id, action, detail, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(adminId ?? null, bookingId ?? null, action, detail ? JSON.stringify(detail) : null, nowIso());
}
