import { NavLink } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import LanguageSelect from './LanguageSelect';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
const link = ({ isActive }) => `rounded-lg px-3 py-1.5 font-medium ${isActive ? 'bg-brand-100 text-brand-700' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`;
export default function TopBar({ title }) {
  const { user, logout } = useAuth();
  const { t } = useLang();
  return (
    <header className="space-y-3">
      <nav className="card flex flex-wrap items-center gap-2 !p-2 text-sm">
        <span className="px-2 text-base font-bold text-brand-600">RoadRescue</span>
        <NavLink to="/" end className={link}>{t('home')}</NavLink>
        {user?.role === 'customer' && <NavLink to="/find" className={link}>{t('findHelp')}</NavLink>}
        {user?.role === 'mechanic' && <NavLink to="/mechanic" className={link}>{t('myShop')}</NavLink>}
        {['customer', 'mechanic'].includes(user?.role) && <NavLink to="/bookings" className={link}>{t('bookings')}</NavLink>}
        <span className="ml-auto flex items-center gap-2"><LanguageSelect /><ThemeToggle /><button onClick={logout} className="btn btn-muted !py-1.5">{t('logout')}</button></span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
    </header>
  );
}
