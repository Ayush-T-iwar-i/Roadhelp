import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import TopBar from '../components/TopBar';
import ShopInfo from '../components/mechanic/ShopInfo';
import { useLang } from '../i18n';
import { catName } from '../i18n';
export default function AdminMechanics() {
  const { t } = useLang();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('false');
  const [err, setErr] = useState('');
  const load = useCallback(() => api.get('/admin/mechanics', { params: { isVerified: filter || undefined } }).then((r) => { setItems(r.data.data.items); setErr(''); }).catch((e) => setErr(errMsg(e))), [filter]);
  useEffect(() => { load(); }, [load]);
  const verify = async (id, isVerified) => { try { await api.patch(`/admin/mechanics/${id}/verify`, { isVerified }); await load(); } catch (e) { setErr(errMsg(e)); } };
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <TopBar title={t('verification')} />
      <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input !w-auto">
        <option value="false">{t('pending')}</option><option value="true">{t('verified')}</option><option value="">{t('all')}</option></select>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {items.length === 0 && <p className="empty">{t('noMechanics')}</p>}
      {items.map((m) => (
        <div key={m._id} className="card flex items-center justify-between gap-2 text-sm">
          <div><b>{m.businessName}</b><br />{m.user?.name} · {m.user?.email}<br /><span className="text-xs text-slate-500">{m.categories.map((c) => catName(c)).join(', ') || t('noCategories')}</span><ShopInfo mechanic={{ ...m, id: m._id }} /></div>
          <button onClick={() => verify(m._id, !m.isVerified)} className={`btn ${m.isVerified ? 'btn-muted' : 'btn-primary'}`}>{m.isVerified ? t('unverify') : t('verify')}</button>
        </div>))}
    </main>
  );
}
