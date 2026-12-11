import { useEffect, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { useLang } from '../../i18n';

const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
export default function VoiceButton({ onText }) {
  const { t, lang } = useLang();
  const [on, setOn] = useState(false);
  const ref = useRef(null);
  useEffect(() => () => ref.current?.abort(), []);
  if (!Recognition) return null;
  const toggle = () => {
    if (on) { ref.current?.stop(); return; }
    const r = new Recognition();
    r.lang = `${lang}-IN`;
    r.onresult = (e) => onText(e.results[0][0].transcript);
    r.onend = () => setOn(false);
    ref.current = r; r.start(); setOn(true);
  };
  return <button type="button" onClick={toggle} aria-pressed={on} aria-label={t('speak')} title={t('speak')} className={`btn !px-3 ${on ? 'btn-danger animate-pulse' : 'btn-muted'}`}><Mic size={18} /></button>;
}
