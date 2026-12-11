import { useState } from 'react';
import api, { errMsg } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../i18n';

export default function Profile() {
  const { t } = useLang();
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [msg, setMsg] = useState(null);
  const save = async (e) => {
    e.preventDefault(); setMsg(null);
    try {
      const r = await api.patch('/customers/profile', { name, ...(phone.trim() && { phone: phone.trim() }) });
      setUser(r.data.data.user); setMsg({ ok: true, text: t('saved') });
    } catch (x) { setMsg({ ok: false, text: errMsg(x) }); }
  };
  return (
    <form onSubmit={save} className="card space-y-2">
      <h2 className="font-semibold">{t('profile')}</h2>
      <p className="text-xs text-slate-500">{user.email}</p>
      <input className="input" required minLength={2} maxLength={80} aria-label={t('fullName')} placeholder={t('fullName')} value={name} onChange={(e) => setName(e.target.value)} />
      <input className="input" type="tel" aria-label={t('phone')} placeholder={t('phone')} value={phone} onChange={(e) => setPhone(e.target.value)} />
      {msg && <p role="status" className={msg.ok ? 'text-sm text-brand-600' : 'error'}>{msg.text}</p>}
      <button className="btn btn-primary w-full">{t('save')}</button>
    </form>
  );
}
