import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { CATS, Confirm, ErrorBox, Modal, Pager, Skeletons, fieldErr, fmt, words } from '../components/ui.jsx';

const blank = { title: '', content: '', category: 'personal', tags: [], pinned: false, favorite: false };

function Editor({ note, onClose, onSaved }) {
  const { api, toast } = useApp();
  const [f, setF] = useState(note ? { ...blank, ...note } : blank);
  const [tag, setTag] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const addTag = () => { const t = tag.trim().toLowerCase().replace(/^#/, ''); if (t && !f.tags.includes(t) && f.tags.length < 10) setF({ ...f, tags: [...f.tags, t] }); setTag(''); };
  async function save(e) {
    e.preventDefault(); setBusy(true); setErr(null);
    const body = { title: f.title, content: f.content, category: f.category, tags: f.tags, pinned: f.pinned, favorite: f.favorite };
    try {
      await api(note?._id ? `/notes/${note._id}` : '/notes', { method: note?._id ? 'PATCH' : 'POST', body });
      toast(note?._id ? 'Note updated' : 'Note created'); onSaved();
    } catch (e2) { setErr(e2); } finally { setBusy(false); }
  }
  return (
    <Modal title={note?._id ? 'Edit note' : 'New note'} onClose={onClose} wide>
      <form onSubmit={save} className="editor">
        {err && !err.details && <div className="alert">{err.message}</div>}
        <input className="title" placeholder="Title" value={f.title} maxLength={150} autoFocus onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="Title" />
        {fieldErr(err, 'title') && <em className="ferr">{fieldErr(err, 'title')}</em>}
        <textarea placeholder="Start writing…" value={f.content} maxLength={10000} onChange={(e) => setF({ ...f, content: e.target.value })} aria-label="Content" />
        {fieldErr(err, 'content') && <em className="ferr">{fieldErr(err, 'content')}</em>}
        <div className="row wrap">
          <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} aria-label="Category">{CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          <div className="taginput">
            {f.tags.map((t) => <span key={t} className="chip">#{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => setF({ ...f, tags: f.tags.filter((x) => x !== t) })}>×</button></span>)}
            <input value={tag} placeholder="Add tag + Enter" maxLength={30} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } }} onBlur={addTag} />
          </div>
        </div>
        <div className="row between">
          <div className="row">
            <label className="check"><input type="checkbox" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} /> Pinned</label>
            <label className="check"><input type="checkbox" checked={f.favorite} onChange={(e) => setF({ ...f, favorite: e.target.checked })} /> Favorite</label>
          </div>
          <small className="muted">{words(f.content)} words · {f.content.length}/10000</small>
        </div>
        <div className="row end"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={busy || !f.title.trim() || !f.content.trim()}>{busy ? 'Saving…' : 'Save note'}</button></div>
      </form>
    </Modal>
  );
}

export default function Notes() {
  const { api, toast } = useApp();
  const [sp, setSp] = useSearchParams();
  const view = sp.get('view') || (sp.get('category') ? '' : 'all'); const category = sp.get('category') || ''; const tag = sp.get('tag') || '';
  const page = Number(sp.get('page') || 1); const qParam = sp.get('q') || '';
  const [q, setQ] = useState(qParam); const [layout, setLayout] = useState(() => localStorage.getItem('folio-layout') || 'grid');
  const [state, setState] = useState({ loading: true }); const [editing, setEditing] = useState(null); const [del, setDel] = useState(null); const [busy, setBusy] = useState(false);

  const patch = (o) => { const n = new URLSearchParams(sp); Object.entries(o).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setSp(n, { replace: true }); };
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const params = { page, limit: 12, q: qParam, tag, category, pinned: view === 'pinned' ? 'true' : '', favorite: view === 'favorites' ? 'true' : '' };
      const r = await api('/notes', { params }); setState({ data: r.data, meta: r.meta });
    } catch (e) { setState({ error: e.message }); }
  }, [api, page, qParam, tag, category, view]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (sp.get('new')) { setEditing({}); patch({ new: '' }); } }, [sp]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(() => q !== qParam && patch({ q, page: '' }), 350); return () => clearTimeout(t); }, [q]); // eslint-disable-line
  useEffect(() => setQ(qParam), [qParam]);

  const toggle = async (n, k) => { try { await api(`/notes/${n._id}`, { method: 'PATCH', body: { [k]: !n[k] } }); load(); } catch (e) { toast(e.message, 'err'); } };
  const dup = async (n) => { try { await api('/notes', { method: 'POST', body: { title: `${n.title} (copy)`.slice(0, 150), content: n.content, category: n.category, tags: n.tags, pinned: false, favorite: false } }); toast('Note duplicated'); load(); } catch (e) { toast(e.message, 'err'); } };
  const remove = async () => { setBusy(true); try { await api(`/notes/${del._id}`, { method: 'DELETE' }); toast('Note deleted'); setDel(null); load(); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); } };
  const setLay = (l) => { setLayout(l); localStorage.setItem('folio-layout', l); };

  const title = category ? CATS.find((c) => c.id === category)?.label : { all: 'All notes', pinned: 'Pinned', favorites: 'Favorites' }[view] || 'Notes';
  return (
    <>
      <header className="pagehead">
        <div><h1>{title}</h1>{tag && <button className="chip on" onClick={() => patch({ tag: '' })}>#{tag} ×</button>}</div>
        <div className="tools">
          <input type="search" className="search" placeholder="Search notes…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search notes" />
          <div className="seg" role="group" aria-label="Layout"><button className={layout === 'grid' ? 'on' : ''} onClick={() => setLay('grid')} aria-label="Grid view">▦</button><button className={layout === 'list' ? 'on' : ''} onClick={() => setLay('list')} aria-label="List view">☰</button></div>
          <button className="btn" onClick={() => setEditing({})}>＋ New</button>
        </div>
      </header>
      {state.error ? <ErrorBox error={state.error} retry={load} /> : state.loading && !state.data ? <Skeletons /> : !state.data.length ? (
        <div className="empty"><div className="art">✎</div><h2>{qParam || tag ? 'No matching notes' : 'No notes yet'}</h2><p>{qParam || tag ? 'Try a different search or clear the filter.' : 'Capture your first thought — it only takes a moment.'}</p><button className="btn" onClick={() => setEditing({})}>Write a note</button></div>
      ) : (
        <div className={`${layout === 'grid' ? 'grid' : 'list'} ${state.loading ? 'dim' : ''}`}>
          {state.data.map((n) => (
            <article key={n._id} className={`card ${n.category}`}>
              <header>
                <h3 onClick={() => setEditing(n)}>{n.title}</h3>
                <div className="acts">
                  <button className={`icon ${n.pinned ? 'lit' : ''}`} aria-label={n.pinned ? 'Unpin' : 'Pin'} onClick={() => toggle(n, 'pinned')}>📌</button>
                  <button className={`icon ${n.favorite ? 'lit' : ''}`} aria-label={n.favorite ? 'Unfavorite' : 'Favorite'} onClick={() => toggle(n, 'favorite')}>{n.favorite ? '★' : '☆'}</button>
                </div>
              </header>
              <p onClick={() => setEditing(n)}>{n.content}</p>
              <footer>
                <div className="chips">{n.tags.map((t) => <button key={t} className="chip" onClick={() => patch({ tag: t, page: '' })}>#{t}</button>)}</div>
                <div className="meta"><span><i className={`dot ${n.category}`} />{n.category} · {fmt(n.createdAt)}</span>
                  <span className="acts"><button className="icon" aria-label="Edit" onClick={() => setEditing(n)}>✎</button><button className="icon" aria-label="Duplicate" onClick={() => dup(n)}>⧉</button><button className="icon" aria-label="Delete" onClick={() => setDel(n)}>🗑</button></span></div>
              </footer>
            </article>
          ))}
        </div>
      )}
      <Pager meta={state.meta} onPage={(p) => patch({ page: p > 1 ? p : '' })} />
      {editing && <Editor note={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      {del && <Confirm text={`“${del.title}” will be permanently deleted.`} busy={busy} onNo={() => setDel(null)} onYes={remove} />}
    </>
  );
}
