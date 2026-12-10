import { useEffect, useState } from 'react';
import useDebounce from '../hooks/useDebounce';
import { useLang } from '../i18n';
export default function LocationSearch({ onSelect }) {
  const { t, lang } = useLang();
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 800);
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (dq.trim().length < 3) { setItems([]); return undefined; }
    let off = false;
    fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&accept-language=${lang}&q=${encodeURIComponent(dq)}`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d) => { if (!off) { setItems(d); setErr(''); } })
      .catch(() => { if (!off) setErr('searchFail'); });
    return () => { off = true; };
  }, [dq, lang]);
  const pick = (i) => { onSelect({ lat: +i.lat, lng: +i.lon }); setItems([]); setQ(''); };
  return (
    <div className="relative min-w-60 flex-1">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPlace')} className="input" />
      {err && <p className="mt-1 text-xs text-red-600">{t(err)}</p>}
      {items.length > 0 && (
        <ul className="absolute z-[1000] mt-1 w-full overflow-hidden rounded-lg border border-slate-300 bg-white text-sm shadow dark:border-slate-600 dark:bg-slate-800">
          {items.map((i) => <li key={i.place_id}><button type="button" onClick={() => pick(i)} className="w-full px-3 py-2 text-left hover:bg-brand-50 dark:hover:bg-slate-700">{i.display_name}</button></li>)}
        </ul>
      )}
    </div>
  );
}
