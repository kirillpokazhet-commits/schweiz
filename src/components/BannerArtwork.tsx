export function ProgressRing({
  percent,
  size = 56,
  strokeWidth = 5,
  darkBg = false,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  darkBg?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      className="progress-ring"
      style={{ width: size, height: size }}
      aria-label={`Прогресс ${clamped}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={darkBg ? 'rgba(255,255,255,0.2)' : '#E5E7EB'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={darkBg ? '#4ADE80' : '#16A34A'}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className={`progress-ring-label ${darkBg ? 'on-dark' : ''}`}>{clamped}%</span>
    </div>
  );
}

/**
 * Decorative subtle geometric vector pattern for Hero & Course banners (EF / Babbel style).
 */
export function BannerArtwork() {
  return (
    <svg
      className="banner-artwork"
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="144" cy="24" r="64" fill="white" fillOpacity="0.06" />
      <circle cx="152" cy="116" r="46" fill="white" fillOpacity="0.05" />
      <rect x="92" y="34" width="62" height="44" rx="10" fill="white" fillOpacity="0.09" />
      <rect x="102" y="46" width="28" height="5" rx="2.5" fill="white" fillOpacity="0.28" />
      <rect x="102" y="57" width="40" height="4" rx="2" fill="white" fillOpacity="0.16" />
      <rect x="102" y="66" width="18" height="4" rx="2" fill="#4ADE80" fillOpacity="0.65" />
    </svg>
  );
}
