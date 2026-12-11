// Offline, rule-based problem detector. Keywords cover English, romanised Hindi and Indian scripts.
export const PROBLEMS = [
  { id: 'puncture', slug: 'puncture-repair', words: ['puncture', 'punctur', 'flat tyre', 'flat tire', 'hawa', 'पंक्चर', 'पंचर', 'हवा', 'পাংচার', 'পাংকচার', 'பஞ்சர்'] },
  { id: 'tyre', slug: 'tyre-replacement', words: ['burst', 'tyre', 'tire', 'tayar', 'टायर', 'টায়ার', 'டயர்'] },
  { id: 'battery', slug: 'battery-jump-start', words: ['battery', 'self start', 'jump start', 'not starting', 'will not start', "won't start", 'start nahi', 'बैटरी', 'बॅटरी', 'स्टार्ट', 'सुरू होत', 'ব্যাটারি', 'স্টার্ট', 'பேட்டரி', 'ஸ்டார்ட்'] },
  { id: 'fuel', slug: 'fuel-assistance', words: ['fuel', 'petrol', 'diesel', 'tel khatam', 'पेट्रोल', 'डीज़ल', 'डिझेल', 'ईंधन', 'इंधन', 'পেট্রোল', 'ডিজেল', 'பெட்ரோல்', 'டீசல்'] },
  { id: 'electric', slug: 'vehicle-electrician', words: ['light', 'horn', 'wiring', 'fuse', 'electric', 'लाइट', 'हॉर्न', 'वायर', 'লাইট', 'হর্ন', 'விளக்கு', 'ஹார்ன்'] },
  { id: 'engine', slug: 'engine-repair', words: ['engine', 'overheat', 'heating', 'noise', 'oil leak', 'smoke', 'इंजन', 'इंजिन', 'धुआं', 'धूर', 'গরম', 'ইঞ্জিন', 'ধোঁয়া', 'என்ஜின்', 'புகை'] },
  { id: 'tow', slug: 'towing-service', words: ['accident', 'crash', 'tow', 'stuck', 'takkar', 'एक्सीडेंट', 'दुर्घटना', 'अपघात', 'टक्कर', 'দুর্ঘটনা', 'விபத்து'] },
];
const DANGER = ['accident', 'crash', 'fire', 'smoke', 'injur', 'blood', 'aag', 'takkar', 'आग', 'चोट', 'दुर्घटना', 'अपघात', 'धुआं', 'धूर', 'আগুন', 'দুর্ঘটনা', 'ধোঁয়া', 'தீ ', 'விபத்து', 'புகை'];

export function diagnose(text) {
  const s = `${text.toLowerCase()} `;
  const scored = PROBLEMS.map((p) => ({ p, n: p.words.filter((w) => s.includes(w)).length })).filter((x) => x.n);
  scored.sort((a, b) => b.n - a.n);
  return { problem: scored[0]?.p || null, danger: DANGER.some((w) => s.includes(w)) };
}

// Higher is better: offers the service, close by, well rated, affordable.
export function rank(list, slug) {
  const max = Math.max(1, ...list.map((m) => m.baseCharge));
  return list.map((m) => {
    const offers = !!slug && m.categories.includes(slug);
    const rating = (m.ratingAvg * m.ratingCount + 3 * 3) / (m.ratingCount + 3); // few reviews pull towards 3
    return { ...m, offers, score: (offers ? 40 : 0) + 30 * (1 - Math.min(m.distanceKm, 5) / 5) + 20 * (rating / 5) + 10 * (1 - m.baseCharge / max) };
  }).sort((a, b) => b.score - a.score);
}
// A rough city-traffic estimate, shown with a "~".
export const etaMin = (km) => Math.max(5, Math.round((km / 20) * 60) + 3);
