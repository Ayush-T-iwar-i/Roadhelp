import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../services/api';
import { useLang } from '../../i18n';

export default function VerifyEmail({ credentials, beforeEnter, onBack }) {
  const { verifyEmail, resendCode } = useAuth();
  const { t } = useLang();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const run = async (fn) => {
    setBusy(true); setError(''); setInfo('');
    try { await fn(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  const submit = (e) => { e.preventDefault(); run(() => verifyEmail({ ...credentials, code }, beforeEnter)); };

  return (
    <form onSubmit={submit} className="card space-y-3 !p-6">
      <h2 className="text-xl font-bold">{t('verifyTitle')}</h2>
      <p className="text-sm text-slate-500">{t('codeSent', { email: credentials.email })}</p>
      <input autoFocus required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} aria-label={t('code')}
        value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="input text-center !text-2xl tracking-[0.5em]" />
      {error && <p role="alert" className="error">{error}</p>}
      {info && <p role="status" className="text-sm text-brand-600">{info}</p>}
      <button disabled={busy || code.length !== 6} className="btn btn-primary w-full">{busy ? t('wait') : t('verify')}</button>
      <div className="flex justify-between text-sm">
        <button type="button" onClick={onBack} className="link cursor-pointer">{t('back')}</button>
        <button type="button" disabled={busy} onClick={() => run(async () => { await resendCode(credentials); setInfo(t('resent')); })} className="link cursor-pointer">{t('resend')}</button>
      </div>
    </form>
  );
}
