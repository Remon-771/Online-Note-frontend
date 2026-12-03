import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorBox, fmt, Pager, Skeletons } from '../components/ui.jsx';
import { useApp } from '../context.jsx';

export default function PostFeed() {
  const { api, user, toast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [compose, setCompose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', interest: user.interests?.[0] || '' });
  const [state, setState] = useState({ loading: true });
  const memberships = user.interests || [];

  const load = useCallback(async () => {
    try {
      const response = await api('/posts/feed', { params: { page, limit: 10 } });
      setState({ data: response.data, meta: response.meta });
    } catch (error) {
      setState({ error: error.message });
    }
  }, [api, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (searchParams.get('compose') !== '1') return;
    const requestedGroup = searchParams.get('interest');
    setForm((current) => ({
      ...current,
      interest: memberships.includes(requestedGroup) ? requestedGroup : memberships[0] || '',
    }));
    setCompose(true);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('compose');
    nextParams.delete('interest');
    setSearchParams(nextParams, { replace: true });
  }, [memberships, searchParams, setSearchParams]);

  async function publish(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api('/posts', { method: 'POST', body: form });
      toast(`Post published to #${form.interest}`);
      setForm((current) => ({ ...current, title: '', body: '' }));
      setCompose(false);
      if (page !== 1) setPage(1);
      else await load();
    } catch (error) {
      toast(error.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  async function remove(postId) {
    setBusy(true);
    try {
      await api(`/posts/${postId}`, { method: 'DELETE' });
      toast('Post deleted');
      await load();
    } catch (error) {
      toast(error.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="post-feed-page">
      <header className="feed-hero">
        <div>
          <span className="eyebrow">YOUR COMMUNITY, IN ONE PLACE</span>
          <h1>Post feed</h1>
          <p>Fresh conversations from the groups you’ve joined.</p>
        </div>
        <button className="btn feed-publish" type="button" onClick={() => setCompose((open) => !open)}>
          {compose ? 'Close composer' : '＋ Publish post'}
        </button>
      </header>

      {compose && (
        memberships.length ? (
          <form className="panel compose publish-panel" onSubmit={publish}>
            <div className="publish-heading"><span className="eyebrow">START A CONVERSATION</span><h2>Share with your group</h2></div>
            <label className="field"><span>Choose a group</span>
              <select value={form.interest} onChange={(event) => setForm({ ...form, interest: event.target.value })} required>
                {memberships.map((group) => <option key={group} value={group}>#{group}</option>)}
              </select>
            </label>
            <input placeholder="Give your post a title" maxLength={150} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required aria-label="Post title" />
            <textarea placeholder="What would you like to share?" maxLength={5000} value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} required aria-label="Post body" />
            <div className="row end"><button className="btn" disabled={busy}>{busy ? 'Publishing…' : 'Publish to group'}</button></div>
          </form>
        ) : (
          <div className="groups-empty publish-empty"><h3>Join a group before publishing</h3><p>Your post will be shared with members of the group you choose.</p><Link className="btn" to="/interests">Browse groups</Link></div>
        )
      )}

      {state.error ? <ErrorBox error={state.error} retry={load} /> : !state.data ? <Skeletons n={3} /> : !state.data.length ? (
        <div className="groups-empty feed-empty">
          <span className="groups-empty-mark" aria-hidden="true">✳</span>
          <h2>Your feed is waiting</h2>
          <p>Join an interest group to see posts from its members here.</p>
          <Link className="btn" to="/interests">Explore all groups</Link>
        </div>
      ) : (
        <div className="stack feed-posts">
          {state.data.map((post) => {
            const authorId = post.author?._id || post.author;
            const authorName = post.author?.name || 'Folio member';
            const canDelete = user.role === 'admin' || String(authorId) === user.id;
            return (
              <article className="feed-post" key={post._id}>
                <div className="feed-post-accent" aria-hidden="true" />
                <div className="feed-post-content">
                  <div className="feed-post-meta">
                    <Link to={`/u/${authorId}`} className="feed-author">{authorName}</Link>
                    <span aria-hidden="true">·</span><time dateTime={post.createdAt}>{fmt(post.createdAt)}</time>
                    <Link className="feed-group-tag" to={`/groups/${encodeURIComponent(post.interest)}`}>#{post.interest}</Link>
                    {canDelete && <button className="icon feed-delete" type="button" aria-label={`Delete ${post.title}`} disabled={busy} onClick={() => remove(post._id)}>✕</button>}
                  </div>
                  <h2>{post.title}</h2>
                  <p>{post.body}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Pager meta={state.meta} onPage={setPage} />
    </div>
  );
}
