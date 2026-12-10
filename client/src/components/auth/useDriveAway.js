import { useState } from 'react';
export default function useDriveAway() {
  const [leaving, setLeaving] = useState(false);
  const driveAway = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
    setLeaving(true);
    return new Promise((done) => setTimeout(done, 900));
  };
  return [leaving, driveAway];
}
