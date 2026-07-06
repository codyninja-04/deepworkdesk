import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getOrCreateProfile } from '@/lib/user-profile';
import { computeToday } from '@/lib/stats';
import { formatMinutes, localDateKey, ratingStars } from '@/lib/format';
import StatCard from '@/components/shell/StatCard';
import SessionRow from '@/components/dashboard/SessionRow';
import DailyReviewCard from '@/components/dashboard/DailyReviewCard';
import type { DailySummary, WorkSession } from '@/lib/types';

export const dynamic = 'force-dynamic';

// The "Today" view. A snapshot of the day so far, the day's sessions, and the
// end of day review from Claude.
export default async function DashboardPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect('/login');

  const supabase = createClient();
  const today = localDateKey();
  const dayStart = new Date(`${today}T00:00:00`);

  const [{ data: rows }, { data: summaryRow }] = await Promise.all([
    supabase
      .from('work_sessions')
      .select('*')
      .eq('user_id', profile.user_id)
      .gte('started_at', dayStart.toISOString())
      .order('started_at', { ascending: false }),
    supabase
      .from('daily_summaries')
      .select('*')
      .eq('user_id', profile.user_id)
      .eq('summary_date', today)
      .maybeSingle(),
  ]);

  const sessions = (rows ?? []) as WorkSession[];
  const summary = (summaryRow ?? null) as DailySummary | null;
  const stats = computeToday(sessions, profile.daily_focus_goal_minutes);

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Today</h1>
          <p className="mt-1 text-sm text-muted">
            {new Date().toLocaleDateString('en-SG', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        </div>
        <Link
          href="/focus"
          className="rounded-lg bg-focus px-5 py-2.5 font-medium text-background transition hover:opacity-90"
        >
          Start a session
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Deep work"
          value={formatMinutes(stats.focusMinutes)}
          sub={`Goal ${formatMinutes(stats.goalMinutes)}`}
        />
        <StatCard label="Sessions" value={String(stats.sessionCount)} />
        <StatCard label="Tasks done" value={String(stats.tasksCompleted)} />
        <StatCard
          label="Avg focus"
          value={stats.avgFocus ? stats.avgFocus.toFixed(1) : '—'}
          sub={stats.avgFocus ? ratingStars(stats.avgFocus) : undefined}
          subClassName="text-high"
        />
      </div>

      {/* Goal progress */}
      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-muted">Progress to today&apos;s goal</span>
          <span className="tabular text-ink">{Math.round(stats.goalPct)}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-timerbg">
          <div
            className="h-full rounded-full bg-focus transition-all"
            style={{ width: `${stats.goalPct}%` }}
          />
        </div>
      </div>

      <DailyReviewCard
        initialSummary={summary?.ai_summary ?? null}
        initialSuggestions={summary?.ai_suggestions ?? null}
        hasSessions={sessions.length > 0}
      />

      <section>
        <h2 className="mb-3 font-medium text-ink">Sessions today</h2>
        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
            Nothing logged yet. Your first session of the day starts on the{' '}
            <Link href="/focus" className="text-focus hover:underline">
              focus screen
            </Link>
            .
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-surface px-5">
            {sessions.map((s) => (
              <SessionRow key={s.id} session={s} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
