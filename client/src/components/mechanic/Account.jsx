import { useState } from 'react';
import api, { errMsg } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import PasswordField from '../auth/PasswordField';
import { useLang } from '../../i18n';

export default function Account({ profile, onSaved }) {
  const { t } = useLang();
  const { logout } = useAuth();
  const [closing, setClosing] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const run = async (fn) => { setError(''); try { await fn(); } catch (e) { setError(errMsg(e)); } };
  const active = profile.isActive !== false;
  return (
    <section className="card space-y-3 text-sm">
      <p>{t('activeInfo')}</p>
      <button onClick={() => run(async () => { const r = await api.patch('/mechanics/active', { isActive: !active }); onSaved(r.data.data.profile); })} className={`btn ${active ? 'btn-muted' : 'btn-primary'}`}>{t(active ? 'deactivate' : 'activate')}</button>
      <hr className="border-slate-200 dark:border-slate-700" />
      {!closing ? <button onClick={() => setClosing(true)} className="btn border border-red-500 text-red-600">{t('closeAccount')}</button> : (
        <form onSubmit={(e) => { e.preventDefault(); run(async () => { await api.post('/mechanics/close-account', { password }); await logout(); }); }} className="space-y-2">
          <p className="text-red-600">{t('closeInfo')}</p>
          <PasswordField name="close-password" required label={t('password')} value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex gap-2"><button className="btn btn-danger">{t('closeAccount')}</button><button type="button" onClick={() => setClosing(false)} className="btn btn-muted">{t('cancel')}</button></div>
        </form>
      )}
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  );
}
