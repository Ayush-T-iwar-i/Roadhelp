import { createContext, useContext, useEffect, useState } from 'react';
import STRINGS, { LANGS } from './strings';

const codes = LANGS.map(([c]) => c);
const read = () => { try { const s = localStorage.getItem('rr_lang'); return codes.includes(s) ? s : 'en'; } catch { return 'en'; } };
let current = read();

export function t(key, vars = {}) {
  const row = STRINGS[key];
  const text = row ? row[codes.indexOf(current)] || row[0] : key;
  return text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
export const has = (key) => key in STRINGS;
export const getLang = () => current;
export const catName = (slug, fallback) => (has(`cat.${slug}`) ? t(`cat.${slug}`) : fallback || slug);

const Ctx = createContext(null);
export const useLang = () => useContext(Ctx);
export function LanguageProvider({ children }) {
  const [lang, setState] = useState(current);
  const setLang = (l) => { current = l; setState(l); };
  useEffect(() => { document.documentElement.lang = lang; try { localStorage.setItem('rr_lang', lang); } catch { /* storage blocked */ } }, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}
