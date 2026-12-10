import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import TopBar from '../components/TopBar';
export default function Bookings() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(() => api.get('/bookings').then((r) => { setItems(r.data.data.items); setErr(''); }).catch((e) => setErr(errMsg(e))).finally(() => setLoading(false)), []);
  useEffect(() => {
    load();
    const s = getSocket(); s.on('booking:update', load);
    return () => { s.off('booking:update', load); };
  }, [load]);
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <TopBar title="My bookings" />
      {loading && <p className="text-sm">Loading…</p>}
      {err && <p role="alert" className="text-sm text-red-500">{err}</p>}
      {!loading && !err && items.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm">Abhi koi booking nahi hai.</p>}
      {items.map((b) => (
        <Link key={b.id} to={`/booking/${b.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between gap-2">
            <b>{user.role === 'mechanic' ? b.customer?.name : b.businessName}</b><StatusBadge status={b.status} />
          </div>
          <p className="mt-1 line-clamp-2 text-sm">{b.issue}</p>
          <p className="mt-1 text-xs text-slate-500">{new Date(b.createdAt).toLocaleString()}</p>
        </Link>
      ))}
    </main>
  );
}
