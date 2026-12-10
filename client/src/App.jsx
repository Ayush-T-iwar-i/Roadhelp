import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import FindHelp from './pages/FindHelp';
import Bookings from './pages/Bookings';
import BookingDetail from './pages/BookingDetail';
import MechanicHome from './pages/MechanicHome';
import AdminMechanics from './pages/AdminMechanics';
import MechanicHeartbeat from './components/MechanicHeartbeat';

export default function App() {
  return (
    <>
    <MechanicHeartbeat />
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}><Route path="/" element={<Dashboard />} /></Route>
      <Route element={<ProtectedRoute roles={['customer']} />}><Route path="/find" element={<FindHelp />} /></Route>
      <Route element={<ProtectedRoute roles={['customer', 'mechanic']} />}>
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/booking/:id" element={<BookingDetail />} />
      </Route>
      <Route element={<ProtectedRoute roles={['mechanic']} />}><Route path="/mechanic" element={<MechanicHome />} /></Route>
      <Route element={<ProtectedRoute roles={['admin', 'super_admin']} />}><Route path="/admin" element={<AdminMechanics />} /></Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
