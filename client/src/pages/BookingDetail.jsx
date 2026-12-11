import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import StatusBadge from '../components/StatusBadge';
import TopBar from '../components/TopBar';
import Review from '../components/Review';
import Chat from '../components/Chat';
import { useLang } from '../i18n';

const LIVE = ['accepted', 'on_the_way', 'arrived', 'in_progress'];
const NEXT_STEP = { accepted: 'on_the_way', on_the_way: 'arrived', arrived: 'in_progress', in_progress: 'completed' };

export default function BookingDetail() {
  const { t } = useLang();
  const { id } = useParams();
  const { user } = useAuth();
  const isMech = user.role === 'mechanic';
  const [b, setB] = useState(null);
  const [mech, setMech] = useState(null);
  const [err, setErr] = useState('');
  const [shareErr, setShareErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [amount, setAmount] = useState('');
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
    if (!navigator.geolocation) { setShareErr('gpsUnsupported'); return undefined; }
    let last = 0;
    const w = navigator.geolocation.watchPosition((p) => {
      const now = Date.now(); if (now - last < 3000) return; last = now;
      const loc = { lat: p.coords.latitude, lng: p.coords.longitude };
      setMech(loc); setShareErr('');
      getSocket().emit('mechanic:location', { bookingId: id, ...loc });
    }, () => setShareErr('gpsDenied'), { enableHighAccuracy: true });
    return () => navigator.geolocation.clearWatch(w);
  }, [live, isMech, id]);

  const act = async (fn) => { setBusy(true); setErr(''); try { await fn(); await load(); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); setConfirmCancel(false); } };
  if (!b) return <main className="mx-auto max-w-2xl space-y-4 p-4"><TopBar title={t('bookingDetails')} />{err ? <p role="alert" className="text-red-600">{err}</p> : <p>{t('loading')}</p>}</main>;
  const other = isMech ? b.customer : b.mechanic;
  const canCancel = ['pending', 'accepted', 'on_the_way', 'arrived'].includes(b.status) && (!isMech || b.status !== 'pending');
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <TopBar title={t('bookingDetails')} />
      <div className="flex items-center justify-between"><StatusBadge status={b.status} /><span className="text-xs text-slate-500">{new Date(b.createdAt).toLocaleString()}</span></div>
      <section className="card space-y-1 text-sm">
        <p><b>{t(isMech ? 'role.customer' : 'role.mechanic')}:</b> {other?.name}{b.businessName && !isMech ? ` (${b.businessName})` : ''}</p>
        {other?.phone && <p><b>{t('phone')}:</b> <a className="underline" href={`tel:${other.phone}`}>{other.phone}</a></p>}
        <p><b>{t('problem')}:</b> {b.issue}</p>
        {b.address && <p className="text-slate-500">{b.address}</p>}
        {b.amount != null && <p><b>{t('amount')}:</b> ₹{b.amount}</p>}
        {b.vehicle && <p><b>{t(`veh.${b.vehicle.type}`)}:</b> {b.vehicle.manufacturer} {b.vehicle.model} {b.vehicle.registrationNumber || ''}</p>}
        {isMech && b.status === 'pending' && <p className="text-xs text-amber-600">{t('exactAfterAccept')}</p>}
        {isMech && live && <a className="link inline-block" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${b.location.lat},${b.location.lng}`}>{t('navigate')}</a>}
      </section>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {shareErr && <p role="alert" className="text-sm text-red-600">{t(shareErr)}</p>}
      {live && !isMech && !mech && <p className="text-sm">{t('waitingLive')}</p>}
      {live && mech?.at && <p className="text-xs text-slate-500">{t('lastUpdate', { time: new Date(mech.at).toLocaleTimeString() })}</p>}
      <Chat bookingId={id} live={live} />
      <MapView center={b.location} mechanics={[]} live={live ? mech : null} showRadius={false} />
      <div className="flex flex-wrap gap-2">
        {isMech && b.status === 'pending' && (<>
          <button disabled={busy} onClick={() => act(() => api.post(`/requests/${id}/accept`))} className="btn btn-primary">{t('accept')}</button>
          <button disabled={busy} onClick={() => act(() => api.post(`/requests/${id}/reject`))} className="btn btn-muted">{t('reject')}</button></>)}
        {isMech && b.status === 'in_progress' && <input type="number" min="0" max="100000" className="input !w-40" placeholder={t('amount')} aria-label={t('amount')} value={amount} onChange={(e) => setAmount(e.target.value)} />}
        {isMech && NEXT_STEP[b.status] && <button disabled={busy || (b.status === 'in_progress' && amount === '')} onClick={() => act(() => api.patch(`/bookings/${id}/status`, { status: NEXT_STEP[b.status], ...(b.status === 'in_progress' && { amount: Number(amount) }) }))} className="btn btn-primary">{t(`step.${NEXT_STEP[b.status]}`)}</button>}
        {canCancel && !confirmCancel && <button onClick={() => setConfirmCancel(true)} className="btn border border-red-500 text-red-600">{t('cancelBooking')}</button>}
        {confirmCancel && (<span className="flex items-center gap-2 text-sm">{t('confirmCancel')}
          <button disabled={busy} onClick={() => act(() => api.post(`/requests/${id}/cancel`))} className="btn btn-danger">{t('yesCancel')}</button>
          <button onClick={() => setConfirmCancel(false)} className="btn btn-muted">{t('no')}</button></span>)}
      </div>
      {b.status === 'completed' && <Review booking={b} canReview={!isMech} onSaved={load} />}
    </main>
  );
}
