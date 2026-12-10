// Original vector drawings of a car and a bike, both facing left.
function Wheel({ cx, cy, r }) {
  return (
    <g className="wheel">
      <circle cx={cx} cy={cy} r={r} fill="#1f2421" />
      <circle cx={cx} cy={cy} r={r * 0.58} fill="#d7ddd4" />
      {[0, 60, 120].map((a) => <line key={a} x1={cx - r * 0.55} y1={cy} x2={cx + r * 0.55} y2={cy} stroke="#6b7564" strokeWidth="3" transform={`rotate(${a} ${cx} ${cy})`} />)}
      <circle cx={cx} cy={cy} r={r * 0.16} fill="#374035" />
    </g>
  );
}

export function Car() {
  return (
    <svg viewBox="0 0 240 110" className="w-3/5 max-w-72" aria-hidden="true">
      <g className="body-bob">
        <path d="M10 76 Q8 56 30 52 L62 46 Q82 18 118 18 L152 18 Q178 20 196 48 L220 54 Q232 58 230 78 L224 84 L16 84 Z" fill="#2f7a4d" />
        <path d="M74 47 Q90 27 116 27 L118 47 Z M128 27 L150 27 Q168 29 180 47 L128 47 Z" fill="#cfe8f3" />
        <rect x="10" y="60" width="14" height="9" rx="3" fill="#f6e7a8" />
        <rect x="220" y="60" width="10" height="9" rx="3" fill="#e2574c" />
        <rect x="132" y="55" width="16" height="4" rx="2" fill="#d9ecdf" />
      </g>
      <Wheel cx={60} cy={84} r={22} />
      <Wheel cx={182} cy={84} r={22} />
    </svg>
  );
}

export function Bike() {
  return (
    <svg viewBox="0 0 140 110" className="w-1/4 max-w-36" aria-hidden="true">
      <g className="body-bob" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 82 L50 44 L38 38" stroke="#374035" strokeWidth="6" />
        <path d="M50 52 Q70 40 82 54 L112 50 L120 58 L92 66 L84 82 L58 82 Z" fill="#e08a2e" stroke="#e08a2e" strokeWidth="3" />
        <path d="M82 52 L112 49" stroke="#1f2421" strokeWidth="7" />
        <path d="M86 46 L80 28 L58 38" stroke="#3d5a80" strokeWidth="9" />
        <path d="M86 48 L66 62 L70 78" stroke="#374035" strokeWidth="8" />
        <circle cx="78" cy="15" r="11" fill="#2f7a4d" stroke="none" />
      </g>
      <Wheel cx={30} cy={86} r={20} />
      <Wheel cx={110} cy={86} r={20} />
    </svg>
  );
}
