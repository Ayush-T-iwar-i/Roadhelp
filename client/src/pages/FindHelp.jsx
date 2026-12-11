import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LocateFixed, Sparkles, Share2, Phone, Heart, Star, Clock, RefreshCw, AlertTriangle } from 'lucide-react';
import api, { errMsg } from '../services/api';
import useGeolocation from '../hooks/useGeolocation';
import useDebounce from '../hooks/useDebounce';
import MapView from '../components/MapView';
import LocationSearch from '../components/LocationSearch';
import TopBar from '../components/TopBar';
import VoiceButton from '../components/find/VoiceButton';
import RequestSheet from '../components/find/RequestSheet';
import ShopInfo from '../components/mechanic/ShopInfo';
import { PROBLEMS, diagnose, rank, etaMin } from '../utils/assist';
import { useLang, catName } from '../i18n';

const VEHICLES = ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'];
const ACTIVE = ['pending', 'accepted', 'on_the_way', 'arrived', 'in_progress'];
const SORTS = { best: null, nearest: (a, b) => a.distanceKm - b.distanceKm, rating: (a, b) => b.ratingAvg - a.ratingAvg, price: (a, b) => a.baseCharge - b.baseCharge };
const readFavs = () => { try { return JSON.parse(localStorage.getItem('rr_favs')) || []; } catch { return []; } };

export default function FindHelp() {
  const { t, lang } = useLang();
  const [params] = useSearchParams();
  const [pos, setPos] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [address, setAddress] = useState('');
  const [text, setText] = useState('');
  const [picked, setPicked] = useState(() => PROBLEMS.find((p) => p.slug === params.get('category'))?.id || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [vehicleType, setVehicleType] = useState('');
  const [radius, setRadius] = useState(3);
  const [sort, setSort] = useState('best');
  const [favOnly, setFavOnly] = useState(false);
  const [favs, setFavs] = useState(readFavs);
  const [categories, setCategories] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState('list');
  const [selected, setSelected] = useState(null);
  const [target, setTarget] = useState(null);
  const [active, setActive] = useState(null);
  const [tick, setTick] = useState(0);
  const { locate, loading: locating, error: gpsError } = useGeolocation();
  const dRadius = useDebounce(radius, 400);

  const found = useMemo(() => diagnose(text), [text]);
  const problem = PROBLEMS.find((p) => p.id === picked) || found.problem;
  const slug = category || problem?.slug || '';
  const choose = useCallback((p, acc = null) => { setPos(p); setAccuracy(acc); setSelected(null); }, []);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.data.categories)).catch(() => {});
    api.get('/bookings', { params: { limit: 1 } }).then((r) => setActive(r.data.data.items.find((b) => ACTIVE.includes(b.status)) || null)).catch(() => {});
    // Locate automatically only if the user already allowed it, so no surprise permission pop-up.
    navigator.permissions?.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted') locate(choose); }).catch(() => {});
    const timer = setInterval(() => { if (!document.hidden) setTick((n) => n + 1); }, 30000);
    return () => clearInterval(timer);
  }, [locate, choose]);

  useEffect(() => {
    if (!pos) return undefined;
    let off = false;
    setAddress('');
    const timer = setTimeout(() => {
      fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=${lang}&lat=${pos.lat}&lon=${pos.lng}`)
        .then((r) => r.json()).then((d) => { if (!off) setAddress(d.display_name || ''); }).catch(() => {});
    }, 800);
    return () => { off = true; clearTimeout(timer); };
  }, [pos, lang]);

  useEffect(() => {
    if (!pos) return undefined;
    let off = false;
    setLoading(true);
    api.get('/mechanics/nearby', { params: { lat: pos.lat, lng: pos.lng, radiusKm: dRadius, category: category || undefined, vehicleType: vehicleType || undefined } })
      .then((r) => { if (!off) { setResults(r.data.data.mechanics); setError(''); } })
      .catch((e) => { if (!off) { setResults([]); setError(errMsg(e)); } })
      .finally(() => { if (!off) setLoading(false); });
    return () => { off = true; };
  }, [pos, dRadius, category, vehicleType, tick]);

  const shown = useMemo(() => {
    let list = rank(results, slug);
    const bestId = list[0]?.id;
    if (favOnly) list = list.filter((m) => favs.includes(m.id));
    if (SORTS[sort]) list = [...list].sort(SORTS[sort]);
    return list.map((m) => ({ ...m, best: m.id === bestId }));
  }, [results, slug, sort, favOnly, favs]);

  const toggleFav = (id) => {
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    setFavs(next);
    try { localStorage.setItem('rr_favs', JSON.stringify(next)); } catch { /* storage blocked */ }
  };
  const shareUrl = pos && `https://wa.me/?text=${encodeURIComponent(`${t('shareText')} https://maps.google.com/?q=${pos.lat},${pos.lng}`)}`;

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4">
      <TopBar title={t('findRoadside')} />
      {active && (
        <div className="card flex flex-wrap items-center justify-between gap-2 !border-amber-400 text-sm">
          {t('err.ACTIVE_BOOKING')}<Link to={`/booking/${active.id}`} className="btn btn-primary">{t('track')}</Link>
        </div>
      )}

      <section className="card space-y-3">
        <h2 className="flex items-center gap-2 font-semibold"><Sparkles size={18} className="text-brand-600" />{t('whatHappened')}</h2>
        <div className="flex gap-2">
          <input className="input" maxLength={500} value={text} onChange={(e) => { setText(e.target.value); setPicked(''); }} placeholder={t('issuePlaceholder')} aria-label={t('whatHappened')} />
          <VoiceButton onText={(v) => { setText(v); setPicked(''); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          {PROBLEMS.map((p) => (
            <button key={p.id} onClick={() => setPicked(picked === p.id ? '' : p.id)} aria-pressed={problem?.id === p.id}
              className={`btn !rounded-full !py-1.5 ${problem?.id === p.id ? 'btn-primary' : 'btn-muted'}`}>{catName(p.slug)}</button>
          ))}
        </div>
        {problem && <p className="rounded-xl bg-brand-50 p-3 text-sm dark:bg-slate-700"><b>{t('safetyTip')}:</b> {t(`tip.${problem.id}`)}</p>}
        {found.danger && (
          <p role="alert" className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <AlertTriangle size={18} />{t('danger')}<a href="tel:112" className="btn btn-danger !py-1"><Phone size={14} />112</a>
          </p>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-start gap-2">
          <button onClick={() => locate(choose)} disabled={locating} className="btn btn-primary"><LocateFixed size={16} />{locating ? t('locating') : t('useLocation')}</button>
          <LocationSearch onSelect={(p) => choose(p)} />
          {pos && <a href={shareUrl} target="_blank" rel="noreferrer" className="btn btn-muted"><Share2 size={16} />{t('shareLocation')}</a>}
        </div>
        {gpsError && <p role="alert" className="error">{t(gpsError)}</p>}
        <p className="text-xs text-slate-500">{pos ? `${address || `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`}${accuracy ? ` (±${Math.round(accuracy)} m)` : ''}` : t('choosePrompt')}</p>
      </section>

      <div className="card flex flex-wrap items-center gap-3 !p-3 text-sm">
        <label className="flex items-center gap-2">{t('radius')}: <b>{radius} km</b><input className="accent-brand-600" type="range" min="2" max="5" step="0.5" value={radius} onChange={(e) => setRadius(Number(e.target.value))} /></label>
        <select className="input !w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t('services')}>
          <option value="">{t('allServices')}</option>{categories.map((c) => <option key={c._id} value={c.slug}>{catName(c.slug, c.name)}</option>)}</select>
        <select className="input !w-auto" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} aria-label={t('vehicles')}>
          <option value="">{t('anyVehicle')}</option>{VEHICLES.map((v) => <option key={v} value={v}>{t(`veh.${v}`)}</option>)}</select>
        <select className="input !w-auto" value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('sortBy')}>
          {Object.keys(SORTS).map((k) => <option key={k} value={k}>{t(`sort.${k}`)}</option>)}</select>
        <button onClick={() => setFavOnly(!favOnly)} aria-pressed={favOnly} className={`btn !py-1.5 ${favOnly ? 'btn-primary' : 'btn-muted'}`}><Heart size={14} />{t('favourites')}</button>
        <button onClick={() => setTick(tick + 1)} disabled={!pos} aria-label={t('refresh')} className="btn btn-muted !p-2"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></button>
      </div>

      <div className="flex gap-2 md:hidden">
        {['list', 'map'].map((v) => <button key={v} onClick={() => setView(v)} className={`btn flex-1 ${view === v ? 'btn-primary' : 'btn-muted'}`}>{t(v)}{v === 'list' ? ` (${shown.length})` : ''}</button>)}
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className={`md:sticky md:top-4 ${view === 'map' ? 'block' : 'hidden md:block'}`}>
          <MapView center={pos} radiusKm={radius} mechanics={shown} selectedId={selected} onSelect={setSelected} onPick={(p) => choose(p)} visible={view === 'map'} />
        </div>
        <div className={`space-y-3 ${view === 'list' ? 'block' : 'hidden md:block'}`}>
          {!pos && <p className="empty">{t('setLocationFirst')}</p>}
          {error && <p role="alert" className="error">{error}</p>}
          {pos && loading && !results.length && [1, 2, 3].map((n) => <div key={n} className="card h-28 animate-pulse" />)}
          {pos && !loading && !error && !shown.length && (
            <div className="empty space-y-2"><p>{t('noneNearby', { km: radius })}</p>
              {radius < 5 && <button onClick={() => setRadius(5)} className="btn btn-primary">{t('searchWider')}</button>}</div>
          )}
          {pos && shown.map((m) => (
            <article key={m.id} onMouseEnter={() => setSelected(m.id)} className={`card space-y-2 ${selected === m.id ? '!border-brand-500' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{m.businessName}</h3>
                  <p className="flex flex-wrap gap-1 text-xs">
                    {m.best && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-white">{t('bestMatch')}</span>}
                    {m.offers && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-brand-700">{catName(slug)}</span>}
                  </p>
                </div>
                <button onClick={() => toggleFav(m.id)} aria-label={t('favourites')} aria-pressed={favs.includes(m.id)} className="cursor-pointer p-1">
                  <Heart size={18} className={favs.includes(m.id) ? 'fill-red-500 text-red-500' : 'text-slate-400'} /></button>
              </div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="flex items-center gap-1"><Star size={14} className="text-amber-500" />{m.ratingCount ? `${m.ratingAvg.toFixed(1)} (${m.ratingCount})` : t('noReviews')}</span>
                <span className="flex items-center gap-1"><Clock size={14} />~{etaMin(m.distanceKm)} min · {m.distanceKm} km</span>
                <b>{t('from', { n: m.baseCharge })}</b>
              </p>
              <p className="text-xs text-slate-500">{m.categories.map((c) => catName(c)).join(' • ') || t('general')}</p>
              <ShopInfo mechanic={m} />
              <button disabled={!!active} onClick={() => setTarget(m)} className="btn btn-primary w-full">{t('requestHelp')}</button>
            </article>
          ))}
        </div>
      </div>
      {target && <RequestSheet mechanic={target} pos={pos} address={address} category={slug} text={text || (problem ? catName(problem.slug) : '')} onClose={() => setTarget(null)} />}
    </main>
  );
}
