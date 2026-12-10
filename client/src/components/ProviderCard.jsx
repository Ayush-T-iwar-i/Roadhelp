import { Star } from 'lucide-react';
import { useLang, catName } from '../i18n';
export default function ProviderCard({ m, catNames, onRequest }) {
  const { t } = useLang();
  return (
    <article className="card">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">{m.businessName}</h3>
        <span className="shrink-0 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">{m.distanceKm} km</span>
      </div>
      <p className="mt-1 flex items-center gap-1 text-sm"><Star size={14} className="text-amber-500" />
        {m.ratingCount ? `${m.ratingAvg.toFixed(1)} (${m.ratingCount} ${t('reviews')})` : t('noReviews')}<span className="ml-auto">{t('from', { n: m.baseCharge })}</span></p>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{m.categories.map((c) => catName(c, catNames[c])).join(' • ') || t('general')}</p>
      <button onClick={() => onRequest(m)} className="btn btn-primary mt-3 w-full">{t('requestHelp')}</button>
    </article>
  );
}
