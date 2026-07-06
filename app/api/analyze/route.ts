import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getOrCreateProfile } from '@/lib/user-profile';
import {
  analyzeFocusPatterns,
  type SessionForAnalysis,
} from '@/lib/claude/focus-patterns';
import { sessionMinutes } from '@/lib/stats';
import type { WorkSession } from '@/lib/types';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// The bar for having enough to say something real. Below this, the honest answer
// is "log a few more and check back", not a made up pattern.
const MIN_SESSIONS = 8;

// Pulls the user's recent sessions, flattens them into the shape the analyser
// wants, and hands them to Claude. Kept as a POST so it only runs when the user
// actually asks, since it costs a model call.
export async function POST() {
  const profile = await getOrCreateProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createClient();
  const { data: rows } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', profile.user_id)
    .not('focus_rating', 'is', null)
    .order('started_at', { ascending: false })
    .limit(150);

  const sessions = (rows ?? []) as WorkSession[];
  if (sessions.length < MIN_SESSIONS) {
    return NextResponse.json(
      {
        error: `Log at least ${MIN_SESSIONS} rated sessions and Claude will have enough to spot real patterns. You have ${sessions.length} so far.`,
      },
      { status: 422 }
    );
  }

  const flattened: SessionForAnalysis[] = sessions.map((s) => {
    const d = new Date(s.started_at);
    return {
      started_at: s.started_at,
      actual_duration_minutes: sessionMinutes(s),
      focus_rating: s.focus_rating,
      session_type: s.session_type,
      project: s.project,
      location: s.location,
      interruption_count: s.interruption_count,
      ambient_used: s.ambient_used,
      day_of_week: DAYS[d.getDay()],
      hour_of_day: d.getHours(),
    };
  });

  try {
    const analysis = await analyzeFocusPatterns(flattened);
    return NextResponse.json({ analysis, sampleSize: sessions.length });
  } catch (e) {
    console.error('Focus analysis failed', e);
    return NextResponse.json(
      { error: 'Claude could not analyse your sessions just now. Please try again.' },
      { status: 500 }
    );
  }
}
