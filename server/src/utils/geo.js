export const RADIUS = { MIN_KM: 2, MAX_KM: 5, DEFAULT_KM: 2 };
export const clampRadiusKm = (v) => Math.min(RADIUS.MAX_KM, Math.max(RADIUS.MIN_KM, Number(v) || RADIUS.DEFAULT_KM));
export const isValidCoord = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
// Public coordinates are rounded (~110 m) so unrelated customers never see a provider's exact position.
export const roundCoord = (n) => Math.round(n * 1000) / 1000;
export function distanceKm(lat1, lng1, lat2, lng2) {
  const r = (x) => (x * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}
