import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocateFixed } from 'lucide-react';
import api, { errMsg } from '../services/api';
import useGeolocation from '../hooks/useGeolocation';
import useDebounce from '../hooks/useDebounce';
import MapView from '../components/MapView';
import LocationSearch from '../components/LocationSearch';
import ProviderCard from '../components/ProviderCard';
import TopBar from '../components/TopBar';
import { useLang } from '../i18n';
import { catName } from '../i18n';

const VEHICLES = ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'];
const sel = 'input !w-auto';

export default function FindHelp() {
  const { t } = useLang();
  const nav = useNavigate();
  const [pos, setPos] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [radius, setRadius] = useState(2);
  const [category, setCategory] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [categories, setCategories] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState('map');
  const [target, setTarget] = useState(null);
  const [issue, setIssue] = useState('');
  const [sending, setSending] = useState(false);
  const [reqError, setReqError] = useState('');
  const { locate, loading: locating, error: gpsError } = useGeolocation();
  const dRadius = useDebounce(radius, 400);

  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.data.categories)).catch(() => {}); }, []);
  useEffect(() => {
    if (!pos) return undefined;
    let off = false;
    setLoading(true); setError('');
    api.get('/mechanics/nearby', { params: { lat: pos.lat, lng: pos.lng, radiusKm: dRadius, category: category || undefined, vehicleType: vehicleType || undefined } })
      .then((r) => { if (!off) setResults(r.data.data.mechanics); })
      .catch((e) => { if (!off) { setResults([]); setError(errMsg(e)); } })
      .finally(() => { if (!off) setLoading(false); });
    return () => { off = true; };
  }, [pos, dRadius, category, vehicleType]);

  const choose = (p, acc = null) => { setPos(p); setAccuracy(acc); };
  const catNames = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  const sendRequest = async (e) => {
    e.preventDefault(); setSending(true); setReqError('');
    try {
      const { data } = await api.post('/requests', { mechanicId: target.id, issue, lat: pos.lat, lng: pos.lng, category: category || undefined });
      nav(`/booking/${data.data.booking.id}`);
    } catch (err) { setReqError(errMsg(err)); } finally { setSending(false); }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4">
      <TopBar title={t('findRoadside')} />
      <div className="flex flex-wrap items-start gap-2">
        <button onClick={() => locate(choose)} disabled={locating} className="btn btn-primary">
          <LocateFixed size={16} />{locating ? t('locating') : t('useLocation')}</button>
        <LocationSearch onSelect={(p) => choose(p)} />
      </div>
      {gpsError && <p role="alert" className="text-sm text-red-600">{t(gpsError)}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {pos ? t('selected', { pos: `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}${accuracy ? ` (±${Math.round(accuracy)} m)` : ''}` }) : t('choosePrompt')}</p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">{t('radius')}: <b>{radius} km</b>
          <input className="accent-brand-600" type="range" min="2" max="5" step="0.5" value={radius} onChange={(e) => setRadius(Number(e.target.value))} /></label>
        <select className={sel} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Service category">
          <option value="">{t('allServices')}</option>{categories.map((c) => <option key={c._id} value={c.slug}>{catName(c.slug, c.name)}</option>)}</select>
        <select className={sel} value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} aria-label="Vehicle type">
          <option value="">{t('anyVehicle')}</option>{VEHICLES.map((v) => <option key={v} value={v}>{t(`veh.${v}`)}</option>)}</select>
      </div>

      {target && (
        <form onSubmit={sendRequest} className="card space-y-2 !border-brand-500">
          <p className="text-sm font-semibold">{t('requestTo', { name: target.businessName, km: target.distanceKm })}</p>
          <textarea required minLength={5} maxLength={500} value={issue} onChange={(e) => setIssue(e.target.value)} placeholder={t('issuePlaceholder')}
            className="input" rows={3} />
          {reqError && <p role="alert" className="text-sm text-red-600">{reqError}</p>}
          <div className="flex gap-2">
            <button disabled={sending} className="btn btn-primary">{sending ? t('sending') : t('send')}</button>
            <button type="button" onClick={() => { setTarget(null); setReqError(''); }} className="btn btn-muted">{t('cancel')}</button>
          </div>
        </form>
      )}

      <div className="flex gap-2 md:hidden">
        {['map', 'list'].map((v) => (
          <button key={v} onClick={() => setView(v)} className={`flex-1 rounded-lg border py-2 text-sm ${view === v ? 'bg-brand-600 text-white' : 'border-slate-300 dark:border-slate-600'}`}>
            {v === 'map' ? t('map') : `${t('list')} (${results.length})`}</button>))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={view === 'map' ? 'block' : 'hidden md:block'}>
          <MapView center={pos} radiusKm={radius} mechanics={results} onPick={(p) => choose(p)} visible={view === 'map'} />
        </div>
        <div className={`space-y-3 ${view === 'list' ? 'block' : 'hidden md:block'}`}>
          {!pos && <p className="empty">{t('setLocationFirst')}</p>}
          {loading && <p className="text-sm">{t('searching')}</p>}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {pos && !loading && !error && results.length === 0 && <p className="empty">{t('noneNearby', { km: radius })}</p>}
          {results.map((m) => <ProviderCard key={m.id} m={m} catNames={catNames} onRequest={(x) => { setTarget(x); setIssue(''); }} />)}
        </div>
      </div>
    </main>
  );
}
