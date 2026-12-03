import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setHandlers, setToken } from './api.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [slow, setSlow] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('folio-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('folio-theme', theme); }, [theme]);

  const toast = useCallback((msg, type = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  const logout = useCallback(() => { setToken(null); setUser(null); }, []);
  const signIn = useCallback((data) => { setToken(data.token); setUser(data.user); }, []);

  useEffect(() => { setHandlers({ onUnauthorized: () => { logout(); toast('Your session ended. Please sign in again.', 'err'); }, onSlow: setSlow }); }, [logout, toast]);

  const value = useMemo(() => ({ user, setUser, signIn, logout, toast, theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), api }), [user, signIn, logout, toast, theme]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {slow && <div className="wake">Waking up the server… this can take a few seconds on the free plan.</div>}
      <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.msg}</div>)}</div>
    </Ctx.Provider>
  );
}
