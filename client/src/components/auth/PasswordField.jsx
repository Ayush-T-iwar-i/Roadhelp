import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useLang } from '../../i18n';
const PasswordField = forwardRef(function PasswordField({ label, error, ...props }, ref) {
  const [show, setShow] = useState(false);
  const { t } = useLang();
  return (
    <div className="text-sm font-medium">
      <label htmlFor={props.name}>{label}</label>
      <div className="relative mt-1">
        <input {...props} id={props.name} ref={ref} type={show ? 'text' : 'password'} className="input pr-10" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={t('showPassword')} aria-pressed={show} className="absolute inset-y-0 right-0 cursor-pointer px-3 text-slate-500">
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </div>
  );
});
export default PasswordField;
