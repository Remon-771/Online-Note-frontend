import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context.jsx';

export default function Profile() {
  const { user, setUser, api, toast } = useApp();
  const [name, setName] = useState(user.name); const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api('/me', { method: 'PATCH', body: { name } }); setUser({ ...user, ...data }); toast('Profile saved'); }
    catch (e2) { toast(e2.details?.[0]?.message || e2.message, 'err'); } finally { setBusy(false); }
  }
  return (
    <form className="panel" onSubmit={save}>
      <h1>Profile</h1>
      <div className="me big"><span className="avatar">{user.name[0].toUpperCase()}</span><div><b>{user.email}</b><br /><span className="muted">Role: {user.role}</span></div></div>
      <label className="field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} required /></label>
      <div className="field"><span>Interest groups</span>
        <div className="chips">{(user.interests || []).length ? user.interests.map((interest) => <span key={interest} className="chip">#{interest}</span>) : <span className="muted">You haven't joined any groups.</span>}</div>
        <Link className="btn ghost sm" to="/interests">Browse and manage groups</Link>
      </div>
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}
