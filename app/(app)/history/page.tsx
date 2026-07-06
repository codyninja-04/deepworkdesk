import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getOrCreateProfile } from '@/lib/user-profile';
import {
  buildHeatmap,
  currentStreak,
  groupByDay,
  monthHighlights,
} from '@/lib/stats';
import { formatDate, formatMinutes, localDateKey } from '@/lib/format';
import StatCard from '@/components/shell/StatCard';
import SessionRow from '@/components/dashboard/SessionRow';
import FocusHeatmap from '@/components/history/FocusHeatmap';
import type { WorkSession } from '@/lib/types';

export const dynamic = 'force-dynamic';

// The long view. A year-ish heat map of deep work, the current streak and month
// highlights, then the sessions themselves grouped by day.
export default async function HistoryPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect('/login');

  const supabase = createClient();
  const { data: rows } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', profile.user_id)
    .order('started_at', { ascending: false })
    .limit(1000);

  const sessions = (rows ?? []) as WorkSession[];
  const days = groupByDay(sessions);
  const columns = buildHeatmap(days, 26);
  const streak = currentStreak(days, profile.daily_focus_goal_minutes);
  const { bestDay, monthlyAvg } = monthHighlights(days);

  // Group the most recent sessions by their local day for the list below.
  const grouped = new Map<string, WorkSession[]>();
  for (const s of sessions.slice(0, 60)) {
    const key = localDateKey(new Date(s.started_at));
    const list = grouped.get(key) ?? [];
    list.push(s);
    grouped.set(key, list);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-ink">History</h1>
        <p className="mt-1 text-sm text-muted">
          Every session you have logged, and the shape they make over time.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard
          label="Current streak"
          value={`${streak} day${streak === 1 ? '' : 's'}`}
          sub={streak > 0 ? 'Keep it going' : 'A half-goal day starts one'}
        />
        <StatCard
          label="Best day this month"
          value={bestDay ? formatMinutes(bestDay.focusMinutes) : '—'}
          sub={bestDay ? formatDate(bestDay.date) : undefined}
        />
        <StatCard
          label="Daily average (month)"
          value={formatMinutes(monthlyAvg)}
        />
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="mb-4 font-medium text-ink">Deep work, last 6 months</h2>
        <FocusHeatmap columns={columns} />
      </section>

      <section>
        <h2 className="mb-3 font-medium text-ink">Recent sessions</h2>
        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
            No sessions yet. Once you finish a few, they show up here.
          </div>
        ) : (
          <div className="space-y-6">
            {[...grouped.entries()].map(([day, list]) => {
              const dayMinutes = list.reduce(
                (sum, s) => sum + (s.actual_duration_minutes ?? s.planned_duration_minutes),
                0
              );
              return (
                <div key={day}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-muted">{formatDate(day)}</span>
                    <span className="tabular text-muted">
                      {formatMinutes(dayMinutes)}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-border bg-surface px-5">
                    {list.map((s) => (
                      <SessionRow key={s.id} session={s} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
