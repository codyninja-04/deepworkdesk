import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getOrCreateProfile } from '@/lib/user-profile';
import { computeToday } from '@/lib/stats';
import FocusSession from '@/components/focus/FocusSession';
import type { AmbientType, WorkSession } from '@/lib/types';

export const dynamic = 'force-dynamic';

// The desk itself. Loads the timer preferences, a handful of recent project
// names for the intent chips, and how much focus is already logged today, then
// hands off to the client component that runs the whole session flow.
export default async function FocusPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect('/login');

  const supabase = createClient();
  const { data: rows } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', profile.user_id)
    .order('started_at', { ascending: false })
    .limit(200);

  const sessions = (rows ?? []) as WorkSession[];

  // The most recent handful of distinct project names, newest first.
  const seen = new Set<string>();
  const recentProjects: string[] = [];
  for (const s of sessions) {
    const p = s.project?.trim();
    if (p && !seen.has(p)) {
      seen.add(p);
      recentProjects.push(p);
    }
    if (recentProjects.length >= 6) break;
  }

  const today = computeToday(sessions, profile.daily_focus_goal_minutes);

  return (
    <FocusSession
      prefs={{
        session_duration_minutes: profile.session_duration_minutes,
        short_break_minutes: profile.short_break_minutes,
        long_break_minutes: profile.long_break_minutes,
        sessions_per_cycle: profile.sessions_per_cycle,
      }}
      preferredAmbient={(profile.preferred_ambient as AmbientType) ?? 'none'}
      recentProjects={recentProjects}
      todayFocusMinutes={today.focusMinutes}
      goalMinutes={profile.daily_focus_goal_minutes}
    />
  );
}
