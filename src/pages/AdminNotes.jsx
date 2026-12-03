import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { CATS, ErrorBox, Pager, Skeletons, fmt } from '../components/ui.jsx';

export default function AdminNotes() {
  const { api } = useApp(); const [sp, setSp] = useSearchParams();
  const ownerId = sp.get('ownerId') || ''; const category = sp.get('category') || ''; const [page, setPage] = useState(1);
  const [users, setUsers] = useState([]); const [s, setS] = useState({ loading: true }); const [open, setOpen] = useState(null);
  useEffect(() => { api('/admin/users', { params: { limit: 50 } }).then((r) => setUsers(r.data)).catch(() => {}); }, [api]);
  const load = useCallback(async () => { try { const r = await api('/admin/notes', { params: { page, limit: 12, ownerId, category } }); setS({ data: r.data, meta: r.meta }); } catch (e) { setS({ error: e.message }); } }, [api, page, ownerId, category]);
  useEffect(() => { load(); }, [load]);
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n); setPage(1); };
  return (
    <>
      <header className="pagehead"><div><h1>All notes</h1><p className="muted">Read-only view of everyone’s notes.</p></div>
        <div className="tools">
          <select value={ownerId} onChange={(e) => set('ownerId', e.target.value)} aria-label="Filter by owner"><option value="">All owners</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          <select value={category} onChange={(e) => set('category', e.target.value)} aria-label="Filter by category"><option value="">All categories</option>{CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
        </div></header>
      {s.error ? <ErrorBox error={s.error} retry={load} /> : !s.data ? <Skeletons /> : !s.data.length ? <div className="empty"><h2>No notes found</h2></div> : (
        <div className="grid">{s.data.map((n) => (
          <article key={n._id} className={`card ${n.category}`} onClick={() => setOpen(open === n._id ? null : n._id)}>
            <header><h3>{n.title}</h3>{n.pinned && <span>📌</span>}</header>
            <p className={open === n._id ? 'full' : ''}>{n.content}</p>
            <footer><div className="chips">{n.tags.map((t) => <span key={t} className="chip">#{t}</span>)}</div>
              <div className="meta"><span><b>{n.owner?.name || 'Deleted user'}</b> · {fmt(n.createdAt)}</span><span><i className={`dot ${n.category}`} />{n.category}</span></div></footer>
          </article>))}</div>
      )}
      <Pager meta={s.meta} onPage={setPage} />
    </>
  );
}
