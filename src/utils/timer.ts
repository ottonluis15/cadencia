export interface CountdownState {
  endTimestampMs: number | null;
  pausedRemainingMs: number | null;
}

export function computeRemainingMs(
  endTimestampMs: number | null,
  pausedRemainingMs: number | null,
  nowMs: number = Date.now(),
): number {
  if (pausedRemainingMs !== null) {
    return Math.max(0, pausedRemainingMs);
  }
  if (endTimestampMs === null) {
    return 0;
  }
  return Math.max(0, endTimestampMs - nowMs);
}

export function adjustEndTimestamp(
  endTimestampMs: number | null,
  pausedRemainingMs: number | null,
  deltaSec: number,
  nowMs: number = Date.now(),
): CountdownState {
  const currentMs = computeRemainingMs(endTimestampMs, pausedRemainingMs, nowMs);
  const nextMs = Math.max(0, currentMs + deltaSec * 1000);

  if (pausedRemainingMs !== null) {
    return { endTimestampMs: null, pausedRemainingMs: nextMs };
  }
  return { endTimestampMs: nowMs + nextMs, pausedRemainingMs: null };
}

export function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDurationLabel(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours} h ${minutes} min`;
  }
  if (minutes > 0) {
    return seconds > 0 ? `${minutes} min ${seconds} s` : `${minutes} min`;
  }
  return `${seconds} s`;
}
