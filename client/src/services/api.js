import axios from 'axios';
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
export const errMsg = (e) => e.response?.data?.message || 'Network error. Please try again.';
export default api;
