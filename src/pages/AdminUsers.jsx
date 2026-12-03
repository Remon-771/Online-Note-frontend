import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { Confirm, ErrorBox, Modal, Pager, fieldErr, fmt } from '../components/ui.jsx';

function UserForm({ u, onClose, onSaved }) {
  const { api, toast } = useApp();
  const [f, setF] = useState({ name: u?.name || '', email: u?.email || '', password: '', role: u?.role || 'user', interests: (u?.interests || []).join(', ') });
  const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault(); setBusy(true); setErr(null);
    const interests = f.interests.split(',').map((s) => s.trim()).filter(Boolean);
    const body = u ? { name: f.name, role: f.role, interests, ...(f.password ? { password: f.password } : {}) } : { ...f, interests };
    try { await api(u ? `/admin/users/${u.id}` : '/admin/users', { method: u ? 'PATCH' : 'POST', body }); toast(u ? 'User updated' : 'User created'); onSaved(); } catch (e2) { setErr(e2); } finally { setBusy(false); }
  }
  const fld = (k, label, type = 'text', extra = {}) => <label className="field"><span>{label}</span><input type={type} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} />{fieldErr(err, k) && <em>{fieldErr(err, k)}</em>}</label>;
  return (
    <Modal title={u ? 'Edit user' : 'Add user'} onClose={onClose}>
      <form onSubmit={save}>
        {err && !err.details && <div className="alert">{err.message}</div>}
        {fld('name', 'Name', 'text', { required: true })}
        {!u && fld('email', 'Email', 'email', { required: true })}
        {fld('password', u ? 'New password (optional)' : 'Password', 'password', { required: !u, autoComplete: 'new-password' })}
        <label className="field"><span>Role</span><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="user">User</option><option value="admin">Admin</option></select></label>
        {fld('interests', 'Interests (comma separated)')}
        <div className="row end"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></div>
      </form>
    </Modal>
  );
}

export default function AdminUsers() {
  const { api, toast, user: me } = useApp();
  const [page, setPage] = useState(1); const [s, setS] = useState({ loading: true }); const [edit, setEdit] = useState(null); const [del, setDel] = useState(null); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { const r = await api('/admin/users', { params: { page, limit: 10 } }); setS({ data: r.data, meta: r.meta }); } catch (e) { setS({ error: e.message }); } }, [api, page]);
  useEffect(() => { load(); }, [load]);
  async function remove() { setBusy(true); try { await api(`/admin/users/${del.id}`, { method: 'DELETE' }); toast('User and their data deleted'); setDel(null); load(); } catch (e) { toast(e.message, 'err'); setDel(null); } finally { setBusy(false); } }
  if (s.error) return <ErrorBox error={s.error} retry={load} />;
  return (
    <>
      <header className="pagehead"><div><h1>Users</h1><p className="muted">{s.meta ? `${s.meta.total} accounts` : ' '}</p></div><button className="btn" onClick={() => setEdit({})}>＋ Add user</button></header>
      <div className="tablewrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Interests</th><th>Joined</th><th /></tr></thead>
        <tbody>{s.loading && !s.data ? <tr><td colSpan="6"><div className="skel line" /></td></tr> : s.data.map((u) => (
          <tr key={u.id}><td><b>{u.name}</b>{u.id === me.id && <span className="you"> you</span>}</td><td>{u.email}</td><td><span className={`pill ${u.role}`}>{u.role}</span></td>
            <td>{u.interests.map((i) => <span key={i} className="chip">{i}</span>)}</td><td>{fmt(u.createdAt)}</td>
            <td className="end"><Link className="btn ghost sm" to={`/admin/notes?ownerId=${u.id}`}>Notes</Link> <button className="btn ghost sm" onClick={() => setEdit(u)}>Edit</button> <button className="btn danger sm" onClick={() => setDel(u)}>Delete</button></td></tr>
        ))}</tbody></table></div>
      <Pager meta={s.meta} onPage={setPage} />
      {edit && <UserForm u={edit.id ? edit : null} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {del && <Confirm text={`Delete ${del.name}? Their notes and posts will be deleted too.`} busy={busy} onNo={() => setDel(null)} onYes={remove} />}
    </>
  );
}
