import { cloneElement, isValidElement, useEffect, useId } from 'react';
import { I } from './Icons.jsx';
import { Loader, Motif } from './Motif.jsx';
import { cls } from '../format.js';

export function Btn({ variant = 'primary', size, block, icon: IconCmp, children, className, as: Tag = 'button', ...rest }) {
  const Comp = Tag === 'a' ? 'a' : Tag === 'button' ? 'button' : Tag;
  return (
    <Comp className={cls('btn', `btn-${variant}`, size && `btn-${size}`, block && 'btn-block', className)} {...(Tag === 'button' ? { type: rest.type || 'button' } : {})} {...rest}>
      {IconCmp ? <IconCmp size={size === 'sm' || size === 'xs' ? 15 : 18} /> : null}
      {children}
    </Comp>
  );
}

export function Field({ label, error, hint, required, children, className }) {
  const id = useId();
  const control = isValidElement(children)
    ? cloneElement(children, { id, 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': error ? `${id}-err` : undefined, required: children.props.required ?? (required && label ? true : undefined) })
    : children;
  return (
    <div className={cls('field', error && 'has-error', className)}>
      {label ? <label htmlFor={id}>{label}{required ? ' *' : ''}</label> : null}
      {control}
      {error ? <span id={`${id}-err`} className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}
export const Input = (props) => <input {...props} className={cls('input', props.className)} />;

export function Select({ children, className, ...rest }) {
  return (
    <div className={cls('select-wrap', className)}>
      <select {...rest} className="select">{children}</select>
    </div>
  );
}

export function Alert({ tone = 'info', icon: IconCmp, children, className }) {
  const Icon = IconCmp || (tone === 'warning' || tone === 'danger' ? I.alert : tone === 'success' ? I.check : I.info);
  return (
    <div className={cls('alert', `alert-${tone}`, className)} role={tone === 'warning' || tone === 'danger' ? 'alert' : 'status'}>
      <Icon size={18} />
      <div>{children}</div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, actions, wide, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className={cls('modal', wide && 'modal-wide')} role="dialog" aria-modal="true" aria-label={title}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup"><I.x size={18} /></button>
        {title ? <h3>{title}</h3> : null}
        <div className="modal-body">{children}</div>
        {actions ? <div className="modal-actions">{actions}</div> : null}
        {footer}
      </div>
    </div>
  );
}

export const PageLoading = ({ label = 'Memuat…' }) => <div className="page-loading"><Loader size={36} label={label} /></div>;
export const InlineLoading = () => <div className="inline-loading"><Loader size={22} /></div>;

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="theme-light card card-pad" style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Alert tone="warning"><b>Tidak bisa memuat data.</b><br />{error?.message || 'Periksa koneksi lalu coba lagi.'}</Alert>
      {onRetry ? <Btn variant="dark" size="sm" icon={I.refresh} onClick={onRetry}>Coba lagi</Btn> : null}
    </div>
  );
}

export function SectionHead({ eyebrow, title, text, motif = true, children }) {
  return (
    <div className="section-head">
      {eyebrow ? <span className="eyebrow">{motif ? <Motif size={12} /> : null}{eyebrow}</span> : null}
      <h2>{title}</h2>
      {text ? <p>{text}</p> : null}
      {children}
    </div>
  );
}

export function SectionLink({ id, children, onNavigate }) {
  const go = (e) => {
    e.preventDefault();
    onNavigate?.(id);
    if (window.location.pathname !== '/') { window.location.href = `/#${id}`; return; }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return <a href={`/#${id}`} onClick={go}>{children}</a>;
}
