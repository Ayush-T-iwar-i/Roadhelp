import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wrench, BatteryCharging, Fuel, Truck, CircleDot, Zap, Cog, Siren, Phone, MapPin } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
import StatusBadge from '../components/StatusBadge';
import Vehicles from '../components/dashboard/Vehicles';
import Notifications from '../components/dashboard/Notifications';
import Profile from '../components/dashboard/Profile';
import { useLang, catName } from '../i18n';

const SERVICES = [['puncture-repair', CircleDot], ['battery-jump-start', BatteryCharging], ['fuel-assistance', Fuel], ['towing-service', Truck],
  ['engine-repair', Cog], ['vehicle-electrician', Zap], ['general-vehicle-service', Wrench], ['emergency-roadside-assistance', Siren]];
const ACTIVE = ['pending', 'accepted', 'on_the_way', 'arrived', 'in_progress'];
const STEPS = ['pending', 'accepted', 'on_the_way', 'arrived', 'in_progress'];

export default function CustomerDashboard() {
  const { t } = useLang();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const [all, done] = await Promise.all([api.get('/bookings', { params: { limit: 5 } }), api.get('/bookings', { params: { status: 'completed', limit: 1 } })]);
      setData({ items: all.data.data.items, total: all.data.data.total, completed: done.data.data.total });
      setError('');
    } catch (e) { setError(errMsg(e)); }
  }, []);
  useEffect(() => {
    load();
    const s = getSocket(); s.on('booking:update', load);
    return () => { s.off('booking:update', load); };
  }, [load]);

  // A customer has at most one active booking and it is always the newest one.
  const active = data?.items.find((b) => ACTIVE.includes(b.status));

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4">
      <TopBar title={t('hello', { name: user.name })} />
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-600 p-5 text-white">
        <div><p className="text-lg font-semibold">{t('welcomeSub')}</p><p className="text-sm text-brand-100">{t('heroText')}</p></div>
        <div className="flex flex-wrap gap-2">
          <Link to="/find" className="btn bg-white text-brand-700"><MapPin size={16} />{t('getHelpNow')}</Link>
          <a href="tel:112" className="btn btn-danger"><Phone size={16} />{t('emergency')} 112</a>
          <a href="tel:1033" className="btn border border-white/60"><Phone size={16} />1033</a>
        </div>
      </section>
      {error && <p role="alert" className="error">{error}</p>}
      {active && (
        <section className="card space-y-3 !border-brand-500">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{t('activeBooking')}: {active.businessName}</h2><StatusBadge status={active.status} />
          </div>
          <div className="flex gap-1" aria-hidden="true">
            {STEPS.map((s, i) => <span key={s} className={`h-2 flex-1 rounded-full ${i <= STEPS.indexOf(active.status) ? 'bg-brand-600' : 'bg-slate-200 dark:bg-slate-700'}`} />)}
          </div>
          <div className="flex items-center justify-between gap-2"><p className="line-clamp-1 text-sm">{active.issue}</p><Link to={`/booking/${active.id}`} className="btn btn-primary">{t('track')}</Link></div>
        </section>
      )}
      <section className="space-y-2">
        <h2 className="font-semibold">{t('quickServices')}</h2>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {SERVICES.map(([slug, Icon]) => (
            <Link key={slug} to={`/find?category=${slug}`} className="card flex flex-col items-center gap-2 text-center text-sm font-medium hover:border-brand-500">
              <span className="flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-slate-700 dark:text-brand-100"><Icon size={20} /></span>
              {catName(slug)}
            </Link>
          ))}
        </div>
      </section>
      <div className="grid grid-cols-2 gap-2">
        {[['total', data?.total], ['st.completed', data?.completed]].map(([key, value]) => (
          <div key={key} className="card"><p className="text-xs text-slate-500">{t(key)}</p><p className="text-2xl font-bold">{value ?? '–'}</p></div>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <section className="card space-y-2">
            <div className="flex items-center justify-between"><h2 className="font-semibold">{t('recent')}</h2><Link to="/bookings" className="link text-sm">{t('viewAll')}</Link></div>
            {data && !data.items.length && <p className="empty">{t('noBookings')}</p>}
            {data?.items.map((b) => (
              <Link key={b.id} to={`/booking/${b.id}`} className="flex items-center justify-between gap-2 rounded-lg p-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700">
                <span className="min-w-0"><b>{b.businessName}</b><span className="block truncate text-xs text-slate-500">{new Date(b.createdAt).toLocaleDateString()} · {b.issue}</span></span>
                <StatusBadge status={b.status} />
              </Link>
            ))}
          </section>
          <Vehicles />
        </div>
        <div className="space-y-4"><Notifications /><Profile /></div>
      </div>
    </main>
  );
}
