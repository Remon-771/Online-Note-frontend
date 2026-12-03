import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { ErrorBox, Pager, fmt } from '../components/ui.jsx';

export default function GroupFeed() {
  const { interest } = useParams();
  const { api, user, toast } = useApp();
  const [page, setPage] = useState(1);
  const [s, setS] = useState({ loading: true });
  const [busy, setBusy] = useState(false);
  const member = (user.interests || []).includes(interest);
  const load = useCallback(async () => {
    try {
      const r = await api(`/interests/${encodeURIComponent(interest)}/posts`, { params: { page, limit: 10 } });
      setS({ data: r.data, meta: r.meta });
    } catch (e) { setS({ error: e.message, status: e.status }); }
  }, [api, interest, page]);
  useEffect(() => { load(); }, [load]);

  if (s.error && s.status !== 403) return <ErrorBox error={s.error} retry={load} />;
  return (
    <>
      <header className="pagehead"><div><h1>#{interest}</h1><p className="muted">Only members of this group can read its posts.</p></div>
        <div className="row wrap"><Link className="btn ghost" to="/interests">All groups</Link>
          {member && <Link className="btn" to={`/feed?compose=1&interest=${encodeURIComponent(interest)}`}>＋ Publish post</Link>}</div></header>
      {s.error && s.status === 403 ? <div className="empty"><h2>Join this group to see its posts</h2><Link className="btn" to="/interests">Browse groups</Link></div> : <>
      {user.role === 'admin' && !member && <p className="muted">Admin read access is enabled. Join the group to publish posts.</p>}
      {!s.data ? <div className="card skel tall" /> : null}
      {s.data && !s.data.length ? <div className="empty"><h2>No group posts yet</h2></div> : s.data && (
        <div className="stack">{s.data.map((post) => (
          <article key={post._id} className="card post"><header><h3>{post.title}</h3>
            {(post.author === user.id || user.role === 'admin') && <button className="icon" aria-label="Delete post" disabled={busy} onClick={async () => {
              setBusy(true);
              try { await api(`/posts/${post._id}`, { method: 'DELETE' }); toast('Post deleted'); load(); }
              catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
            }}>🗑</button>}
          </header><p className="full">{post.body}</p><small className="muted">#{post.interest} · {fmt(post.createdAt)}</small></article>
        ))}</div>
      )}
      <Pager meta={s.meta} onPage={setPage} />
      </>}
    </>
  );
}
