import { useState } from 'react';
import { NavLink, Link, Outlet, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { CATS } from './ui.jsx';

const Logo = () => <Link to="/" className="logo"><span className="mark">F</span><span>Folio</span></Link>;

export default function Shell() {
  const { user, logout, theme, toggleTheme } = useApp();
  const [open, setOpen] = useState(false);
  const nav = useNavigate(); const loc = useLocation(); const [sp] = useSearchParams();
  const view = sp.get('view') || (sp.get('category') ? '' : 'all'); const cat = sp.get('category');
  const onNotes = loc.pathname === '/';
  const close = () => setOpen(false);

  if (!user) return (
    <div className="public"><header className="pubbar"><Logo /><Link className="btn sm" to="/login">Sign in</Link></header><main className="content narrow"><Outlet /></main></div>
  );
  const link = (to, label, cls) => <NavLink to={to} end onClick={close} className={({ isActive }) => `nav ${isActive ? 'on' : ''} ${cls || ''}`}>{label}</NavLink>;
  const nview = (v, label) => <Link to={`/?view=${v}`} onClick={close} className={`nav ${onNotes && view === v ? 'on' : ''}`}>{label}</Link>;
  return (
    <div className="shell">
      <button className="burger icon" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
      <aside className={`side ${open ? 'open' : ''}`}>
        <Logo />
        <Link to="/?new=1" onClick={close} className="btn accent block">＋ New note</Link>
        <div className="group">
          {nview('all', 'All notes')}{nview('pinned', '📌 Pinned')}{nview('favorites', '★ Favorites')}
        </div>
        <div className="group"><small>Categories</small>
          {CATS.map((c) => <Link key={c.id} to={`/?category=${c.id}`} onClick={close} className={`nav ${onNotes && cat === c.id ? 'on' : ''}`}><i className={`dot ${c.id}`} />{c.label}</Link>)}
        </div>
        <div className="group"><small>Community</small>{link('/feed', 'Post feed')}
          <Link to="/feed?compose=1" onClick={close} className={`nav ${loc.pathname === '/feed' && loc.search.includes('compose=1') ? 'on' : ''}`}>＋ Publish post</Link>
          {link(`/u/${user.id}`, 'My posts')}{link('/interests', 'Interest groups')}</div>
        {user.role === 'admin' && <div className="group"><small>Admin</small>{link('/admin/users', 'Users')}{link('/admin/notes', 'All notes')}</div>}
        <div className="grow" />
        <div className="me">
          <Link to="/profile" onClick={close} className="avatar" aria-label="Profile">{user.name[0].toUpperCase()}</Link>
          <div className="who"><b>{user.name}</b><span>{user.role}</span></div>
          <button className="icon" aria-label="Toggle theme" onClick={toggleTheme}>{theme === 'dark' ? '☀' : '☾'}</button>
          <button className="icon" aria-label="Sign out" onClick={() => { logout(); nav('/login'); }}>⏻</button>
        </div>
      </aside>
      {open && <div className="veil" onClick={close} />}
      <main className="content"><Outlet /></main>
    </div>
  );
}
