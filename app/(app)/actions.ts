'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getOrCreateProfile } from '@/lib/user-profile';
import { generateDailyReview } from '@/lib/claude/daily-review';
import { localDateKey } from '@/lib/format';
import { sessionMinutes } from '@/lib/stats';
import type {
  AmbientType,
  DeviceType,
  InterruptionType,
  LocationType,
  SessionIntent,
  SessionOutcome,
  WorkSession,
  WorkType,
} from '@/lib/types';

// ---------------------------------------------------------------------------
// Onboarding and preferences
// ---------------------------------------------------------------------------

export interface OnboardingInput {
  work_type: WorkType;
  work_start_time: string;
  work_end_time: string;
  session_duration_minutes: number;
  short_break_minutes: number;
  long_break_minutes: number;
  sessions_per_cycle: number;
  daily_focus_goal_minutes: number;
  preferred_ambient: AmbientType;
}

// Writes the onboarding answers onto the profile. Setting work_type is what
// flips the account into "onboarded", so the app layout stops redirecting here.
export async function completeOnboarding(input: OnboardingInput) {
  const profile = await getOrCreateProfile();
  if (!profile) return { ok: false, error: 'Not signed in' };

  const supabase = createClient();
  const { error } = await supabase
    .from('user_profiles')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('user_id', profile.user_id);

  if (error) return { ok: false, error: error.message };
  revalidatePath('/', 'layout');
  return { ok: true };
}

export interface PreferencesInput {
  work_type: WorkType;
  typical_work_hours: number;
  work_start_time: string;
  work_end_time: string;
  session_duration_minutes: number;
  short_break_minutes: number;
  long_break_minutes: number;
  sessions_per_cycle: number;
  daily_focus_goal_minutes: number;
  preferred_ambient: AmbientType;
}

export async function updatePreferences(input: PreferencesInput) {
  const profile = await getOrCreateProfile();
  if (!profile) return { ok: false, error: 'Not signed in' };

  const supabase = createClient();
  const { error } = await supabase
    .from('user_profiles')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('user_id', profile.user_id);

  if (error) return { ok: false, error: error.message };
  revalidatePath('/settings');
  revalidatePath('/focus');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Saving a completed session
// ---------------------------------------------------------------------------

export interface SaveSessionInput {
  intent: SessionIntent;
  outcome: SessionOutcome;
  started_at: string;
  actual_duration_minutes: number;
}

// Persists one finished focus block. Called from the review screen once the
// timer is done and the user has rated it. Returns the new row's id so the UI
// could offer a follow up, though nothing needs it today.
export async function saveSession(input: SaveSessionInput) {
  const profile = await getOrCreateProfile();
  if (!profile) return { ok: false, error: 'Not signed in' };

  const supabase = createClient();
  const { intent, outcome, started_at, actual_duration_minutes } = input;

  const { data, error } = await supabase
    .from('work_sessions')
    .insert({
      user_id: profile.user_id,
      started_at,
      ended_at: new Date().toISOString(),
      planned_duration_minutes: intent.planned_duration_minutes,
      actual_duration_minutes,
      project: intent.project || null,
      task_description: intent.task_description,
      success_criteria: intent.success_criteria || null,
      session_type: intent.session_type,
      focus_rating: outcome.focus_rating,
      task_completed: outcome.task_completed,
      completion_notes: outcome.completion_notes || null,
      location: (outcome.location as LocationType | null) ?? null,
      ambient_used: outcome.ambient_used || null,
      device: (outcome.device as DeviceType | null) ?? null,
      interruption_count: outcome.interruption_count,
      interruption_types: outcome.interruption_types as InterruptionType[],
    })
    .select('id')
    .single();

  if (error) return { ok: false, error: error.message };
  revalidatePath('/dashboard');
  revalidatePath('/history');
  return { ok: true, id: data?.id as string };
}

// ---------------------------------------------------------------------------
// End of day review
// ---------------------------------------------------------------------------

// Computes the day's stats, asks Claude for a short reflection, and upserts the
// daily_summaries row. Safe to call more than once a day, it overwrites the
// same date. Returns the summary and suggestions for the UI to show.
export async function generateReview(dateKey?: string) {
  const profile = await getOrCreateProfile();
  if (!profile) return { ok: false as const, error: 'Not signed in' };

  const date = dateKey ?? localDateKey();
  const supabase = createClient();

  // Pull every session that started on the given local day.
  const dayStart = new Date(`${date}T00:00:00`);
  const dayEnd = new Date(`${date}T23:59:59`);
  const { data: rows } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', profile.user_id)
    .gte('started_at', dayStart.toISOString())
    .lte('started_at', dayEnd.toISOString())
    .order('started_at', { ascending: true });

  const sessions = (rows ?? []) as WorkSession[];
  if (sessions.length === 0) {
    return { ok: false as const, error: 'No sessions logged for this day yet.' };
  }

  const totalFocus = sessions.reduce((sum, s) => sum + sessionMinutes(s), 0);
  const rated = sessions.filter((s) => s.focus_rating != null);
  const avgFocus = rated.length
    ? rated.reduce((sum, s) => sum + (s.focus_rating as number), 0) / rated.length
    : null;
  const tasksCompleted = sessions.filter((s) => s.task_completed).length;

  const review = await generateDailyReview({
    date,
    total_focus_minutes: totalFocus,
    goal_minutes: profile.daily_focus_goal_minutes,
    session_count: sessions.length,
    tasks_completed: tasksCompleted,
    avg_focus_rating: avgFocus,
    sessions: sessions.map((s) => ({
      task: s.task_description,
      project: s.project,
      type: s.session_type,
      minutes: sessionMinutes(s),
      focus_rating: s.focus_rating,
      completed: s.task_completed,
      interruptions: s.interruption_count,
      started_at: s.started_at,
    })),
  });

  await supabase.from('daily_summaries').upsert(
    {
      user_id: profile.user_id,
      summary_date: date,
      generated_at: new Date().toISOString(),
      total_focus_minutes: totalFocus,
      session_count: sessions.length,
      avg_focus_rating: avgFocus,
      tasks_completed: tasksCompleted,
      sessions_data: sessions,
      ai_summary: review.summary,
      ai_suggestions: review.suggestions,
    },
    { onConflict: 'user_id,summary_date' }
  );

  revalidatePath('/dashboard');
  return {
    ok: true as const,
    summary: review.summary,
    suggestions: review.suggestions,
    stats: {
      totalFocus,
      sessionCount: sessions.length,
      avgFocus,
      tasksCompleted,
      goalMinutes: profile.daily_focus_goal_minutes,
    },
  };
}
