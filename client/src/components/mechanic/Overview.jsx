import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Star, Volume2 } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { getSocket } from '../../services/socket';
import { beep } from '../../utils/shop';
import StatusBadge from '../StatusBadge';
import { useLang } from '../../i18n';

const LIVE = ['accepted', 'on_the_way', 'arrived', 'in_progress'];
const dayStart = (ago) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ago); return d; };
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

export default function Overview({ profile }) {
  const { t, lang } = useLang();
  const nav = useNavigate();
  const [incoming, setIncoming] = useState([]);
  const [job, setJob] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    try {
      const [a, b, c] = await Promise.all([api.get('/requests/incoming'), api.get('/bookings', { params: { limit: 20 } }), api.get('/mechanics/stats')]);
      setIncoming(a.data.data.items); setJob(b.data.data.items.find((x) => LIVE.includes(x.status)) || null); setStats(c.data.data); setError('');
    } catch (e) { setError(errMsg(e)); }
  }, []);
  useEffect(() => {
    load();
    const s = getSocket(); s.on('booking:update', load);
    const poll = setInterval(load, 20000), tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { s.off('booking:update', load); clearInterval(poll); clearInterval(tick); };
  }, [load]);

  const waiting = incoming.filter((r) => new Date(r.expiresAt) > now);
  useEffect(() => {
    if (!waiting.length) return undefined;
    const again = setInterval(beep, 5000); // keeps ringing until answered
    return () => clearInterval(again);
  }, [waiting.length]);

  const answer = async (id, action) => {
    setBusy(true); setError('');
    try { await api.post(`/requests/${id}/${action}`); if (action === 'accept') { nav(`/booking/${id}`); return; } await load(); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  const sum = (ago) => stats?.recent.filter((x) => new Date(x.at) >= dayStart(ago)).reduce((n, x) => n + x.amount, 0) ?? 0;
  const bars = [6, 5, 4, 3, 2, 1, 0].map((ago) => {
    const from = dayStart(ago), to = dayStart(ago - 1);
    return { label: from.toLocaleDateString(lang, { weekday: 'short' }), value: stats?.recent.filter((x) => new Date(x.at) >= from && new Date(x.at) < to).reduce((n, x) => n + x.amount, 0) ?? 0 };
  });
  const peak = Math.max(1, ...bars.map((b) => b.value));
  const cards = [['today', `₹${sum(0)}`], ['week', `₹${sum(6)}`], ['month', `₹${sum(29)}`], ['allTime', `₹${stats?.earned ?? 0}`], ['jobs', stats?.jobs ?? 0],
    ['acceptRate', stats?.received ? `${Math.round((stats.accepted / stats.received) * 100)}%` : '–'], ['yourRating', profile.ratingCount ? `★ ${profile.ratingAvg.toFixed(1)} (${profile.ratingCount})` : '–']];

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="error">{error}</p>}
      {job && <div className="card flex flex-wrap items-center justify-between gap-2 !border-brand-500 text-sm"><span><b>{t('activeBooking')}:</b> {job.customer?.name} <StatusBadge status={job.status} /></span><Link to={`/booking/${job.id}`} className="btn btn-primary">{t('details')}</Link></div>}
      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{t('newRequests')} {waiting.length > 0 && <span className="rounded-full bg-red-600 px-2 text-xs text-white">{waiting.length}</span>}</h2>
          <button onClick={() => { beep(); window.Notification?.requestPermission(); }} className="btn btn-muted !py-1.5"><Volume2 size={16} />{t('soundTest')}</button>
        </div>
        {!waiting.length && <p className="empty">{t('noRequests')}</p>}
        {waiting.map((r) => (
          <article key={r.id} className="space-y-2 rounded-xl border-2 border-amber-400 p-3 text-sm">
            <div className="flex justify-between gap-2"><b>{r.customer?.name}</b><span className="text-amber-700">{t('expiresIn', { time: clock(new Date(r.expiresAt) - now) })}</span></div>
            <p>{r.issue}</p>
            {r.vehicle && <p className="text-slate-500">{t(`veh.${r.vehicle.type}`)}: {r.vehicle.manufacturer} {r.vehicle.model}</p>}
            <div className="flex gap-2">
              <button disabled={busy || !!job} onClick={() => answer(r.id, 'accept')} className="btn btn-primary flex-1">{t('accept')}</button>
              <button disabled={busy} onClick={() => answer(r.id, 'reject')} className="btn btn-muted flex-1">{t('reject')}</button>
              <Link to={`/booking/${r.id}`} className="btn btn-muted">{t('details')}</Link>
            </div>
          </article>
        ))}
      </section>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {cards.map(([k, v]) => <div key={k} className="card !p-3"><p className="text-xs text-slate-500">{t(k)}</p><p className="text-xl font-bold">{v}</p></div>)}
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="font-semibold">{t('earnings')} · {t('week')}</h2>
          <div className="mt-3 flex h-40 items-end gap-2">
            {bars.map((b, i) => <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs"><span>{b.value || ''}</span><div className="w-full rounded-t bg-brand-600" style={{ height: `${(b.value / peak) * 70}%`, minHeight: 3 }} /><span className="text-slate-500">{b.label}</span></div>)}
          </div>
        </section>
        <section className="card space-y-2">
          <h2 className="font-semibold">{t('recentReviews')}</h2>
          {!stats?.reviews.length && <p className="empty">{t('noReviews')}</p>}
          {stats?.reviews.map((r) => <div key={r.id} className="text-sm"><p className="flex items-center gap-1"><Star size={14} className="fill-amber-400 text-amber-400" /><b>{r.rating}</b> {r.name}</p>{r.comment && <p className="text-slate-500">{r.comment}</p>}</div>)}
        </section>
      </div>
    </div>
  );
}
