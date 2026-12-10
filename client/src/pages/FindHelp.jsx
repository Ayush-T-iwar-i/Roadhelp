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

const VEHICLES = ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'];
const sel = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800';

export default function FindHelp() {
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
      <TopBar title="Find Roadside Assistance" />
      <div className="flex flex-wrap items-start gap-2">
        <button onClick={() => locate(choose)} disabled={locating} className="flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          <LocateFixed size={16} />{locating ? 'Locating…' : 'Use my location'}</button>
        <LocationSearch onSelect={(p) => choose(p)} />
      </div>
      {gpsError && <p role="alert" className="text-sm text-red-500">{gpsError}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {pos ? `Selected: ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}${accuracy ? ` (±${Math.round(accuracy)} m)` : ''} — map par click karke badal sakte ho` : 'GPS button dabao, jagah search karo, ya map par click karke apni jagah chuno.'}</p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">Radius: <b>{radius} km</b>
          <input type="range" min="2" max="5" step="0.5" value={radius} onChange={(e) => setRadius(Number(e.target.value))} /></label>
        <select className={sel} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Service category">
          <option value="">All services</option>{categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}</select>
        <select className={sel} value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} aria-label="Vehicle type">
          <option value="">Any vehicle</option>{VEHICLES.map((v) => <option key={v} value={v}>{v}</option>)}</select>
      </div>

      {target && (
        <form onSubmit={sendRequest} className="space-y-2 rounded-xl border border-orange-300 bg-white p-4 dark:bg-slate-800">
          <p className="text-sm font-semibold">Request to {target.businessName} ({target.distanceKm} km)</p>
          <textarea required minLength={5} maxLength={500} value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="Gaadi me kya problem hai? (e.g. puncture, start nahi ho rahi)"
            className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm dark:border-slate-600 dark:bg-slate-900" rows={3} />
          {reqError && <p role="alert" className="text-sm text-red-500">{reqError}</p>}
          <div className="flex gap-2">
            <button disabled={sending} className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{sending ? 'Sending…' : 'Send request'}</button>
            <button type="button" onClick={() => { setTarget(null); setReqError(''); }} className="rounded-lg border px-4 py-2 text-sm dark:border-slate-600">Cancel</button>
          </div>
        </form>
      )}

      <div className="flex gap-2 md:hidden">
        {['map', 'list'].map((v) => (
          <button key={v} onClick={() => setView(v)} className={`flex-1 rounded-lg border py-2 text-sm ${view === v ? 'bg-orange-600 text-white' : 'dark:border-slate-600'}`}>
            {v === 'map' ? 'Map' : `List (${results.length})`}</button>))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={view === 'map' ? 'block' : 'hidden md:block'}>
          <MapView center={pos} radiusKm={radius} mechanics={results} onPick={(p) => choose(p)} visible={view === 'map'} />
        </div>
        <div className={`space-y-3 ${view === 'list' ? 'block' : 'hidden md:block'}`}>
          {!pos && <p className="rounded-xl border border-dashed p-6 text-center text-sm">Pehle apni location set karo.</p>}
          {loading && <p className="text-sm">Searching…</p>}
          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
          {pos && !loading && !error && results.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm">{radius} km me abhi koi verified mechanic online nahi hai. Radius badhao ya filter hatao.</p>}
          {results.map((m) => <ProviderCard key={m.id} m={m} catNames={catNames} onRequest={(x) => { setTarget(x); setIssue(''); }} />)}
        </div>
      </div>
    </main>
  );
}
