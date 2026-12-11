const mins = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
// null when no hours are set. Handles shops that close after midnight.
export function isOpenNow(hours, now = new Date()) {
  if (!hours?.open || !hours.close) return null;
  const m = now.getHours() * 60 + now.getMinutes(), a = mins(hours.open), b = mins(hours.close);
  const overnight = b <= a;
  const day = overnight && m < b ? (now.getDay() + 6) % 7 : now.getDay();
  if (hours.offDays?.includes(day)) return false;
  return overnight ? m >= a || m < b : m >= a && m < b;
}
export function beep() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  beep.ctx ||= new Ctx();
  const ctx = beep.ctx;
  ctx.resume();
  [0, 0.35, 0.7].forEach((at) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 880; g.gain.value = 0.25;
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + 0.2);
  });
}
// Shrinks any image source to a small JPEG data URL.
export function toJpeg(source, width, height) {
  const k = Math.min(1, 800 / Math.max(width, height));
  const c = document.createElement('canvas');
  c.width = Math.round(width * k); c.height = Math.round(height * k);
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}
