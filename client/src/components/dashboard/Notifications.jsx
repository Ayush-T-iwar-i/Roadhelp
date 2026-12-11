import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { useLang, has } from '../../i18n';

export default function Notifications() {
  const { t } = useLang();
  const [data, setData] = useState({ items: [], unread: 0 });
  const load = useCallback(() => api.get('/notifications').then((r) => setData(r.data.data)).catch(() => {}), []);
  useEffect(() => {
    load();
    const s = getSocket(); s.on('notification', load);
    return () => { s.off('notification', load); };
  }, [load]);
  const markAll = () => api.patch('/notifications/read-all').then(load).catch(() => {});

  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><Bell size={18} />{t('notifications')}
          {data.unread > 0 && <span className="rounded-full bg-red-600 px-2 text-xs text-white">{data.unread}</span>}</h2>
        {data.unread > 0 && <button onClick={markAll} className="link cursor-pointer text-xs">{t('markAll')}</button>}
      </div>
      {!data.items.length && <p className="empty">{t('noNotifications')}</p>}
      <ul className="max-h-72 space-y-1 overflow-y-auto">
        {data.items.map((n) => (
          <li key={n._id}>
            <Link to={n.booking ? `/booking/${n.booking}` : '/'} onClick={() => { if (!n.readAt) api.patch(`/notifications/${n._id}/read`).catch(() => {}); }}
              className={`block rounded-lg p-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 ${n.readAt ? 'text-slate-500' : 'bg-brand-50 font-medium dark:bg-slate-700'}`}>
              {has(`notif.${n.type}`) ? t(`notif.${n.type}`) : n.message}
              <span className="block text-xs font-normal text-slate-500">{new Date(n.createdAt).toLocaleString()}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
