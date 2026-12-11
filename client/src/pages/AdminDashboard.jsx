import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
import StatusBadge from '../components/StatusBadge';
import ShopInfo from '../components/mechanic/ShopInfo';
import useDebounce from '../hooks/useDebounce';
import { useLang, catName } from '../i18n';

const STATUSES = ['pending', 'accepted', 'on_the_way', 'arrived', 'in_progress', 'completed', 'cancelled', 'rejected', 'expired'];

// Loads a URL and offers run() for actions that should reload it afterwards.
function useData(url, params) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const key = JSON.stringify(params);
  const load = useCallback(() => api.get(url, { params: JSON.parse(key || '{}') }).then((r) => { setData(r.data.data); setError(''); }).catch((e) => setError(errMsg(e))), [url, key]);
  useEffect(() => { load(); }, [load]);
  const run = async (fn) => { try { await fn(); await load(); } catch (e) { setError(errMsg(e)); } };
  return { data, run, error: error && <p role="alert" className="error">{error}</p> };
}

function Pager({ data, page, setPage }) {
  const { t } = useLang();
  if (!data || data.total <= 20) return null;
  return (
    <div className="flex items-center justify-between text-sm">
      <button disabled={page === 1} onClick={() => setPage(page - 1)} className="btn btn-muted">{t('prev')}</button>
      <span>{page} / {Math.ceil(data.total / 20)}</span>
      <button disabled={page * 20 >= data.total} onClick={() => setPage(page + 1)} className="btn btn-muted">{t('next')}</button>
    </div>
  );
}

function Overview() {
  const { t } = useLang();
  const { data, error } = useData('/admin/stats');
  if (!data) return error || <p>{t('loading')}</p>;
  const cards = [['role.customer', data.roles.customer || 0], ['role.mechanic', data.roles.mechanic || 0], ['onlineNow', data.online], ['pendingVerify', data.pendingVerify], ['collected', `₹${data.collected}`]];
  const max = Math.max(1, ...STATUSES.map((s) => data.statuses[s] || 0));
  return (
    <>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">{cards.map(([k, v]) => <div key={k} className="card !p-3"><p className="text-xs text-slate-500">{t(k)}</p><p className="text-2xl font-bold">{v}</p></div>)}</div>
      <section className="card space-y-2">
        <h2 className="font-semibold">{t('bookings')}</h2>
        {STATUSES.map((s) => (
          <div key={s} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-2 text-xs">
            <span className="truncate">{t(`st.${s}`)}</span>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${((data.statuses[s] || 0) / max) * 100}%` }} /></div>
            <b className="text-right">{data.statuses[s] || 0}</b>
          </div>
        ))}
      </section>
    </>
  );
}

function Mechanics() {
  const { t } = useLang();
  const [filter, setFilter] = useState('false');
  const [page, setPage] = useState(1);
  const { data, run, error } = useData('/admin/mechanics', { page, ...(filter && { isVerified: filter }) });
  return (
    <>
      <select aria-label={t('verification')} className="input !w-auto" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
        <option value="false">{t('pending')}</option><option value="true">{t('verified')}</option><option value="">{t('all')}</option></select>
      {error}
      {data && !data.items.length && <p className="empty">{t('noMechanics')}</p>}
      {data?.items.map((m) => (
        <div key={m._id} className="card flex flex-wrap items-start justify-between gap-2 text-sm">
          <div className="min-w-0 space-y-1">
            <b>{m.businessName}</b>
            <p>{m.user?.name} · {m.user?.email} · {m.user?.phone}</p>
            <p className="text-xs text-slate-500">{m.categories.map((c) => catName(c)).join(', ') || t('noCategories')}</p>
            <ShopInfo mechanic={{ ...m, id: m._id }} />
          </div>
          <button onClick={() => run(() => api.patch(`/admin/mechanics/${m._id}/verify`, { isVerified: !m.isVerified }))} className={`btn ${m.isVerified ? 'btn-muted' : 'btn-primary'}`}>{m.isVerified ? t('unverify') : t('verify')}</button>
        </div>
      ))}
      <Pager data={data} page={page} setPage={setPage} />
    </>
  );
}

function Users() {
  const { t } = useLang();
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounce(q, 400);
  const { data, run, error } = useData('/admin/users', { page, ...(dq.trim() && { q: dq.trim() }) });
  const canChange = (u) => u._id !== me._id && (!['admin', 'super_admin'].includes(u.role) || me.role === 'super_admin');
  return (
    <>
      <input className="input" placeholder={t('search')} aria-label={t('search')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      {error}
      {data?.items.map((u) => (
        <div key={u._id} className="card flex flex-wrap items-center justify-between gap-2 !p-3 text-sm">
          <div className="min-w-0"><b>{u.name}</b> <span className="text-xs text-slate-500">{t(`role.${u.role}`)}</span>
            {u.status === 'suspended' && <span className="ml-2 rounded-full bg-red-100 px-2 text-xs text-red-700">{t('suspended')}</span>}
            <p className="break-all text-xs text-slate-500">{u.email} {u.phone}</p></div>
          {canChange(u) && <button onClick={() => run(() => api.patch(`/admin/users/${u._id}/status`, { status: u.status === 'active' ? 'suspended' : 'active' }))}
            className={`btn !py-1 ${u.status === 'active' ? 'border border-red-500 text-red-600' : 'btn-primary'}`}>{u.status === 'active' ? t('suspend') : t('restore')}</button>}
        </div>
      ))}
      <Pager data={data} page={page} setPage={setPage} />
    </>
  );
}

function Bookings() {
  const { t } = useLang();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error } = useData('/admin/bookings', { page, ...(status && { status }) });
  return (
    <>
      <select aria-label={t('status')} className="input !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
        <option value="">{t('all')}</option>{STATUSES.map((s) => <option key={s} value={s}>{t(`st.${s}`)}</option>)}</select>
      {error}
      {data && !data.items.length && <p className="empty">{t('noBookings')}</p>}
      {data?.items.map((b) => (
        <div key={b.id} className="card !p-3 text-sm">
          <div className="flex justify-between gap-2"><b>{b.customer} → {b.shop}</b><StatusBadge status={b.status} /></div>
          <p>{b.issue}</p>
          <p className="text-xs text-slate-500">{new Date(b.createdAt).toLocaleString()}{b.amount != null && ` · ₹${b.amount}`}{b.rating && ` · ★ ${b.rating}`}</p>
        </div>
      ))}
      <Pager data={data} page={page} setPage={setPage} />
    </>
  );
}

function Services() {
  const { t } = useLang();
  const [name, setName] = useState('');
  const { data, run, error } = useData('/admin/categories');
  const add = (e) => { e.preventDefault(); run(async () => { await api.post('/categories', { name: name.trim(), order: data.items.length + 1 }); setName(''); }); };
  return (
    <>
      <form onSubmit={add} className="flex gap-2"><input required minLength={2} maxLength={60} className="input" placeholder={t('serviceName')} aria-label={t('serviceName')} value={name} onChange={(e) => setName(e.target.value)} />
        <button disabled={!data} className="btn btn-primary">{t('add')}</button></form>
      {error}
      {data?.items.map((c) => (
        <div key={c._id} className="card flex items-center justify-between gap-2 !p-3 text-sm">
          <b className={c.isActive ? '' : 'text-slate-400 line-through'}>{catName(c.slug, c.name)}</b>
          {/* The slug stays the same, so mechanics who chose this service keep it. */}
          <button onClick={() => run(() => api.patch(`/categories/${c._id}`, { isActive: !c.isActive }))} className="btn btn-muted !py-1">{c.isActive ? t('disable') : t('enable')}</button>
        </div>
      ))}
    </>
  );
}

function Activity() {
  const [page, setPage] = useState(1);
  const { data, error } = useData('/admin/audit', { page });
  return (
    <>
      {error}
      {data?.items.map((a) => <div key={a._id} className="card flex flex-wrap justify-between gap-2 !p-3 text-sm"><span><b>{a.actor?.name}</b> · <code>{a.action}</code></span><span className="text-xs text-slate-500">{new Date(a.createdAt).toLocaleString()}</span></div>)}
      <Pager data={data} page={page} setPage={setPage} />
    </>
  );
}

const TABS = [['overview', Overview], ['verification', Mechanics], ['users', Users], ['bookings', Bookings], ['services', Services], ['activity', Activity]];

export default function AdminDashboard() {
  const { t } = useLang();
  const [tab, setTab] = useState('overview');
  const View = TABS.find(([k]) => k === tab)[1];
  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      <TopBar title={t('role.admin')} />
      <div className="flex flex-wrap gap-2">{TABS.map(([k]) => <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`btn ${tab === k ? 'btn-primary' : 'btn-muted'}`}>{t(k)}</button>)}</div>
      <View />
    </main>
  );
}
