import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { fieldErr } from '../components/ui.jsx';

export default function Auth({ mode }) {
  const { api, signIn, theme, toggleTheme } = useApp();
  const nav = useNavigate(); const loc = useLocation();
  const reg = mode === 'register';
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null); const [touched, setTouched] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const local = {
    name: reg && f.name.trim().length < 2 ? 'Enter your name' : '',
    email: !/^\S+@\S+\.\S+$/.test(f.email) ? 'Enter a valid email' : '',
    password: reg && f.password.length < 10 ? 'Use at least 10 characters' : !f.password ? 'Enter your password' : '',
  };
  const msg = (k) => (touched[k] && local[k]) || fieldErr(err, k);
  async function submit(e) {
    e.preventDefault(); setTouched({ name: 1, email: 1, password: 1 }); setErr(null);
    if (local.name || local.email || local.password) return;
    setBusy(true);
    try {
      const body = reg ? f : { email: f.email, password: f.password };
      const { data } = await api(reg ? '/auth/register' : '/auth/login', { method: 'POST', body });
      signIn(data); nav(loc.state?.from || '/', { replace: true });
    } catch (e2) { setErr(e2); } finally { setBusy(false); }
  }
  const input = (k, label, type = 'text', extra = {}) => (
    <label className="field"><span>{label}</span>
      <input type={type} value={f[k]} onChange={set(k)} onBlur={() => setTouched({ ...touched, [k]: 1 })} aria-invalid={!!msg(k)} {...extra} />
      {msg(k) && <em>{msg(k)}</em>}</label>
  );
  return (
    <div className="authwrap">
      <section className="hero">
        <div className="logo"><span className="mark">F</span><span>Folio</span></div>
        <h1>Your thoughts,<br />under lock and key.</h1>
        <p>A calm notebook for ideas, meetings and late-night reflections. Private by default, organised the way you think.</p>
        <ul><li>📌 Pin what matters</li><li>🏷 Tag and categorise</li><li>🔎 Find anything in a second</li></ul>
        <div className="paper p1">Ship the launch checklist ✔</div><div className="paper p2">Ideas for the weekend trip…</div>
      </section>
      <section className="formside">
        <button className="icon themebtn" aria-label="Toggle theme" onClick={toggleTheme}>{theme === 'dark' ? '☀' : '☾'}</button>
        <form onSubmit={submit} noValidate>
          <h2>{reg ? 'Create your account' : 'Welcome back'}</h2>
          <p className="muted">{reg ? 'Takes less than a minute.' : 'Sign in to open your notebook.'}</p>
          {err && !err.details && <div className="alert" role="alert">{err.message}</div>}
          {reg && input('name', 'Full name', 'text', { autoComplete: 'name' })}
          {input('email', 'Email', 'email', { autoComplete: 'email' })}
          <label className="field"><span>Password</span>
            <div className="pw"><input type={show ? 'text' : 'password'} value={f.password} onChange={set('password')} onBlur={() => setTouched({ ...touched, password: 1 })} autoComplete={reg ? 'new-password' : 'current-password'} aria-invalid={!!msg('password')} />
              <button type="button" className="link" onClick={() => setShow(!show)} aria-label="Show or hide password">{show ? 'Hide' : 'Show'}</button></div>
            {msg('password') && <em>{msg('password')}</em>}</label>
          <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : reg ? 'Create account' : 'Sign in'}</button>
          <p className="switch">{reg ? 'Already have an account?' : 'New here?'} <Link to={reg ? '/login' : '/register'}>{reg ? 'Sign in' : 'Create an account'}</Link></p>
        </form>
      </section>
    </div>
  );
}
