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
const schema = z.object({
  name: z.string().trim().min(2, 'v.name'), email: z.string().email('v.email'),
  phone: z.string().regex(/^[+\d][\d\s-]{7,15}$/, 'v.phone').or(z.literal('')),
  password: z.string().min(8, 'v.min8').regex(/[A-Za-z]/, 'v.letter').regex(/\d/, 'v.number'),
  role: z.enum(['customer', 'mechanic']),
});
export default function Register() {
  const { t } = useLang();
  const { user, register: signup } = useAuth();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { role: 'customer', phone: '' } });
  if (user) return <Navigate to="/" replace />;
  const onSubmit = async ({ phone, ...rest }) => { setServerError(''); try { await signup(phone ? { ...rest, phone } : rest); } catch (e) { setServerError(errMsg(e)); } };
  return (
    <main className="mx-auto mt-10 max-w-sm space-y-4 p-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">{t('createAccount')}</h1><span className="flex gap-2"><LanguageSelect /><ThemeToggle /></span></div>
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-3 !p-6">
        <fieldset className="flex gap-4 text-sm">
          <label><input type="radio" value="customer" {...register('role')} /> {t('role.customer')}</label>
          <label><input type="radio" value="mechanic" {...register('role')} /> {t('role.mechanic')}</label>
        </fieldset>
        <Field label={t('fullName')} {...register('name')} error={errors.name && t(errors.name.message)} />
        <Field label={t('email')} type="email" {...register('email')} error={errors.email && t(errors.email.message)} />
        <Field label={t('phoneHint')} type="tel" {...register('phone')} error={errors.phone && t(errors.phone.message)} />
        <Field label={t('password')} type="password" {...register('password')} error={errors.password && t(errors.password.message)} />
        {serverError && <p role="alert" className="text-sm text-red-600">{serverError}</p>}
        <button disabled={isSubmitting} className="btn btn-primary w-full">{isSubmitting ? t('wait') : t('register')}</button>
      </form>
      <p className="text-sm">{t('haveAccount')} <Link to="/login" className="link">{t('login')}</Link></p>
    </main>
  );
}
