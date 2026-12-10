import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = document.documentElement.classList.contains('dark');
  return (
    <button aria-label="Toggle theme" onClick={() => setTheme(isDark ? 'light' : 'dark')} className="rounded-lg border border-slate-300 p-2 dark:border-slate-600">
      {isDark ? <Sun size={18} /> : <Moon size={18} />}<span className="sr-only">{theme}</span>
    </button>
  );
}
