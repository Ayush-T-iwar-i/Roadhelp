import { createContext, useContext, useEffect, useState } from 'react';
import api, { setToken, refreshSession } from '../services/api';
import { getSocket, closeSocket } from '../services/socket';
import { t, has } from '../i18n';
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try { await refreshSession(); const { data } = await api.get('/auth/me'); setUser(data.data.user); }
      catch { setUser(null); } finally { setLoading(false); }
    })();
  }, []);
  useEffect(() => {
    if (!user) { closeSocket(); return undefined; }
    const s = getSocket(); s.connect();
    const h = (n) => window.dispatchEvent(new CustomEvent('rr:toast', { detail: has(`notif.${n.type}`) ? t(`notif.${n.type}`) : n.message }));
    s.on('notification', h);
    return () => { s.off('notification', h); };
  }, [user?.id]); // eslint-disable-line
  const authenticate = async (path, body) => {
    const { data } = await api.post(path, body);
    setToken(data.data.accessToken); setUser(data.data.user); return data.data.user;
  };
  const logout = async () => { try { await api.post('/auth/logout'); } finally { setToken(null); setUser(null); } };
  return <Ctx.Provider value={{ user, loading, login: (b) => authenticate('/auth/login', b), register: (b) => authenticate('/auth/register', b), logout }}>{children}</Ctx.Provider>;
}
