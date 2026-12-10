import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate } from 'react-router-dom';
import Field from '../components/Field';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
const schema = z.object({ email: z.string().email('Valid email daalo'), password: z.string().min(1, 'Password daalo') });
export default function Login() {
  const { user, login } = useAuth();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  if (user) return <Navigate to="/" replace />;
  const onSubmit = async (v) => { setServerError(''); try { await login(v); } catch (e) { setServerError(errMsg(e)); } };
  return (
    <main className="mx-auto mt-16 max-w-sm space-y-4 p-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">RoadRescue Login</h1><ThemeToggle /></div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <Field label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <Field label="Password" type="password" {...register('password')} error={errors.password?.message} />
        {serverError && <p role="alert" className="text-sm text-red-500">{serverError}</p>}
        <button disabled={isSubmitting} className="w-full rounded-lg bg-orange-600 py-2 font-semibold text-white disabled:opacity-60">{isSubmitting ? 'Please wait…' : 'Login'}</button>
      </form>
      <p className="text-sm">Naya account? <Link to="/register" className="text-orange-600 underline">Register</Link></p>
    </main>
  );
}
