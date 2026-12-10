import { useLang } from '../i18n';
const COLOR = { pending: 'bg-amber-100 text-amber-800', accepted: 'bg-sky-100 text-sky-800', on_the_way: 'bg-sky-100 text-sky-800', arrived: 'bg-brand-100 text-brand-700',
  in_progress: 'bg-brand-100 text-brand-700', completed: 'bg-brand-600 text-white' };
export default function StatusBadge({ status }) {
  const { t } = useLang();
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${COLOR[status] || 'bg-slate-200 text-slate-700'}`}>{t(`st.${status}`)}</span>;
}
