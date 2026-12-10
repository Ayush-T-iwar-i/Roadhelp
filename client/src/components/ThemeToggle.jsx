import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLang } from '../i18n';
export default function ThemeToggle() {
  const { isDark, toggle } = useTheme();
  const { t } = useLang();
  return <button aria-label={t('theme')} onClick={toggle} className="btn btn-muted !p-2">{isDark ? <Sun size={18} /> : <Moon size={18} />}</button>;
}
