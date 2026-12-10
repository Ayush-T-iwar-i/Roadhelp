import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import TopBar from '../components/TopBar';
const VEHICLES = ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'];
const inp = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800';

export default function MechanicHome() {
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
    if (!navigator.geolocation) { setErr('Is browser me GPS support nahi hai.'); return; }
    navigator.geolocation.getCurrentPosition(
      async (p) => { try { await api.patch('/mechanics/location', { lat: p.coords.latitude, lng: p.coords.longitude }); setNote(`Location updated: ${new Date().toLocaleTimeString()}`); setErr(''); } catch (x) { setErr(errMsg(x)); } },
      () => setErr('Location permission do, tabhi customers ko aap dikhoge.'), { enableHighAccuracy: true, timeout: 10000 });
  }, []);
  const setOnline = async (isOnline) => {
    try { const r = await api.patch('/mechanics/availability', { isOnline }); setProfile(r.data.data.profile); setErr(''); if (isOnline) sendLocation(); } catch (x) { setErr(errMsg(x)); }
  };
  // While online, refresh location every 60 s (customers only see providers whose location is under 5 minutes old)
  useEffect(() => {
    if (!profile?.isOnline) return undefined;
    const t = setInterval(sendLocation, 60000);
    return () => clearInterval(t);
  }, [profile?.isOnline, sendLocation]);

  if (profile === undefined) return <main className="p-6">Loading…</main>;
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <TopBar title="My shop" />
      {err && <p role="alert" className="text-sm text-red-500">{err}</p>}
      {profile ? (
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <h2 className="text-lg font-semibold">{profile.businessName}</h2>
          <p className="text-sm">Verification: <b className={profile.isVerified ? 'text-green-600' : 'text-amber-600'}>{profile.isVerified ? 'Verified' : 'Pending admin approval'}</b></p>
          <p className="text-sm">Status: <b>{profile.isOnline ? 'Online' : 'Offline'}</b></p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setOnline(!profile.isOnline)} className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${profile.isOnline ? 'bg-slate-600' : 'bg-green-600'}`}>{profile.isOnline ? 'Go offline' : 'Go online'}</button>
            {profile.isOnline && <button onClick={sendLocation} className="rounded-lg border px-4 py-2 text-sm dark:border-slate-600">Update my location now</button>}
          </div>
          {note && <p className="text-xs text-slate-500">{note}</p>}
          {!profile.isVerified && <p className="text-xs text-amber-600">Admin verify karega tabhi customers ko aap dikhoge.</p>}
          <p className="text-xs text-slate-500">Is page ko khula rakho jab tak online ho — location har 60 sec me update hoti hai.</p>
        </section>
      ) : (
        <form onSubmit={create} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <h2 className="font-semibold">Apni shop ka profile banao</h2>
          <input required minLength={2} className={inp} placeholder="Business name" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
          <input type="number" min="0" className={inp} placeholder="Base charge (₹)" value={form.baseCharge} onChange={(e) => setForm({ ...form, baseCharge: e.target.value })} />
          <fieldset><legend className="text-sm font-medium">Services</legend><div className="mt-1 flex flex-wrap gap-2 text-sm">
            {categories.map((c) => <label key={c._id}><input type="checkbox" checked={form.categories.includes(c.slug)} onChange={() => toggle('categories', c.slug)} /> {c.name}</label>)}</div>
            {categories.length === 0 && <p className="text-xs text-amber-600">Categories nahi mili — server par `npm run seed` chalao.</p>}</fieldset>
          <fieldset><legend className="text-sm font-medium">Vehicles</legend><div className="mt-1 flex flex-wrap gap-2 text-sm">
            {VEHICLES.map((v) => <label key={v}><input type="checkbox" checked={form.vehicleTypes.includes(v)} onChange={() => toggle('vehicleTypes', v)} /> {v}</label>)}</div></fieldset>
          <button className="w-full rounded-lg bg-orange-600 py-2 font-semibold text-white">Create profile</button>
        </form>
      )}
    </main>
  );
}
