import { useEffect } from 'react';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { beep } from '../../utils/shop';
import { t } from '../../i18n';

// Rings on every page when a new request arrives for a mechanic.
export default function RequestAlert() {
  const { user } = useAuth();
  useEffect(() => {
    if (user?.role !== 'mechanic') return undefined;
    const s = getSocket();
    const ring = (p) => {
      if (p.status !== 'pending') return;
      beep(); navigator.vibrate?.([300, 150, 300]);
      if (document.hidden && window.Notification?.permission === 'granted') new Notification('RoadRescue', { body: t('notif.new_request') });
    };
    s.on('booking:update', ring);
    return () => { s.off('booking:update', ring); };
  }, [user?._id, user?.role]);
  return null;
}
