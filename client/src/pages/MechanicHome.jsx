import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import TopBar from '../components/TopBar';
import { useLang } from '../i18n';
import { catName } from '../i18n';
const VEHICLES = ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'];
const inp = 'input';

export default function MechanicHome() {
  const { t } = useLang();
  const [profile, setProfile] = useState(undefined);
  const [categories, setCategories] = useState([]);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [form, setForm] = useState({ businessName: '', baseCharge: 0, categories: [], vehicleTypes: [] });
  const toggle = (k, v) => setForm((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.data.categories)).catch(() => {});
    api.get('/mechanics/dashboard').then((r) => setProfile(r.data.data.profile))
      .catch((e) => { if (e.response?.status === 404) setProfile(null); else { setErr(errMsg(e)); setProfile(null); } });
  }, []);

  const create = async (e) => {
    e.preventDefault(); setErr('');
    try { const r = await api.post('/mechanics/profile', { ...form, baseCharge: Number(form.baseCharge) }); setProfile(r.data.data.profile); } catch (x) { setErr(errMsg(x)); }
  };
  const sendLocation = useCallback(() => {
    if (!navigator.geolocation) { setErr(t('gpsUnsupported')); return; }
    navigator.geolocation.getCurrentPosition(
      async (p) => { try { await api.patch('/mechanics/location', { lat: p.coords.latitude, lng: p.coords.longitude }); setNote(new Date().toLocaleTimeString()); setErr(''); } catch (x) { setErr(errMsg(x)); } },
      () => setErr(t('gpsDenied')), { enableHighAccuracy: true, timeout: 10000 });
  }, [t]);
  const setOnline = async (isOnline) => {
    try { const r = await api.patch('/mechanics/availability', { isOnline }); setProfile(r.data.data.profile); setErr(''); if (isOnline) sendLocation(); } catch (x) { setErr(errMsg(x)); }
  };
  if (profile === undefined) return <main className="p-6">{t('loading')}</main>;
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <TopBar title={t('myShop')} />
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {profile ? (
        <section className="card space-y-3">
          <h2 className="text-lg font-semibold">{profile.businessName}</h2>
          <p className="text-sm">{t('verificationLabel')}: <b className={profile.isVerified ? 'text-green-600' : 'text-amber-600'}>{profile.isVerified ? t('verified') : t('awaiting')}</b></p>
          <p className="text-sm">{t('status')}: <b>{profile.isOnline ? t('online') : t('offline')}</b></p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setOnline(!profile.isOnline)} className={`btn ${profile.isOnline ? 'btn-muted' : 'btn-primary'}`}>{profile.isOnline ? t('goOffline') : t('goOnline')}</button>
            {profile.isOnline && <button onClick={sendLocation} className="btn btn-muted">{t('updateLocation')}</button>}
          </div>
          {note && <p className="text-xs text-slate-500">{t('locationUpdated', { time: note })}</p>}
          {!profile.isVerified && <p className="text-xs text-amber-600">{t('awaiting')}</p>}
          <p className="text-xs text-slate-500">{t('keepOpen')}</p>
        </section>
      ) : (
        <form onSubmit={create} className="card space-y-3">
          <h2 className="font-semibold">{t('createProfile')}</h2>
          <input required minLength={2} className={inp} placeholder={t('businessName')} value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
          <input type="number" min="0" className={inp} placeholder={t('baseCharge')} value={form.baseCharge} onChange={(e) => setForm({ ...form, baseCharge: e.target.value })} />
          <fieldset><legend className="text-sm font-medium">{t('services')}</legend><div className="mt-1 flex flex-wrap gap-2 text-sm">
            {categories.map((c) => <label key={c._id}><input type="checkbox" checked={form.categories.includes(c.slug)} onChange={() => toggle('categories', c.slug)} /> {catName(c.slug, c.name)}</label>)}</div>
            {categories.length === 0 && <p className="text-xs text-amber-600">{t('seedHint')}</p>}</fieldset>
          <fieldset><legend className="text-sm font-medium">{t('vehicles')}</legend><div className="mt-1 flex flex-wrap gap-2 text-sm">
            {VEHICLES.map((v) => <label key={v}><input type="checkbox" checked={form.vehicleTypes.includes(v)} onChange={() => toggle('vehicleTypes', v)} /> {t(`veh.${v}`)}</label>)}</div></fieldset>
          <button className="btn btn-primary w-full">{t('create')}</button>
        </form>
      )}
    </main>
  );
}
