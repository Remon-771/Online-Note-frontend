import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBox, Pager, Skeletons } from '../components/ui.jsx';
import { useApp } from '../context.jsx';

export default function AdminInterests() {
  const { api, user, setUser, toast } = useApp();
  const [page, setPage] = useState(1);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [catalog, setCatalog] = useState({ loading: true });
  const memberships = user.interests || [];

  const loadCatalog = useCallback(async () => {
    try {
      const response = await api('/interests', { params: { page, limit: 12 } });
      setCatalog({ data: response.data, meta: response.meta });
    } catch (error) {
      setCatalog({ error: error.message });
    }
  }, [api, page]);

  useEffect(() => { loadCatalog(); }, [loadCatalog]);

  async function createInterest(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api('/admin/interests', { method: 'POST', body: { name } });
      setName('');
      toast('Interest group created');
      if (page !== 1) setPage(1);
      else await loadCatalog();
    } catch (error) {
      toast(error.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  async function toggleMembership(group) {
    setBusy(true);
    const joining = !memberships.includes(group);
    const interests = joining ? [...memberships, group] : memberships.filter((value) => value !== group);
    try {
      const { data } = await api('/me', { method: 'PATCH', body: { interests } });
      setUser({ ...user, ...data });
      toast(joining ? `Joined #${group}` : `Left #${group}`);
    } catch (error) {
      toast(error.details?.[0]?.message || error.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="groups-page">
      <header className="groups-hero">
        <div className="groups-hero-copy">
          <span className="eyebrow">FOLIO COMMUNITY</span>
          <h1>Find your people.</h1>
          <p>Join a group to follow its conversations. Posts stay visible to members of that group.</p>
        </div>
        <div className="groups-hero-art" aria-hidden="true">
          <span className="orbit orbit-one">✳</span><span className="orbit orbit-two">✦</span>
          <span className="orbit orbit-three">#</span><span className="orbit orbit-four">✳</span>
          <div className="orbit-core">F</div>
        </div>
        <div className="groups-hero-stat"><strong>{memberships.length}</strong><span>groups joined</span></div>
      </header>

      {user.role === 'admin' && (
        <form className="group-create panel" onSubmit={createInterest}>
          <div><span className="eyebrow">GROW THE COMMUNITY</span><h2>Create a group</h2></div>
          <label className="field"><span>Group name</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={30} required placeholder="e.g. gardening" /></label>
          <button className="btn" disabled={busy}>{busy ? 'Creating…' : '＋ Create group'}</button>
        </form>
      )}

      <section className="group-section" aria-labelledby="joined-heading">
        <div className="group-section-heading">
          <div><span className="eyebrow">YOUR CORNER OF FOLIO</span><h2 id="joined-heading">Your groups</h2></div>
          <span className="group-total">{memberships.length} joined</span>
        </div>
        {memberships.length ? (
          <div className="grid joined-groups">
            {memberships.map((group, index) => (
              <article className={`group-card group-tone-${index % 4}`} key={group}>
                <div className="group-card-top"><span className="group-symbol" aria-hidden="true">#</span><span className="member-label">MEMBER</span></div>
                <h3>{group}</h3>
                <p>Read and share posts with everyone in this group.</p>
                <div className="group-card-actions">
                  <Link className="btn" to={`/groups/${encodeURIComponent(group)}`}>View posts <span aria-hidden="true">→</span></Link>
                  <button type="button" className="btn ghost" disabled={busy} onClick={() => toggleMembership(group)}>Leave</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="groups-empty">
            <span className="groups-empty-mark" aria-hidden="true">#</span>
            <h3>Your feed starts with a group</h3>
            <p>Choose a group below. Its posts will appear in your Post feed.</p>
            <a className="btn" href="#group-directory">Explore all groups</a>
          </div>
        )}
      </section>

      <section className="group-section group-directory" id="group-directory" aria-labelledby="directory-heading">
        <div className="group-section-heading">
          <div><span className="eyebrow">MEET SOMETHING NEW</span><h2 id="directory-heading">All groups</h2></div>
          <span className="muted">Choose a group to join</span>
        </div>
        {catalog.error ? <ErrorBox error={catalog.error} retry={loadCatalog} /> : !catalog.data ? <Skeletons n={3} /> : !catalog.data.length ? (
          <div className="groups-empty"><h3>No groups yet</h3><p>An admin can create the first one.</p></div>
        ) : (
          <div className="group-directory-list">
            {catalog.data.map((group) => {
              const isMember = memberships.includes(group.name);
              return (
                <div className="group-directory-row" key={group._id}>
                  <div className="directory-name"><span aria-hidden="true">#</span><strong>{group.name}</strong></div>
                  {isMember ? (
                    <span className="joined-badge">Joined</span>
                  ) : (
                    <button type="button" className="btn ghost sm" disabled={busy} onClick={() => toggleMembership(group.name)}>Join group <span aria-hidden="true">＋</span></button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <Pager meta={catalog.meta} onPage={setPage} />
      </section>
    </div>
  );
}
