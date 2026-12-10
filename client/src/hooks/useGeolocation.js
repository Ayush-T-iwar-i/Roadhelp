import { useState, useCallback } from 'react';
const MSG = { 1: 'Location permission denied. Browser settings me allow karo ya map par manually jagah chuno.', 2: 'GPS available nahi hai. Manually jagah chuno.', 3: 'Location milne me der lag gayi. Dobara try karo.' };
export default function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const locate = useCallback((onFix) => {
    if (!navigator.geolocation) { setError('Is browser me GPS support nahi hai. Manually jagah chuno.'); return; }
    setLoading(true); setError('');
    navigator.geolocation.getCurrentPosition(
      (p) => { setLoading(false); onFix({ lat: p.coords.latitude, lng: p.coords.longitude }, p.coords.accuracy); },
      (e) => { setLoading(false); setError(MSG[e.code] || 'Location error. Dobara try karo.'); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }, []);
  return { locate, loading, error };
}
