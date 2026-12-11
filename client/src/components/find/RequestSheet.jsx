import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg } from '../../services/api';
import { useLang } from '../../i18n';

export default function RequestSheet({ mechanic, pos, address, text, category, onClose }) {
  const { t } = useLang();
  const nav = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [vehicleId, setVehicleId] = useState('');
  const [issue, setIssue] = useState(text);
  const [place, setPlace] = useState(address);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/customers/vehicles').then((r) => { const v = r.data.data.vehicles; setVehicles(v); if (v.length === 1) setVehicleId(v[0]._id); }).catch(() => {});
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []); // eslint-disable-line

  const send = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const { data } = await api.post('/requests', { mechanicId: mechanic.id, issue: issue.trim(), lat: pos.lat, lng: pos.lng,
        address: place.trim().slice(0, 200) || undefined, category: category || undefined, vehicleId: vehicleId || undefined });
      nav(`/booking/${data.data.booking.id}`);
    } catch (x) { setError(errMsg(x)); setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[1500] flex items-end justify-center bg-black/50 p-3 sm:items-center" onClick={onClose}>
      <form role="dialog" aria-modal="true" onSubmit={send} onClick={(e) => e.stopPropagation()} className="card max-h-full w-full max-w-md space-y-3 overflow-y-auto !p-5">
        <h2 className="font-semibold">{t('requestTo', { name: mechanic.businessName, km: mechanic.distanceKm })}</h2>
        <textarea autoFocus required minLength={5} maxLength={500} rows={3} className="input" placeholder={t('issuePlaceholder')} value={issue} onChange={(e) => setIssue(e.target.value)} />
        <input className="input" maxLength={200} placeholder={t('landmark')} aria-label={t('landmark')} value={place} onChange={(e) => setPlace(e.target.value)} />
        {vehicles.length > 0 && (
          <select className="input" aria-label={t('myVehicles')} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            <option value="">{t('chooseVehicle')}</option>
            {vehicles.map((v) => <option key={v._id} value={v._id}>{v.manufacturer} {v.model} {v.registrationNumber || ''}</option>)}
          </select>
        )}
        <p className="text-xs text-slate-500">{t('from', { n: mechanic.baseCharge })} · {t('privacyNote')}</p>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="flex gap-2">
          <button disabled={busy} className="btn btn-primary flex-1">{busy ? t('sending') : t('send')}</button>
          <button type="button" onClick={onClose} className="btn btn-muted">{t('cancel')}</button>
        </div>
      </form>
    </div>
  );
}
