import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import StatusBadge from '../components/StatusBadge';
import TopBar from '../components/TopBar';

const LIVE = ['accepted', 'on_the_way', 'arrived', 'in_progress'];
const NEXT_STEP = { accepted: ['on_the_way', 'Nikal gaya (On the way)'], on_the_way: ['arrived', 'Pahunch gaya'], arrived: ['in_progress', 'Service shuru'], in_progress: ['completed', 'Service complete'] };
const btn = 'rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60';

export default function BookingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const isMech = user.role === 'mechanic';
  const [b, setB] = useState(null);
  const [mech, setMech] = useState(null);
  const [err, setErr] = useState('');
  const [shareErr, setShareErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const live = !!b && LIVE.includes(b.status);

  const load = useCallback(async () => {
    try { const r = await api.get(`/bookings/${id}`); setB(r.data.data.booking); setErr(''); } catch (e) { setErr(errMsg(e)); }
  }, [id]);
  useEffect(() => {
    load();
    const s = getSocket();
    const onUpdate = (p) => { if (p.id === id) load(); };
    s.on('booking:update', onUpdate);
    return () => { s.off('booking:update', onUpdate); };
  }, [id, load]);

  // Join the private booking room + receive the mechanic's live location (only while the booking is live)
  useEffect(() => {
    if (!live) return undefined;
    const s = getSocket();
    const join = () => s.emit('booking:join', id);
    join(); s.on('connect', join);
    const onLoc = (p) => { if (p.bookingId === id) setMech({ lat: p.lat, lng: p.lng, at: p.at }); };
    s.on('mechanic:location', onLoc);
    api.get(`/bookings/${id}/tracking`).then((r) => { if (r.data.data.mechanicLocation) setMech(r.data.data.mechanicLocation); }).catch(() => {});
    return () => { s.off('connect', join); s.off('mechanic:location', onLoc); };
  }, [live, id]);

  // Mechanic: share REAL device GPS while the job is live
  useEffect(() => {
    if (!live || !isMech) return undefined;
    if (!navigator.geolocation) { setShareErr('Is browser me GPS support nahi hai.'); return undefined; }
    let last = 0;
    const w = navigator.geolocation.watchPosition((p) => {
      const now = Date.now(); if (now - last < 3000) return; last = now;
      const loc = { lat: p.coords.latitude, lng: p.coords.longitude };
      setMech(loc); setShareErr('');
      getSocket().emit('mechanic:location', { bookingId: id, ...loc });
    }, () => setShareErr('Location permission do, tabhi customer aapko track kar payega.'), { enableHighAccuracy: true });
    return () => navigator.geolocation.clearWatch(w);
  }, [live, isMech, id]);

  const act = async (fn) => { setBusy(true); setErr(''); try { await fn(); await load(); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); setConfirmCancel(false); } };
  if (!b) return <main className="mx-auto max-w-2xl space-y-4 p-4"><TopBar title="Booking" />{err ? <p role="alert" className="text-red-500">{err}</p> : <p>Loading…</p>}</main>;
  const other = isMech ? b.customer : b.mechanic;
  const canCancel = ['pending', 'accepted', 'on_the_way', 'arrived'].includes(b.status) && (!isMech || b.status !== 'pending');
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <TopBar title="Booking details" />
      <div className="flex items-center justify-between"><StatusBadge status={b.status} /><span className="text-xs text-slate-500">{new Date(b.createdAt).toLocaleString()}</span></div>
      <section className="space-y-1 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-700 dark:bg-slate-800">
        <p><b>{isMech ? 'Customer' : 'Mechanic'}:</b> {other?.name}{b.businessName && !isMech ? ` (${b.businessName})` : ''}</p>
        {other?.phone && <p><b>Phone:</b> <a className="underline" href={`tel:${other.phone}`}>{other.phone}</a></p>}
        <p><b>Problem:</b> {b.issue}</p>
        {isMech && b.status === 'pending' && <p className="text-xs text-amber-600">Exact location accept karne ke baad dikhegi.</p>}
        {isMech && live && <a className="inline-block underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${b.location.lat},${b.location.lng}`}>Navigate in Google Maps</a>}
      </section>
      {err && <p role="alert" className="text-sm text-red-500">{err}</p>}
      {shareErr && <p role="alert" className="text-sm text-red-500">{shareErr}</p>}
      {live && !isMech && !mech && <p className="text-sm">Mechanic ki live location ka intezar…</p>}
      {live && mech?.at && <p className="text-xs text-slate-500">Last update: {new Date(mech.at).toLocaleTimeString()}</p>}
      <MapView center={b.location} mechanics={[]} live={live ? mech : null} showRadius={false} />
      <div className="flex flex-wrap gap-2">
        {isMech && b.status === 'pending' && (<>
          <button disabled={busy} onClick={() => act(() => api.post(`/requests/${id}/accept`))} className={`${btn} bg-green-600`}>Accept</button>
          <button disabled={busy} onClick={() => act(() => api.post(`/requests/${id}/reject`))} className={`${btn} bg-slate-600`}>Reject</button></>)}
        {isMech && NEXT_STEP[b.status] && <button disabled={busy} onClick={() => act(() => api.patch(`/bookings/${id}/status`, { status: NEXT_STEP[b.status][0] }))} className={`${btn} bg-orange-600`}>{NEXT_STEP[b.status][1]}</button>}
        {canCancel && !confirmCancel && <button onClick={() => setConfirmCancel(true)} className="rounded-lg border border-red-500 px-4 py-2 text-sm text-red-600">Cancel booking</button>}
        {confirmCancel && (<span className="flex items-center gap-2 text-sm">Pakka cancel karna hai?
          <button disabled={busy} onClick={() => act(() => api.post(`/requests/${id}/cancel`))} className={`${btn} bg-red-600`}>Haan, cancel</button>
          <button onClick={() => setConfirmCancel(false)} className="rounded-lg border px-3 py-2">Nahi</button></span>)}
      </div>
      {b.status === 'completed' && <p className="text-sm">Service complete ho gayi. (Payment aur review Phase 7 me aayenge.)</p>}
    </main>
  );
}
