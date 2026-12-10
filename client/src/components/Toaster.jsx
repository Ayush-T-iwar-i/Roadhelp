import { useEffect, useState } from 'react';
export default function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const h = (e) => {
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, msg: e.detail }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 5000);
    };
    window.addEventListener('rr:toast', h);
    return () => window.removeEventListener('rr:toast', h);
  }, []);
  return (
    <div className="fixed bottom-4 right-4 z-[2000] space-y-2" role="status">
      {items.map((i) => <div key={i.id} className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg dark:bg-white dark:text-slate-900">{i.msg}</div>)}
    </div>
  );
}
