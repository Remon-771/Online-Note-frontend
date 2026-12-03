import { useEffect } from 'react';

export const CATS = [
  { id: 'personal', label: 'Personal' }, { id: 'work', label: 'Work' }, { id: 'ideas', label: 'Ideas' },
  { id: 'journal', label: 'Journal' }, { id: 'archive', label: 'Archive' },
];
export const fmt = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const words = (s) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="icon" aria-label="Close" onClick={onClose}>✕</button></header>
        {children}
      </div>
    </div>
  );
}
export function Confirm({ text, onYes, onNo, busy }) {
  return (
    <Modal title="Are you sure?" onClose={onNo}>
      <p className="muted">{text}</p>
      <div className="row end"><button className="btn ghost" onClick={onNo}>Cancel</button><button className="btn danger" disabled={busy} onClick={onYes}>{busy ? 'Deleting…' : 'Yes, delete'}</button></div>
    </Modal>
  );
}
export function Pager({ meta, onPage }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <button className="btn ghost sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>← Prev</button>
      <span>Page {meta.page} of {meta.totalPages} · {meta.total} total</span>
      <button className="btn ghost sm" disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}>Next →</button>
    </nav>
  );
}
export const Skeletons = ({ n = 6 }) => <div className="grid">{Array.from({ length: n }, (_, i) => <div key={i} className="card skel" />)}</div>;
export const ErrorBox = ({ error, retry }) => <div className="empty"><h2>Something went wrong</h2><p>{error}</p>{retry && <button className="btn" onClick={retry}>Try again</button>}</div>;
export const fieldErr = (e, f) => e?.details?.find((d) => d.path === f)?.message;
