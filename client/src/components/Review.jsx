import { useState } from 'react';
import { Star } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { useLang } from '../i18n';

const Stars = ({ value, onPick }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} type="button" disabled={!onPick} onClick={() => onPick(n)} aria-label={`${n}/5`} aria-pressed={n === value} className={onPick ? 'cursor-pointer' : ''}>
        <Star size={26} className={n <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
      </button>
    ))}
  </div>
);

export default function Review({ booking, canReview, onSaved }) {
  const { t } = useLang();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (booking.review) return <section className="card space-y-1 text-sm"><b>{t('yourRating')}</b><Stars value={booking.review.rating} />{booking.review.comment && <p>{booking.review.comment}</p>}</section>;
  if (!canReview) return <p className="text-sm">{t('doneNote')}</p>;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { await api.post(`/bookings/${booking.id}/review`, { rating, comment: comment.trim() || undefined }); await onSaved(); }
    catch (x) { setError(errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-3">
      <b className="text-sm">{t('rate')}</b>
      <Stars value={rating} onPick={setRating} />
      <textarea className="input" rows={2} maxLength={300} placeholder={t('comment')} value={comment} onChange={(e) => setComment(e.target.value)} />
      {error && <p role="alert" className="error">{error}</p>}
      <button disabled={busy || !rating} className="btn btn-primary">{t('submit')}</button>
    </form>
  );
}
