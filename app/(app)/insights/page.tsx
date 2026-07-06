import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getOrCreateProfile } from '@/lib/user-profile';
import { focusByHour } from '@/lib/stats';
import PeakHoursChart from '@/components/insights/PeakHoursChart';
import InsightsPanel from '@/components/insights/InsightsPanel';
import type { WorkSession } from '@/lib/types';

export const dynamic = 'force-dynamic';

// The pattern view. A chart of when deep work actually happens, and Claude's
// read of the conditions behind your best sessions.
export default async function InsightsPage() {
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
  const hours = focusByHour(sessions);
  const ratedCount = sessions.filter((s) => s.focus_rating != null).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Insights</h1>
        <p className="mt-1 text-sm text-muted">
          The mirror, not the coach. Here is what your sessions add up to.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="mb-1 font-medium text-ink">When you do deep work</h2>
        <p className="mb-4 text-sm text-muted">
          Total focused minutes by hour of day, across all your sessions.
        </p>
        {sessions.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            Log a few sessions and your daily rhythm will show up here.
          </p>
        ) : (
          <PeakHoursChart hours={hours} />
        )}
      </section>

      <InsightsPanel canAnalyze={ratedCount >= 8} />
    </div>
  );
}
