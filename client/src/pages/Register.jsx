import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate } from 'react-router-dom';
import Field from '../components/Field';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
const schema = z.object({
  name: z.string().trim().min(2, 'Naam kam se kam 2 letters'), email: z.string().email('Valid email daalo'),
  phone: z.string().regex(/^[+\d][\d\s-]{7,15}$/, 'Valid phone daalo').or(z.literal('')),
  password: z.string().min(8, 'Min 8 characters').regex(/[A-Za-z]/, 'Ek letter chahiye').regex(/\d/, 'Ek number chahiye'),
  role: z.enum(['customer', 'mechanic']),
});
export default function Register() {
  const { user, register: signup } = useAuth();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { role: 'customer', phone: '' } });
  if (user) return <Navigate to="/" replace />;
  const onSubmit = async ({ phone, ...rest }) => { setServerError(''); try { await signup(phone ? { ...rest, phone } : rest); } catch (e) { setServerError(errMsg(e)); } };
  return (
    <main className="mx-auto mt-10 max-w-sm space-y-4 p-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Create account</h1><ThemeToggle /></div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <fieldset className="flex gap-4 text-sm">
          <label><input type="radio" value="customer" {...register('role')} /> Customer</label>
          <label><input type="radio" value="mechanic" {...register('role')} /> Mechanic</label>
        </fieldset>
        <Field label="Full name" {...register('name')} error={errors.name?.message} />
        <Field label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <Field label="Phone (optional, booking ke baad dusre ko dikhega)" type="tel" {...register('phone')} error={errors.phone?.message} />
        <Field label="Password" type="password" {...register('password')} error={errors.password?.message} />
        {serverError && <p role="alert" className="text-sm text-red-500">{serverError}</p>}
        <button disabled={isSubmitting} className="w-full rounded-lg bg-orange-600 py-2 font-semibold text-white disabled:opacity-60">{isSubmitting ? 'Please wait…' : 'Register'}</button>
      </form>
      <p className="text-sm">Pehle se account hai? <Link to="/login" className="text-orange-600 underline">Login</Link></p>
    </main>
  );
}
