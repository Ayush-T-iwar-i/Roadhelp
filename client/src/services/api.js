import axios from 'axios';
import { t, has } from '../i18n';
let accessToken = null;
export const setToken = (t) => { accessToken = t; };
export const getToken = () => accessToken;
const api = axios.create({ baseURL: '/api/v1', withCredentials: true });
api.interceptors.request.use((c) => { if (accessToken) c.headers.Authorization = `Bearer ${accessToken}`; return c; });
let pending = null;
export const refreshSession = () => {
  pending ||= axios.post('/api/v1/auth/refresh', null, { withCredentials: true })
    .then((r) => { setToken(r.data.data.accessToken); }).finally(() => { pending = null; });
  return pending;
};
api.interceptors.response.use((r) => r, async (err) => {
  const { config, response } = err;
  if (response?.status === 401 && config && !config._retry && !config.url.includes('/auth/')) {
    config._retry = true;
    try { await refreshSession(); return api(config); } catch { setToken(null); }
  }
  return Promise.reject(err);
});
export const errMsg = (e) => {
  const r = e.response;
  if (!r) return t('err.NETWORK');
  if (r.data?.code === 'MAIL_FAILED') return t('err.MAIL_FAILED');
  if (r.status >= 500) return t('err.SERVER');
  if (r.status === 429) return t('err.THROTTLED');
  const key = `err.${r.data?.code}`;
  return has(key) ? t(key) : r.data?.message || t('err.SERVER');
};
export default api;
