import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
import CustomerDashboard from './CustomerDashboard';
import MechanicHome from './MechanicHome';
import AdminDashboard from './AdminDashboard';
import { useLang } from '../i18n';
const btn = 'btn btn-primary';
export default function Dashboard() {
  const { t } = useLang();
  const { user } = useAuth();
  if (user.role === 'customer') return <CustomerDashboard />;
  if (user.role === 'mechanic') return <MechanicHome />;
  if (['admin', 'super_admin'].includes(user.role)) return <AdminDashboard />;
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <TopBar title={t('hello', { name: user.name })} />
      <p>{t('role')}: <b>{t(`role.${user.role}`)}</b></p>
      <div className="flex flex-wrap gap-3">
        {user.role === 'customer' && <Link to="/find" className={btn}>{t('findRoadside')}</Link>}
        {user.role === 'mechanic' && <Link to="/mechanic" className={btn}>{t('shopLink')}</Link>}
        {['customer', 'mechanic'].includes(user.role) && <Link to="/bookings" className={btn}>{t('myBookings')}</Link>}
        {['admin', 'super_admin'].includes(user.role) && <Link to="/admin" className={btn}>{t('verifyMechanics')}</Link>}
      </div>
    </main>
  );
}
