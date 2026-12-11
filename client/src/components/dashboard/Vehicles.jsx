import { useEffect, useState } from 'react';
import { Car, Bike, Truck, Plus, Pencil, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { useLang } from '../../i18n';

const TYPES = ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'];
const ICON = { motorcycle: Bike, scooter: Bike, commercial: Truck };
const EMPTY = { type: 'car', manufacturer: '', model: '', registrationNumber: '' };

export default function Vehicles() {
  const { t } = useLang();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null); // null = closed
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = () => api.get('/customers/vehicles').then((r) => setItems(r.data.data.vehicles)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const run = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); await load(); setForm(null); setRemoving(null); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  const save = (e) => {
    e.preventDefault();
    const { _id, type, manufacturer, model, registrationNumber } = form;
    const body = { type, manufacturer, model, registrationNumber: registrationNumber || '' };
    run(() => (_id ? api.patch(`/customers/vehicles/${_id}`, body) : api.post('/customers/vehicles', body)));
  };
  const field = (key, label, required) => (
    <input className="input" required={required} maxLength={key === 'registrationNumber' ? 20 : 60} placeholder={t(label)} aria-label={t(label)}
      value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
  );

  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{t('myVehicles')}</h2>
        <button onClick={() => setForm(EMPTY)} className="btn btn-muted !py-1.5"><Plus size={16} />{t('addVehicle')}</button>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {form && (
        <form onSubmit={save} className="grid gap-2 sm:grid-cols-2">
          <select className="input" aria-label={t('vehicles')} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {TYPES.map((v) => <option key={v} value={v}>{t(`veh.${v}`)}</option>)}
          </select>
          {field('manufacturer', 'maker', true)}{field('model', 'model', true)}{field('registrationNumber', 'regNo')}
          <button disabled={busy} className="btn btn-primary">{t('save')}</button>
          <button type="button" onClick={() => setForm(null)} className="btn btn-muted">{t('cancel')}</button>
        </form>
      )}
      {!items.length && !form && <p className="empty">{t('noVehicles')}</p>}
      <ul className="space-y-2">
        {items.map((v) => {
          const Icon = ICON[v.type] || Car;
          return (
            <li key={v._id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
              <Icon size={22} className="text-brand-600" />
              <span className="min-w-0 flex-1"><b>{v.manufacturer} {v.model}</b><span className="block text-xs text-slate-500">{t(`veh.${v.type}`)} {v.registrationNumber}</span></span>
              {removing === v._id ? (
                <span className="flex items-center gap-2">{t('confirmRemove')}
                  <button disabled={busy} onClick={() => run(() => api.delete(`/customers/vehicles/${v._id}`))} className="btn btn-danger !py-1">{t('remove')}</button>
                  <button onClick={() => setRemoving(null)} className="btn btn-muted !py-1">{t('no')}</button>
                </span>
              ) : (
                <span className="flex gap-1">
                  <button aria-label={t('edit')} onClick={() => setForm(v)} className="btn btn-muted !p-2"><Pencil size={14} /></button>
                  <button aria-label={t('remove')} onClick={() => setRemoving(v._id)} className="btn btn-muted !p-2"><Trash2 size={14} /></button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
