// Logo & motif "mata panah" dari logo Arjuna.
import { cls } from '../format.js';

const ARROW = 'M50 6 L82 56 Q50 44 18 56 Z';
const EYE = 'M6 63 Q50 43 94 63 Q50 86 6 63 Z';

export function Motif({ size = 14, className = '', color = 'currentColor' }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} fill={color} aria-hidden="true">
      <path d={ARROW} />
      <path d={EYE} />
    </svg>
  );
}

export function MotifDivider({ className = '', width = 72 }) {
  return (
    <div className={cls('motif-divider', className)} style={{ maxWidth: width }} aria-hidden="true">
      <span /><Motif size={11} /><span />
    </div>
  );
}

export function Loader({ size = 30, label }) {
  return (
    <span className="loader" role="status" aria-live="polite">
      <svg viewBox="0 0 100 100" width={size} height={size} className="loader-motif" aria-hidden="true">
        <path d={ARROW} />
        <path d={EYE} className="loader-eye" />
      </svg>
      {label ? <span className="loader-label">{label}</span> : null}
    </span>
  );
}

export function LogoMark({ height = 44, className = '' }) {
  return <img src="/img/logo-mark.png" alt="Logo Arjuna Rent Car" height={height} width={Math.round(height * 0.85)} className={cls('logo-mark', className)} />;
}

export function Wordmark({ dark = true, size = 'md', to = '/' }) {
  return (
    <span className={cls('wordmark', `wordmark-${size}`, dark ? 'wordmark-light' : 'wordmark-dark')}>
      <LogoMark height={size === 'sm' ? 34 : 44} />
      <span className="wordmark-text">
        <b>ARJUNA</b>
        <small>RENT CAR</small>
      </span>
    </span>
  );
}
