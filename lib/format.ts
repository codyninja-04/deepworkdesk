// Small formatting helpers shared across the app so a duration or a date reads
// the same everywhere it shows up.

// Turns a raw minute count into something human, like "3h 40m" or "45m".
export function formatMinutes(total: number | null | undefined): string {
  if (total === null || total === undefined || Number.isNaN(total)) return '0m';
  const mins = Math.max(0, Math.round(total));
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  if (hours === 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

// The mm:ss the countdown circle shows, e.g. 1427 seconds -> "23:47".
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDate(date: string | null): string {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-SG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | null): string {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-SG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// The clock time a session started, e.g. "9:14 AM".
export function formatTime(date: string | null): string {
  if (!date) return '—';
  return new Date(date).toLocaleTimeString('en-SG', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

// A local YYYY-MM-DD key. Used to group sessions by day and to key the daily
// summaries table. Deliberately local time, not UTC, so a late night session
// counts towards the day it felt like.
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// The tailwind text colour for a focus rating, one (rough) to five (deep).
export function focusRatingColor(rating: number | null | undefined): string {
  if (rating === null || rating === undefined) return 'text-muted';
  if (rating >= 4) return 'text-high';
  if (rating === 3) return 'text-mid';
  return 'text-low';
}

// Five filled or empty stars for a rating, used in the review and history.
export function ratingStars(rating: number | null | undefined): string {
  const r = Math.round(rating ?? 0);
  return '★★★★★'.slice(0, r) + '☆☆☆☆☆'.slice(0, 5 - r);
}
