import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, useMap, useMapEvents } from 'react-leaflet';
import { useLang } from '../i18n';

function Sync({ center, radiusKm, live, showRadius, visible }) {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    if (!center) return;
    if (live) map.fitBounds(L.latLngBounds([[center.lat, center.lng], [live.lat, live.lng]]).pad(0.4));
    else map.fitBounds(L.latLng(center.lat, center.lng).toBounds((showRadius ? radiusKm : 1) * 2200));
  }, [map, center?.lat, center?.lng, radiusKm, live?.lat, live?.lng, visible]); // eslint-disable-line
  return null;
}
function Picker({ onPick }) {
  useMapEvents({ click: (e) => onPick?.({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}
export default function MapView({ center, radiusKm = 2, mechanics = [], live = null, showRadius = true, onPick, selectedId, onSelect, visible = true }) {
  const { t } = useLang();
  return (
    <MapContainer center={center ? [center.lat, center.lng] : [22.5, 79]} zoom={center ? 14 : 5} className="z-0 h-80 w-full rounded-xl md:h-[30rem]">
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Picker onPick={onPick} />
      <Sync center={center} radiusKm={radiusKm} live={live} showRadius={showRadius} visible={visible} />
      {center && (<>
        {showRadius && <Circle center={[center.lat, center.lng]} radius={radiusKm * 1000} pathOptions={{ color: '#2f7a4d', weight: 1, fillOpacity: 0.06 }} />}
        <CircleMarker center={[center.lat, center.lng]} radius={9} pathOptions={{ color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1 }}><Popup>{t('breakdown')}</Popup></CircleMarker>
      </>)}
      {live && <CircleMarker center={[live.lat, live.lng]} radius={10} pathOptions={{ color: '#fff', weight: 2, fillColor: '#16a34a', fillOpacity: 1 }}><Popup>{t('mechLive')}</Popup></CircleMarker>}
      {mechanics.map((m) => (
        <CircleMarker key={m.id} center={[m.approxLocation.lat, m.approxLocation.lng]} radius={m.id === selectedId ? 13 : 9} bubblingMouseEvents={false}
          eventHandlers={{ click: () => onSelect?.(m.id) }} pathOptions={{ color: '#fff', weight: 2, fillColor: m.id === selectedId ? '#c2410c' : '#ea580c', fillOpacity: 1 }}>
          <Popup><b>{m.businessName}</b><br />{t('away', { n: m.distanceKm })}<br />{m.ratingCount ? `★ ${m.ratingAvg.toFixed(1)} (${m.ratingCount})` : t('noReviews')}<br />{t('from', { n: m.baseCharge })}</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
