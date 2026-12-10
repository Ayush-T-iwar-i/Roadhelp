import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
const btn = 'inline-block rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white';
export default function Dashboard() {
  const { user } = useAuth();
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <TopBar title={`Namaste, ${user.name}`} />
      <p>Role: <b>{user.role}</b></p>
      <div className="flex flex-wrap gap-3">
        {user.role === 'customer' && <Link to="/find" className={btn}>Find Roadside Assistance</Link>}
        {user.role === 'mechanic' && <Link to="/mechanic" className={btn}>My shop (profile & online)</Link>}
        {['customer', 'mechanic'].includes(user.role) && <Link to="/bookings" className={btn}>My bookings</Link>}
        {['admin', 'super_admin'].includes(user.role) && <Link to="/admin" className={btn}>Verify mechanics</Link>}
      </div>
    </main>
  );
}
