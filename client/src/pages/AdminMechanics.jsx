import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import TopBar from '../components/TopBar';
export default function AdminMechanics() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('false');
  const [err, setErr] = useState('');
  const load = useCallback(() => api.get('/admin/mechanics', { params: { isVerified: filter || undefined } }).then((r) => { setItems(r.data.data.items); setErr(''); }).catch((e) => setErr(errMsg(e))), [filter]);
  useEffect(() => { load(); }, [load]);
  const verify = async (id, isVerified) => { try { await api.patch(`/admin/mechanics/${id}/verify`, { isVerified }); await load(); } catch (e) { setErr(errMsg(e)); } };
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <TopBar title="Mechanic verification" />
      <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800">
        <option value="false">Pending</option><option value="true">Verified</option><option value="">All</option></select>
      {err && <p role="alert" className="text-sm text-red-500">{err}</p>}
      {items.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm">Koi mechanic nahi mila.</p>}
      {items.map((m) => (
        <div key={m._id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-700 dark:bg-slate-800">
          <div><b>{m.businessName}</b><br />{m.user?.name} · {m.user?.email}<br /><span className="text-xs text-slate-500">{m.categories.join(', ') || 'no categories'}</span></div>
          <button onClick={() => verify(m._id, !m.isVerified)} className={`rounded-lg px-3 py-2 text-white ${m.isVerified ? 'bg-slate-600' : 'bg-green-600'}`}>{m.isVerified ? 'Unverify' : 'Verify'}</button>
        </div>))}
    </main>
  );
}
