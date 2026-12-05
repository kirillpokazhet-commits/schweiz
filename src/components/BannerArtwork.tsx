import { SwissFlagBadge } from './Icons';

export function ProgressRing({
  percent,
  size = 56,
  strokeWidth = 5,
  darkBg = false,
  glass = false,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  darkBg?: boolean;
  glass?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  const isLightText = darkBg || glass;

  return (
    <div
      className={`progress-ring ${glass ? 'progress-ring-glass' : ''}`}
      style={{ width: glass ? size + 8 : size, height: glass ? size + 8 : size }}
      aria-label={`Прогресс ${clamped}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={isLightText ? 'rgba(255,255,255,0.26)' : '#E5E7EB'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={isLightText ? '#4ADE80' : '#16A34A'}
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
 * Subtle atmospheric sheen fallback for lessons that do not yet define a cover photo.
 * Kept minimal so it never collides with ProgressRing or text.
 */
export function BannerArtwork() {
  return (
    <svg
      className="banner-artwork"
      viewBox="0 0 220 140"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="192" cy="18" r="72" fill="white" fillOpacity="0.06" />
      <circle cx="204" cy="128" r="54" fill="white" fillOpacity="0.05" />
    </svg>
  );
}

/**
 * Lush Matterhorn sunset celebration photo used on step, practice, and flashcard victory cards.
 */
export function SwissVictoryBanner({ badge = 'Швейцарская вершина' }: { badge?: string }) {
  return (
    <div className="victory-photo-wrap">
      <img
        src="./photos/swiss-matterhorn.jpg"
        alt=""
        className="victory-photo-img"
        loading="eager"
        decoding="async"
      />
      <div className="victory-photo-scrim" aria-hidden="true" />
      <span className="victory-photo-pill">
        <SwissFlagBadge size={14} />
        <span>{badge}</span>
      </span>
    </div>
  );
}
