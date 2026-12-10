import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate } from 'react-router-dom';
import { CarFront, Wrench } from 'lucide-react';
import Field from '../components/Field';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordField from '../components/auth/PasswordField';
import VerifyEmail from '../components/auth/VerifyEmail';
import useDriveAway from '../components/auth/useDriveAway';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import { useLang } from '../i18n';

const schema = z.object({
  name: z.string().trim().min(2, 'v.name'), email: z.string().trim().email('v.email'),
  phone: z.string().regex(/^[+\d][\d\s-]{7,15}$/, 'v.phone').or(z.literal('')),
  password: z.string().min(8, 'v.min8').regex(/[A-Za-z]/, 'v.letter').regex(/\d/, 'v.number'),
  role: z.enum(['customer', 'mechanic']),
});
const ROLES = [['customer', CarFront], ['mechanic', Wrench]];

export default function Register() {
  const { t } = useLang();
  const { user, register: signup } = useAuth();
  const [serverError, setServerError] = useState('');
  const [verify, setVerify] = useState(null);
  const [leaving, driveAway] = useDriveAway();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { role: 'customer', phone: '' } });
  if (user) return <Navigate to="/" replace />;

  const onSubmit = async ({ phone, ...rest }) => {
    setServerError('');
    try {
      await signup(phone ? { ...rest, phone } : rest);
      setVerify({ email: rest.email, password: rest.password });
    } catch (e) { setServerError(errMsg(e)); }
  };
  const err = (k) => errors[k] && t(errors[k].message);

  return (
    <AuthLayout leaving={leaving}>
      {verify ? <VerifyEmail credentials={verify} beforeEnter={driveAway} onBack={() => setVerify(null)} /> : (
        <>
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="card space-y-3 !p-6">
            <h2 className="text-xl font-bold">{t('createAccount')}</h2>
            <fieldset className="grid grid-cols-2 gap-2">
              {ROLES.map(([role, Icon]) => (
                <label key={role} className="btn btn-muted has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:text-brand-700 has-focus-visible:ring-2">
                  <input type="radio" value={role} className="sr-only" {...register('role')} /><Icon size={18} />{t(`role.${role}`)}
                </label>
              ))}
            </fieldset>
            <Field label={t('fullName')} autoComplete="name" {...register('name')} error={err('name')} />
            <Field label={t('email')} type="email" autoComplete="email" {...register('email')} error={err('email')} />
            <Field label={t('phoneHint')} type="tel" autoComplete="tel" {...register('phone')} error={err('phone')} />
            <PasswordField label={t('password')} autoComplete="new-password" {...register('password')} error={err('password')} />
            {serverError && <p role="alert" className="error">{serverError}</p>}
            <button disabled={isSubmitting} className="btn btn-primary w-full !py-2.5">{isSubmitting ? t('wait') : t('register')}</button>
          </form>
          <p className="text-center text-sm">{t('haveAccount')} <Link to="/login" className="link">{t('login')}</Link></p>
        </>
      )}
    </AuthLayout>
  );
}
