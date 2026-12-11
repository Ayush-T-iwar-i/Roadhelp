import { useEffect, useRef, useState } from 'react';
import { Camera, Upload, Store, User } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { toJpeg } from '../../utils/shop';
import { useLang } from '../../i18n';

export default function Photos({ photos, onSaved }) {
  const { t } = useLang();
  const video = useRef(null);
  const [stream, setStream] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { if (stream && video.current) video.current.srcObject = stream; return () => stream?.getTracks().forEach((x) => x.stop()); }, [stream]);

  const save = async (kind, data) => {
    setError('');
    try { await api.put('/mechanics/photos', { kind, data }); onSaved({ ...photos, [kind]: data }); } catch (e) { setError(errMsg(e)); }
  };
  const openCamera = () => navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user' } }).then(setStream).catch(() => setError(t('cameraFail'))) ?? setError(t('cameraFail'));
  const capture = () => {
    const v = video.current;
    if (!v.videoWidth) return;
    save('selfie', toJpeg(v, v.videoWidth, v.videoHeight)); setStream(null);
  };
  const upload = async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try { const img = await createImageBitmap(file); await save('shop', toJpeg(img, img.width, img.height)); } catch { setError(t('err.VALIDATION')); }
  };
  const box = 'flex h-44 w-full items-center justify-center rounded-xl bg-slate-100 object-cover dark:bg-slate-700';

  return (
    <section className="card grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <h2 className="text-sm font-semibold">{t('selfie')}</h2>
        {stream ? <video ref={video} autoPlay playsInline muted className={box} /> : photos.selfie ? <img src={photos.selfie} alt={t('selfie')} className={box} /> : <div className={box}><User size={40} className="text-slate-400" /></div>}
        {stream ? <button type="button" onClick={capture} className="btn btn-primary w-full">{t('capture')}</button>
          : <button type="button" onClick={openCamera} className="btn btn-muted w-full"><Camera size={16} />{t('openCamera')}</button>}
      </div>
      <div className="space-y-2">
        <h2 className="text-sm font-semibold">{t('shopPhoto')}</h2>
        {photos.shop ? <img src={photos.shop} alt={t('shopPhoto')} className={box} /> : <div className={box}><Store size={40} className="text-slate-400" /></div>}
        <label className="btn btn-muted w-full has-focus-visible:ring-2"><Upload size={16} />{t('upload')}<input type="file" accept="image/*" className="sr-only" onChange={upload} /></label>
      </div>
      {error && <p role="alert" className="error sm:col-span-2">{error}</p>}
    </section>
  );
}
