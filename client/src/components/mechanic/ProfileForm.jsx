import { useEffect, useState } from 'react';
import api, { errMsg } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import MapView from '../MapView';
import { useLang, catName } from '../../i18n';

const VEHICLES = ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'];
const dayName = (d, lang) => new Date(2023, 0, 1 + d).toLocaleDateString(lang, { weekday: 'short' }); // 1 Jan 2023 was a Sunday

export default function ProfileForm({ profile, onSaved }) {
  const { t, lang } = useLang();
  const { user, setUser } = useAuth();
  const [categories, setCategories] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState(user.phone || '');
  const [f, setF] = useState({
    businessName: profile?.businessName || '', baseCharge: profile?.baseCharge ?? 0, categories: profile?.categories || [], vehicleTypes: profile?.vehicleTypes || [],
    shopAddress: profile?.shopAddress || '', shopLocation: profile?.shopLocation?.lat != null ? { lat: profile.shopLocation.lat, lng: profile.shopLocation.lng } : null,
    open: profile?.hours?.open || '09:00', close: profile?.hours?.close || '20:00', offDays: profile?.hours?.offDays || [],
  });
  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.data.categories)).catch(() => {}); }, []);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k, v) => set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { open, close, offDays, shopLocation, baseCharge, ...rest } = f;
    const body = { ...rest, baseCharge: Number(baseCharge), hours: { open, close, offDays }, ...(shopLocation && { shopLocation }) };
    try {
      if (phone.trim()) { const u = await api.patch('/mechanics/contact', { phone: phone.trim() }); setUser(u.data.data.user); }
      const r = profile ? await api.patch('/mechanics/profile', body) : await api.post('/mechanics/profile', body);
      onSaved(r.data.data.profile); setMsg({ ok: true, text: t('saved') });
    } catch (x) { setMsg({ ok: false, text: errMsg(x) }); } finally { setBusy(false); }
  };
  const chips = (k, list) => (
    <div className="mt-1 flex flex-wrap gap-2">
      {list.map(([v, label]) => <button key={v} type="button" aria-pressed={f[k].includes(v)} onClick={() => toggle(k, v)} className={`btn !rounded-full !py-1 ${f[k].includes(v) ? 'btn-primary' : 'btn-muted'}`}>{label}</button>)}
    </div>
  );

  return (
    <form onSubmit={save} className="card space-y-3 text-sm">
      <div className="grid gap-2 sm:grid-cols-3">
        <input required minLength={2} maxLength={120} className="input" placeholder={t('businessName')} aria-label={t('businessName')} value={f.businessName} onChange={(e) => set('businessName', e.target.value)} />
        <input type="tel" className="input" placeholder={t('phone')} aria-label={t('phone')} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input type="number" min="0" max="100000" className="input" aria-label={t('baseCharge')} placeholder={t('baseCharge')} value={f.baseCharge} onChange={(e) => set('baseCharge', e.target.value)} />
      </div>
      <div><b>{t('services')}</b>{chips('categories', categories.map((c) => [c.slug, catName(c.slug, c.name)]))}</div>
      <div><b>{t('vehicles')}</b>{chips('vehicleTypes', VEHICLES.map((v) => [v, t(`veh.${v}`)]))}</div>
      <div><b>{t('hours')}</b>
        <div className="mt-1 flex items-center gap-2">
          <input type="time" required className="input !w-auto" aria-label={t('hours')} value={f.open} onChange={(e) => set('open', e.target.value)} />–
          <input type="time" required className="input !w-auto" aria-label={t('hours')} value={f.close} onChange={(e) => set('close', e.target.value)} />
        </div>
      </div>
      <div><b>{t('offDays')}</b>{chips('offDays', [0, 1, 2, 3, 4, 5, 6].map((d) => [d, dayName(d, lang)]))}</div>
      <input maxLength={200} className="input" placeholder={t('shopAddress')} aria-label={t('shopAddress')} value={f.shopAddress} onChange={(e) => set('shopAddress', e.target.value)} />
      <p>{t('shopSpot')}</p>
      <MapView center={f.shopLocation} showRadius={false} onPick={(p) => set('shopLocation', p)} />
      <button type="button" className="btn btn-muted" onClick={() => navigator.geolocation?.getCurrentPosition((p) => set('shopLocation', { lat: p.coords.latitude, lng: p.coords.longitude }))}>{t('useLocation')}</button>
      {msg && <p role="status" className={msg.ok ? 'text-brand-600' : 'error'}>{msg.text}</p>}
      <button disabled={busy} className="btn btn-primary w-full">{profile ? t('save') : t('create')}</button>
    </form>
  );
}
