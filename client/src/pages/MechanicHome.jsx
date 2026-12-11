import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
import Overview from '../components/mechanic/Overview';
import ProfileForm from '../components/mechanic/ProfileForm';
import Photos from '../components/mechanic/Photos';
import Account from '../components/mechanic/Account';
import { useLang } from '../i18n';

export default function MechanicHome() {
  const { t } = useLang();
  const { user } = useAuth();
  const [profile, setProfile] = useState(undefined);
  const [photos, setPhotos] = useState({});
  const [tab, setTab] = useState('home');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/mechanics/dashboard').then((r) => setProfile(r.data.data.profile))
      .catch((e) => { if (e.response?.status !== 404) setError(errMsg(e)); setProfile(null); });
    api.get('/mechanics/photos').then((r) => setPhotos(r.data.data)).catch(() => {});
  }, []);

  const setOnline = async () => {
    setError('');
    try {
      const r = await api.patch('/mechanics/availability', { isOnline: !profile.isOnline });
      setProfile(r.data.data.profile);
      if (r.data.data.profile.isOnline) {
        navigator.geolocation?.getCurrentPosition(
          (p) => api.patch('/mechanics/location', { lat: p.coords.latitude, lng: p.coords.longitude }).catch((e) => setError(errMsg(e))),
          () => setError(t('gpsDenied')), { enableHighAccuracy: true, timeout: 10000 });
      }
    } catch (e) { setError(errMsg(e)); }
  };

  if (profile === undefined) return <main className="p-6">{t('loading')}</main>;
  const checks = profile ? [profile.businessName, profile.categories?.length, profile.vehicleTypes?.length, profile.baseCharge > 0, user.phone,
    profile.hours?.open, profile.shopAddress, profile.shopLocation?.lat, photos.selfie, photos.shop] : [];
  const percent = checks.length ? Math.round((checks.filter(Boolean).length / checks.length) * 100) : 0;

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <TopBar title={t('hello', { name: user.name })} />
      {error && <p role="alert" className="error">{error}</p>}
      {!profile ? <><h2 className="font-semibold">{t('createProfile')}</h2><ProfileForm onSaved={(p) => { setProfile(p); setTab('profile'); }} /></> : (
        <>
          <section className="card flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {photos.selfie && <img src={photos.selfie} alt="" className="size-14 rounded-full object-cover" />}
              <div><h2 className="font-semibold">{profile.businessName}</h2>
                <p className="text-xs">{profile.isVerified ? <span className="text-brand-600">✓ {t('verified')}</span> : <span className="text-amber-600">{t('awaiting')}</span>}</p></div>
            </div>
            <button onClick={setOnline} className={`btn ${profile.isOnline ? 'btn-primary' : 'btn-muted'}`}><span className={`size-2.5 rounded-full ${profile.isOnline ? 'bg-white' : 'bg-slate-400'}`} />{profile.isOnline ? `${t('online')} · ${t('goOffline')}` : t('goOnline')}</button>
          </section>
          {percent < 100 && (
            <section className="card space-y-2">
              <div className="flex items-center justify-between gap-2 text-sm"><b>{t('complete', { n: percent })}</b><button onClick={() => setTab('profile')} className="btn btn-primary !py-1.5">{t('completeNow')}</button></div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${percent}%` }} /></div>
            </section>
          )}
          <div className="flex gap-2">{['home', 'profile', 'account'].map((k) => <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`btn flex-1 ${tab === k ? 'btn-primary' : 'btn-muted'}`}>{t(`tab.${k}`)}</button>)}</div>
          {tab === 'home' && <Overview profile={profile} />}
          {tab === 'profile' && <><Photos photos={photos} onSaved={setPhotos} /><ProfileForm profile={profile} onSaved={setProfile} /></>}
          {tab === 'account' && <Account profile={profile} onSaved={setProfile} />}
        </>
      )}
    </main>
  );
}
