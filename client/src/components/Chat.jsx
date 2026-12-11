import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';

const add = (list, m) => (list.some((x) => x._id === m._id) ? list : [...list, m]);

export default function Chat({ bookingId, live }) {
  const { t } = useLang();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const box = useRef(null);

  useEffect(() => {
    let off = false;
    setItems([]);
    const load = () => api.get(`/bookings/${bookingId}/messages`)
      .then((r) => { if (!off) setItems((old) => r.data.data.items.reduce(add, old)); })
      .catch((e) => { if (!off) setError(errMsg(e)); });
    const onMessage = (p) => { if (p.bookingId === bookingId) setItems((old) => add(old, p.message)); };
    const s = getSocket();
    load(); s.on('chat:message', onMessage); s.on('connect', load); // reload anything missed while offline
    return () => { off = true; s.off('chat:message', onMessage); s.off('connect', load); };
  }, [bookingId]);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [items]);

  const send = async (value) => {
    if (!value.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const r = await api.post(`/bookings/${bookingId}/messages`, { text: value.trim() });
      setItems((old) => add(old, r.data.data.message)); setText('');
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  if (!live && !items.length) return null;
  const quick = user.role === 'mechanic' ? ['qm1', 'qm2', 'qm3'] : ['qc1', 'qc2', 'qc3'];

  return (
    <section className="card space-y-3">
      <h2 className="flex items-center gap-2 font-semibold"><MessageCircle size={18} />{t('chat')}</h2>
      <div ref={box} className="max-h-72 space-y-2 overflow-y-auto" aria-live="polite">
        {!items.length && <p className="empty">{t('noMessages')}</p>}
        {items.map((m) => (
          <div key={m._id} className={`flex ${m.sender === user._id ? 'justify-end' : 'justify-start'}`}>
            <p className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap ${m.sender === user._id ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-700'}`}>
              {m.text}<span className="block text-right text-[10px] opacity-70">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </p>
          </div>
        ))}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {live ? (
        <>
          <div className="flex flex-wrap gap-2">{quick.map((k) => <button key={k} type="button" disabled={busy} onClick={() => send(t(k))} className="btn btn-muted !rounded-full !py-1 !text-xs">{t(k)}</button>)}</div>
          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2">
            <input className="input" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('typeMessage')} aria-label={t('typeMessage')} />
            <button disabled={busy || !text.trim()} aria-label={t('sendMsg')} className="btn btn-primary"><Send size={16} /></button>
          </form>
        </>
      ) : <p className="text-xs text-slate-500">{t('chatClosed')}</p>}
    </section>
  );
}
