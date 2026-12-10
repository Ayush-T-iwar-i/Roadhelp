import { Star } from 'lucide-react';
export default function ProviderCard({ m, catNames, onRequest }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">{m.businessName}</h3>
        <span className="shrink-0 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">{m.distanceKm} km</span>
      </div>
      <p className="mt-1 flex items-center gap-1 text-sm"><Star size={14} className="text-amber-500" />
        {m.ratingCount ? `${m.ratingAvg.toFixed(1)} (${m.ratingCount} reviews)` : 'No reviews yet'}<span className="ml-auto">From ₹{m.baseCharge}</span></p>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{m.categories.map((c) => catNames[c] || c).join(' • ') || 'General service'}</p>
      <button onClick={() => onRequest(m)} className="mt-3 w-full rounded-lg bg-orange-600 py-2 text-sm font-semibold text-white">Request help</button>
    </article>
  );
}
