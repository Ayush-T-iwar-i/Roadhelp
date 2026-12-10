import { createContext, useContext, useEffect, useState } from 'react';
const Ctx = createContext(null);
export const useTheme = () => useContext(Ctx);
export function ThemeProvider({ children }) {
  const [isDark, setDark] = useState(() => localStorage.getItem('rr_theme') === 'dark');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('rr_theme', isDark ? 'dark' : 'light');
  }, [isDark]);
  return <Ctx.Provider value={{ isDark, toggle: () => setDark((d) => !d) }}>{children}</Ctx.Provider>;
}
