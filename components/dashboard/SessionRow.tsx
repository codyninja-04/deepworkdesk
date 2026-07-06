import { formatMinutes, formatTime, ratingStars, focusRatingColor } from '@/lib/format';
import { sessionMinutes } from '@/lib/stats';
import type { WorkSession } from '@/lib/types';

// One row in a list of sessions, used on the dashboard and in history. Compact,
// scannable, with the task front and centre and the softer detail muted around
// it.
export default function SessionRow({ session }: { session: WorkSession }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-0">
      <div className="min-w-0">
        <p className="truncate text-ink">{session.task_description}</p>
        <p className="mt-0.5 text-xs text-muted">
          {formatTime(session.started_at)}
          {session.project ? ` · ${session.project}` : ''}
          {` · ${session.session_type}`}
          {session.interruption_count > 0
            ? ` · ${session.interruption_count} interruption${session.interruption_count > 1 ? 's' : ''}`
            : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-4 text-right">
        {session.focus_rating != null && (
          <span className={`text-sm ${focusRatingColor(session.focus_rating)}`}>
            {ratingStars(session.focus_rating)}
          </span>
        )}
        <span className="tabular w-14 text-sm text-muted">
          {formatMinutes(sessionMinutes(session))}
        </span>
      </div>
    </div>
  );
}
