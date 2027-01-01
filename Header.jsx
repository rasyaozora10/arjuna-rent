import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Wordmark } from './Motif.jsx';
import { I } from './Icons.jsx';
import { Btn } from './Bits.jsx';
import { useApp } from '../context.jsx';
import { waHref } from '../format.js';

const NAV = [
  { id: 'armada', label: 'Armada' },
  { id: 'cara-booking', label: 'Cara Booking' },
  { id: 'tarif', label: 'Tarif' },
  { id: 'galeri', label: 'Galeri' },
  { id: 'lokasi', label: 'Lokasi' },
];

export function Header() {
  const { settings } = useApp();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const wa = waHref(settings?.whatsapp, 'Halo Arjuna Rent Car, saya ingin bertanya ketersediaan mobil.');
  const go = (id) => (e) => {
    e.preventDefault();
    setOpen(false);
    if (location.pathname !== '/') { window.location.href = `/#${id}`; return; }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <header className="site-header theme-dark">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="Arjuna Rent Car — beranda"><Wordmark dark size="sm" /></Link>
        <nav className="nav-links" aria-label="Navigasi utama">
          {NAV.map((n) => <a key={n.id} href={`/#${n.id}`} onClick={go(n.id)}>{n.label}</a>)}
        </nav>
        <div className="header-actions">
          <a className="btn btn-wa btn-sm header-wa" href={wa} target="_blank" rel="noopener noreferrer"><I.whatsapp size={16} />WhatsApp</a>
          <Link to="/admin" className="admin-link">Admin</Link>
          <button type="button" className="menu-btn" aria-label="Buka menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? <I.x size={22} /> : <I.menu size={22} />}</button>
        </div>
      </div>
      {open ? (
        <div className="mobile-menu theme-dark">
          {NAV.map((n) => <a key={n.id} href={`/#${n.id}`} onClick={go(n.id)}>{n.label}<I.chevronRight size={16} /></a>)}
          <a className="btn btn-wa" href={wa} target="_blank" rel="noopener noreferrer"><I.whatsapp size={18} />Chat WhatsApp</a>
          <Link to="/admin" className="mobile-admin" onClick={() => setOpen(false)}>Halaman Admin</Link>
        </div>
      ) : null}
    </header>
  );
}

export function Footer() {
  const { settings } = useApp();
  return (
    <footer className="site-footer theme-dark">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Wordmark dark size="md" />
          <p className="muted small">{settings?.tagline || 'Rental Mobil Sahabat Mahasiswa'} · {settings?.area || 'Tembalang · Undip, Semarang'}</p>
        </div>
        <div>
          <h4>Kontak</h4>
          <p className="muted small">{settings?.address || ''}</p>
          <p className="muted small">{settings?.hours || 'Buka 24 jam'}</p>
          <a className="footer-wa" href={waHref(settings?.whatsapp)} target="_blank" rel="noopener noreferrer"><I.whatsapp size={16} />+{String(settings?.whatsapp || '').replace(/\D/g, '').replace(/^62/, '62 ')}</a>
        </div>
        <div>
          <h4>Navigasi</h4>
          {NAV.map((n) => <a key={n.id} href={`/#${n.id}`}>{n.label}</a>)}
          <Link to="/admin">Halaman Admin</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {settings?.company || 'PT. Armada Juang Pradana'}</span>
        <span>Sewa mobil di Tembalang, Semarang</span>
      </div>
    </footer>
  );
}
