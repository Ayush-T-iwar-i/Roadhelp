import { useState } from 'react';
import api, { errMsg } from '../../services/api';
import { isOpenNow } from '../../utils/shop';
import { useLang } from '../../i18n';

export default function ShopInfo({ mechanic }) {
  const { t } = useLang();
  const [photos, setPhotos] = useState(null);
  const [error, setError] = useState('');
  const open = isOpenNow(mechanic.hours);
  const load = () => api.get(`/mechanics/${mechanic.id}/photos`).then((r) => setPhotos(r.data.data)).catch((e) => setError(errMsg(e)));
  return (
    <div className="space-y-1 text-xs">
      {open !== null && <p><span className={open ? 'font-semibold text-brand-600' : 'font-semibold text-red-600'}>{t(open ? 'openNow' : 'closedNow')}</span> · {mechanic.hours.open}–{mechanic.hours.close}</p>}
      {mechanic.shopAddress && <p className="text-slate-500">{mechanic.shopAddress}</p>}
      {!photos && <button type="button" onClick={load} className="link cursor-pointer">{t('photos')}</button>}
      {error && <p className="error">{error}</p>}
      {photos && !photos.selfie && !photos.shop && <p className="text-slate-500">{t('noPhotos')}</p>}
      {photos && <div className="flex gap-2">{['selfie', 'shop'].map((k) => photos[k] && <img key={k} src={photos[k]} alt={t(k === 'shop' ? 'shopPhoto' : 'selfie')} className="h-24 rounded-lg object-cover" />)}</div>}
    </div>
  );
}
