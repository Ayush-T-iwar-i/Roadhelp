import { Wrench, BatteryCharging, Fuel, Truck, ShieldCheck, Navigation, MapPin, Send, Phone } from 'lucide-react';
import ThemeToggle from '../ThemeToggle';
import LanguageSelect from '../LanguageSelect';
import { Car, Bike } from './Vehicles';
import { useLang } from '../../i18n';
import './auth.css';

const SERVICES = [[Wrench, 'cat.general-vehicle-service'], [BatteryCharging, 'cat.battery-jump-start'], [Fuel, 'cat.fuel-assistance'], [Truck, 'cat.towing-service']];
const TRUST = [[ShieldCheck, 'trustVerified'], [Navigation, 'trustTracking'], [MapPin, 'trustNearby']];
const STEPS = [[MapPin, 'how1'], [Send, 'how2'], [Wrench, 'how3']];
// India: 112 is the national emergency number, 1033 is the national highway helpline.
const HELPLINES = [['112', 'emergency'], ['1033', 'highway']];

export default function AuthLayout({ leaving, children }) {
  const { t } = useLang();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="scene relative flex min-h-96 flex-col overflow-hidden p-6 lg:sticky lg:top-0 lg:h-screen lg:min-h-0 lg:p-10">
        <span className="text-xl font-bold text-brand-600">RoadRescue</span>
        <h1 className="mt-4 max-w-md text-2xl font-bold tracking-tight lg:mt-10 lg:text-4xl">{t('heroTitle')}</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">{t('heroText')}</p>
        <ul className="mt-5 hidden max-w-md grid-cols-2 gap-2 sm:grid">
          {SERVICES.map(([Icon, key]) => <li key={key} className="card flex items-center gap-2 !p-3 text-xs font-medium"><Icon size={18} className="shrink-0 text-brand-600" />{t(key)}</li>)}
        </ul>
        <div className="road" />
        <div className={`track ${leaving ? 'leaving' : ''}`}><Car /><Bike /></div>
      </section>
      <main className="auth-side flex flex-col p-6">
        <div className="flex justify-end gap-2"><LanguageSelect /><ThemeToggle /></div>
        <div className="m-auto w-full max-w-md space-y-5 py-6">
          <ul className="flex flex-wrap justify-center gap-2">
            {TRUST.map(([Icon, key]) => (
              <li key={key} className="flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-700"><Icon size={14} />{t(key)}</li>
            ))}
          </ul>
          {children}
          <section className="card">
            <h2 className="text-sm font-semibold">{t('howTitle')}</h2>
            <ol className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-slate-600 dark:text-slate-300">
              {STEPS.map(([Icon, key], i) => (
                <li key={key} className="space-y-2">
                  <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-slate-700 dark:text-brand-100"><Icon size={18} /></span>
                  <span className="block">{i + 1}. {t(key)}</span>
                </li>
              ))}
            </ol>
          </section>
          <div className="grid grid-cols-2 gap-2">
            {HELPLINES.map(([number, key]) => (
              <a key={number} href={`tel:${number}`} className="card flex items-center gap-2 !p-3 text-xs hover:border-brand-500">
                <Phone size={16} className="shrink-0 text-red-600" /><span>{t(key)}<b className="block text-base">{number}</b></span>
              </a>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
