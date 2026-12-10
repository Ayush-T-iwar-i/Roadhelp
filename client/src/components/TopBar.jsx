import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
export default function TopBar({ title }) {
  const { user, logout } = useAuth();
  return (
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-xl font-bold">{title}</h1>
      <nav className="flex items-center gap-3 text-sm">
        <Link to="/" className="underline">Home</Link>
        {user?.role === 'customer' && <Link to="/find" className="underline">Find help</Link>}
        {user?.role === 'mechanic' && <Link to="/mechanic" className="underline">My shop</Link>}
        {['customer', 'mechanic'].includes(user?.role) && <Link to="/bookings" className="underline">Bookings</Link>}
        <ThemeToggle />
        <button onClick={logout} className="rounded-lg border border-slate-300 px-3 py-1 dark:border-slate-600">Logout</button>
      </nav>
    </header>
  );
}
