import { formatClock } from '../../utils/timer';
import styles from './RestTimerRing.module.css';

export interface RestTimerRingProps {
  remainingMs: number;
  totalSec: number;
  paused: boolean;
}

const SIZE = 292;
const CENTER = SIZE / 2;
const RADIUS = 114;
const STROKE_WIDTH = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function RestTimerRing({ remainingMs, totalSec, paused }: RestTimerRingProps) {
  const safeTotalMs = Math.max(1000, totalSec * 1000);
  const progress = Math.max(0, Math.min(1, remainingMs / safeTotalMs));
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const displaySec = Math.ceil(remainingMs / 1000);

  return (
    <div
      className={styles.wrapper}
      role="timer"
      aria-live="off"
      aria-label={`Descanso restante: ${formatClock(displaySec)}`}
    >
      <svg
        className={styles.svg}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width={SIZE}
        height={SIZE}
        aria-hidden="true"
      >
        {/* Outer plate machined rim */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS + STROKE_WIDTH / 2 + 4}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth="3"
          opacity="0.16"
        />

        {/* Track (empty portion of competition plate) */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke="var(--accent-rest-track)"
          strokeWidth={STROKE_WIDTH}
        />

        {/* Active yellow bumper plate arc that empties clockwise */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke="var(--accent-rest)"
          strokeWidth={STROKE_WIDTH}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          strokeLinecap="butt"
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
          className={styles.progressArc}
        />

        {/* Inner flange ring */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS - STROKE_WIDTH / 2 - 4}
          fill="var(--accent-rest)"
          stroke="#111C2E"
          strokeWidth="2"
          opacity={paused ? 0.85 : 1}
        />

        {/* Subtle calibration ticks on plate */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS - STROKE_WIDTH / 2 - 14}
          fill="none"
          stroke="#111C2E"
          strokeWidth="1.5"
          strokeDasharray="2 10"
          opacity="0.28"
        />
      </svg>

      <div className={styles.centerLabel}>
        <span className={styles.caption}>{paused ? 'Pausado' : 'Descanso'}</span>
        <span className={`${styles.time} tabular`}>{formatClock(displaySec)}</span>
      </div>
    </div>
  );
}
