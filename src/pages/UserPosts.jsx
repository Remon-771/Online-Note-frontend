import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { ErrorBox, Pager, fmt } from '../components/ui.jsx';

export default function UserPosts() {
  const { id } = useParams(); const { api, user, toast } = useApp();
  const [page, setPage] = useState(1); const [s, setS] = useState({ loading: true }); const [busy, setBusy] = useState(false);
  const mine = user?.id === id;
  const load = useCallback(async () => {
    try { const r = await api(`/users/${id}/posts`, { params: { page, limit: 10 } }); setS({ user: r.data.user, posts: r.data.posts, meta: r.meta }); } catch (e) { setS({ error: e.status === 404 ? 'This author does not exist.' : e.message }); }
  }, [api, id, page]);
  useEffect(() => { load(); }, [load]);
  if (s.error) return <ErrorBox error={s.error} />;
  if (s.loading && !s.user) return <div className="card skel tall" />;
  return (
    <>
      <header className="pagehead"><div><h1>{mine ? 'My posts' : `Posts by ${s.user.name}`}</h1><p className="muted">Posts are visible only to members of their interest groups.</p></div>
        {mine && <Link className="btn" to="/feed?compose=1">＋ Publish post</Link>}</header>
      {!s.posts.length ? <div className="empty"><div className="art">✉</div><h2>No visible posts in your groups yet</h2></div> : (
        <div className="stack">{s.posts.map((p) => (
          <article key={p._id} className="card post"><header><h3>{p.title}</h3>{(mine || user?.role === 'admin') && <button className="icon" aria-label="Delete post" disabled={busy} onClick={async () => {
            setBusy(true); try { await api(`/posts/${p._id}`, { method: 'DELETE' }); toast('Post deleted'); load(); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
          }}>🗑</button>}</header><p className="full">{p.body}</p><small className="muted"><Link to={`/groups/${encodeURIComponent(p.interest)}`}>#{p.interest}</Link> · {fmt(p.createdAt)}</small></article>
        ))}</div>
      )}
      <Pager meta={s.meta} onPage={setPage} />
    </>
  );
}
