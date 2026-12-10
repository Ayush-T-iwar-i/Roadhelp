export const STATUS = { pending: 'Mechanic ke jawab ka intezar', accepted: 'Accepted', rejected: 'Rejected', on_the_way: 'Raste me hai', arrived: 'Pahunch gaya',
  in_progress: 'Service chal rahi hai', completed: 'Completed', cancelled: 'Cancelled', expired: 'Expired', disputed: 'Disputed' };
const COLOR = { pending: 'bg-amber-100 text-amber-800', accepted: 'bg-blue-100 text-blue-800', on_the_way: 'bg-blue-100 text-blue-800', arrived: 'bg-green-100 text-green-800',
  in_progress: 'bg-green-100 text-green-800', completed: 'bg-green-200 text-green-900' };
export default function StatusBadge({ status }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR[status] || 'bg-slate-200 text-slate-700'}`}>{STATUS[status] || status}</span>;
}
