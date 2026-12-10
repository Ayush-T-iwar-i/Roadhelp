import { useState, useCallback } from 'react';
// Errors are returned as translation keys.
const MSG = { 1: 'gpsDenied', 2: 'gpsUnavailable', 3: 'gpsTimeout' };
export default function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const locate = useCallback((onFix) => {
    if (!navigator.geolocation) { setError('gpsUnsupported'); return; }
    setLoading(true); setError('');
    navigator.geolocation.getCurrentPosition(
      (p) => { setLoading(false); onFix({ lat: p.coords.latitude, lng: p.coords.longitude }, p.coords.accuracy); },
      (e) => { setLoading(false); setError(MSG[e.code] || 'gpsUnavailable'); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }, []);
  return { locate, loading, error };
}
