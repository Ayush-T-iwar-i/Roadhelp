import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate } from 'react-router-dom';
import Field from '../components/Field';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordField from '../components/auth/PasswordField';
import VerifyEmail from '../components/auth/VerifyEmail';
import useDriveAway from '../components/auth/useDriveAway';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import { useLang } from '../i18n';

const schema = z.object({ email: z.string().trim().email('v.email'), password: z.string().min(1, 'v.password') });

export default function Login() {
  const { t } = useLang();
  const { user, login } = useAuth();
  const [serverError, setServerError] = useState('');
  const [verify, setVerify] = useState(null);
  const [leaving, driveAway] = useDriveAway();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (v) => {
    setServerError('');
    try { await login(v, driveAway); } catch (e) {
      if (e.response?.data?.code === 'EMAIL_NOT_VERIFIED') setVerify(v);
      else setServerError(errMsg(e));
    }
  };

  return (
    <AuthLayout leaving={leaving}>
      {verify ? <VerifyEmail credentials={verify} beforeEnter={driveAway} onBack={() => setVerify(null)} /> : (
        <>
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="card space-y-3 !p-6">
            <div><h2 className="text-xl font-bold">{t('welcomeBack')}</h2></div>
            <Field label={t('email')} type="email" autoComplete="email" {...register('email')} error={errors.email && t(errors.email.message)} />
            <PasswordField label={t('password')} autoComplete="current-password" {...register('password')} error={errors.password && t(errors.password.message)} />
            {serverError && <p role="alert" className="error">{serverError}</p>}
            <button disabled={isSubmitting} className="btn btn-primary w-full !py-2.5">{isSubmitting ? t('wait') : t('login')}</button>
          </form>
          <p className="text-center text-sm">{t('newHere')} <Link to="/register" className="link">{t('register')}</Link></p>
        </>
      )}
    </AuthLayout>
  );
}
