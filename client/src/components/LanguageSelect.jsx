import { useLang } from '../i18n';
import { LANGS } from '../i18n/strings';
export default function LanguageSelect() {
  const { lang, setLang, t } = useLang();
  return (
    <select aria-label={t('language')} value={lang} onChange={(e) => setLang(e.target.value)} className="input !w-auto !py-1.5">
      {LANGS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
    </select>
  );
}
