import { useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
// Keeps an online mechanic's location fresh on every page, not only on "My shop".
export default function MechanicHeartbeat() {
  const { user } = useAuth();
  useEffect(() => {
    if (user?.role !== 'mechanic' || !navigator.geolocation) return undefined;
    const beat = () => api.get('/mechanics/dashboard').then((r) => {
      if (!r.data.data.profile.isOnline) return;
      navigator.geolocation.getCurrentPosition(
        (p) => api.patch('/mechanics/location', { lat: p.coords.latitude, lng: p.coords.longitude }).catch(() => {}),
        () => {}, { enableHighAccuracy: true, timeout: 10000 });
    }).catch(() => {});
    beat();
    const timer = setInterval(beat, 60000);
    return () => clearInterval(timer);
  }, [user?._id, user?.role]);
  return null;
}
