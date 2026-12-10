import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate } from 'react-router-dom';
import Field from '../components/Field';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import { useLang } from '../i18n';
import LanguageSelect from '../components/LanguageSelect';
const schema = z.object({ email: z.string().email('v.email'), password: z.string().min(1, 'v.password') });
export default function Login() {
  const { t } = useLang();
  const { user, login } = useAuth();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  if (user) return <Navigate to="/" replace />;
  const onSubmit = async (v) => { setServerError(''); try { await login(v); } catch (e) { setServerError(errMsg(e)); } };
  return (
    <main className="mx-auto mt-16 max-w-sm space-y-4 p-4">
      <div className="flex items-center justify-between gap-2"><h1 className="text-2xl font-bold text-brand-600">RoadRescue</h1><span className="flex gap-2"><LanguageSelect /><ThemeToggle /></span></div>
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-3 !p-6">
        <h2 className="text-lg font-semibold">{t('login')}</h2>
        <Field label={t('email')} type="email" {...register('email')} error={errors.email && t(errors.email.message)} />
        <Field label={t('password')} type="password" {...register('password')} error={errors.password && t(errors.password.message)} />
        {serverError && <p role="alert" className="text-sm text-red-600">{serverError}</p>}
        <button disabled={isSubmitting} className="btn btn-primary w-full">{isSubmitting ? t('wait') : t('login')}</button>
      </form>
      <p className="text-sm">{t('newHere')} <Link to="/register" className="link">{t('register')}</Link></p>
    </main>
  );
}
