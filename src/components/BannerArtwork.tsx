import { useUi } from '../utils/i18n';
import { SwissFlagBadge } from './Icons';

export function ProgressRing({
  percent,
  size = 54,
  strokeWidth = 4.5,
  darkBg = false,
  glass = false,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  darkBg?: boolean;
  glass?: boolean;
}) {
  const { t } = useUi();
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  const isLightText = darkBg || glass;

  return (
    <div
      className={`progress-ring ${glass ? 'progress-ring-glass' : ''}`}
      style={{ width: glass ? size + 8 : size, height: glass ? size + 8 : size }}
      aria-label={t.progressAria(clamped)}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={isLightText ? 'rgba(255,255,255,0.28)' : '#E5E7EB'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={isLightText ? '#4ADE80' : '#15803D'}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className={`progress-ring-label ${isLightText ? 'on-dark' : ''}`}>{clamped}%</span>
    </div>
  );
}

/**
 * Alpine Lake Oeschinensee celebration photo used on step, practice, and flashcard victory cards.
 */
export function SwissVictoryBanner({ badge }: { badge?: string }) {
  const { t } = useUi();
  const label = badge ?? t.swissVictoryDefault;
  return (
    <div className="victory-photo-wrap">
      <img
        src="./photos/swiss-oeschinensee.jpg"
        alt=""
        className="victory-photo-img"
        loading="eager"
        decoding="async"
      />
      <div className="victory-photo-scrim" aria-hidden="true" />
      <span className="victory-photo-pill">
        <SwissFlagBadge size={14} />
        <span>{label}</span>
      </span>
    </div>
  );
}
