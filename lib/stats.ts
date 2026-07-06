// The number crunching behind the dashboard, history heat map and insights.
// Everything here is pure, it takes sessions in and gives numbers out, so it is
// easy to reason about and safe to run on the server.

import { localDateKey } from './format';
import type { WorkSession } from './types';

// How long a session actually ran, in minutes. Prefers the stored actual, falls
// back to the planned duration for older or unfinished rows.
export function sessionMinutes(s: WorkSession): number {
  return s.actual_duration_minutes ?? s.planned_duration_minutes ?? 0;
}

export interface DayStats {
  date: string; // YYYY-MM-DD, local
  focusMinutes: number;
  sessionCount: number;
  tasksCompleted: number;
  avgFocus: number | null;
}

// Rolls a flat list of sessions up into one entry per calendar day. Only focus
// style work counts towards focus minutes, meetings and admin are logged but do
// not inflate the deep work total.
export function groupByDay(sessions: WorkSession[]): Map<string, DayStats> {
  const days = new Map<string, DayStats>();

  for (const s of sessions) {
    const key = localDateKey(new Date(s.started_at));
    const day = days.get(key) ?? {
      date: key,
      focusMinutes: 0,
      sessionCount: 0,
      tasksCompleted: 0,
      avgFocus: null,
    };

    day.sessionCount += 1;
    day.focusMinutes += sessionMinutes(s);
    if (s.task_completed) day.tasksCompleted += 1;
    days.set(key, day);
  }

  // Fill in the average focus rating per day in a second pass.
  for (const [key, day] of days) {
    const rated = sessions
      .filter((s) => localDateKey(new Date(s.started_at)) === key && s.focus_rating != null)
      .map((s) => s.focus_rating as number);
    day.avgFocus = rated.length
      ? rated.reduce((a, b) => a + b, 0) / rated.length
      : null;
  }

  return days;
}

export interface TodayStats {
  focusMinutes: number;
  sessionCount: number;
  tasksCompleted: number;
  avgFocus: number | null;
  goalMinutes: number;
  goalPct: number;
}

export function computeToday(
  sessions: WorkSession[],
  goalMinutes: number
): TodayStats {
  const today = localDateKey();
  const todays = sessions.filter(
    (s) => localDateKey(new Date(s.started_at)) === today
  );

  const focusMinutes = todays.reduce((sum, s) => sum + sessionMinutes(s), 0);
  const rated = todays.filter((s) => s.focus_rating != null);
  const avgFocus = rated.length
    ? rated.reduce((sum, s) => sum + (s.focus_rating as number), 0) / rated.length
    : null;

  return {
    focusMinutes,
    sessionCount: todays.length,
    tasksCompleted: todays.filter((s) => s.task_completed).length,
    avgFocus,
    goalMinutes,
    goalPct: goalMinutes > 0 ? Math.min(100, (focusMinutes / goalMinutes) * 100) : 0,
  };
}

// A day counts towards a streak if it hit at least this share of the daily
// goal. Ten minutes of forced logging should not keep a streak alive, but you
// also should not need a perfect day.
const STREAK_THRESHOLD = 0.5;

// The current run of consecutive days, counting back from today, that met the
// streak threshold. Today not yet being done does not break a streak that ran
// up to yesterday.
export function currentStreak(
  days: Map<string, DayStats>,
  goalMinutes: number
): number {
  const need = goalMinutes * STREAK_THRESHOLD;
  let streak = 0;
  const cursor = new Date();

  // If today has not qualified yet, start counting from yesterday so an
  // in-progress day does not zero out an otherwise live streak.
  const todayKey = localDateKey(cursor);
  const todayQualifies = (days.get(todayKey)?.focusMinutes ?? 0) >= need;
  if (!todayQualifies) cursor.setDate(cursor.getDate() - 1);

  // Walk backwards until a day fails to qualify.
  // Cap the look back so a corrupt date can never loop forever.
  for (let i = 0; i < 400; i++) {
    const key = localDateKey(cursor);
    if ((days.get(key)?.focusMinutes ?? 0) >= need) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

export interface HeatCell {
  date: string;
  focusMinutes: number;
  sessionCount: number;
  level: 0 | 1 | 2 | 3 | 4;
}

// Buckets a day's focus minutes into the five shade levels the heat map uses.
export function heatLevel(minutes: number): HeatCell['level'] {
  if (minutes <= 0) return 0;
  if (minutes <= 60) return 1;
  if (minutes <= 120) return 2;
  if (minutes <= 240) return 3;
  return 4;
}

// Builds the last `weeks` worth of cells, oldest first, aligned so each column
// is a calendar week starting on Sunday. Missing days come through as level 0.
export function buildHeatmap(
  days: Map<string, DayStats>,
  weeks = 26
): HeatCell[][] {
  const columns: HeatCell[][] = [];
  const today = new Date();

  // Find the Sunday that starts the current week.
  const startOfThisWeek = new Date(today);
  startOfThisWeek.setDate(today.getDate() - today.getDay());

  // Walk back to the first Sunday we want to show.
  const firstSunday = new Date(startOfThisWeek);
  firstSunday.setDate(startOfThisWeek.getDate() - (weeks - 1) * 7);

  for (let w = 0; w < weeks; w++) {
    const column: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(firstSunday);
      cellDate.setDate(firstSunday.getDate() + w * 7 + d);
      // Do not render future days in the current week.
      if (cellDate > today) continue;
      const key = localDateKey(cellDate);
      const stats = days.get(key);
      const minutes = stats?.focusMinutes ?? 0;
      column.push({
        date: key,
        focusMinutes: minutes,
        sessionCount: stats?.sessionCount ?? 0,
        level: heatLevel(minutes),
      });
    }
    columns.push(column);
  }

  return columns;
}

// The best day and rough monthly average shown under the heat map.
export function monthHighlights(days: Map<string, DayStats>): {
  bestDay: DayStats | null;
  monthlyAvg: number;
} {
  const now = new Date();
  const thisMonth = days
    ? [...days.values()].filter((d) => {
        const dt = new Date(d.date);
        return (
          dt.getFullYear() === now.getFullYear() &&
          dt.getMonth() === now.getMonth()
        );
      })
    : [];

  const bestDay = thisMonth.reduce<DayStats | null>((best, d) => {
    if (!best || d.focusMinutes > best.focusMinutes) return d;
    return best;
  }, null);

  const daysElapsed = now.getDate();
  const totalThisMonth = thisMonth.reduce((sum, d) => sum + d.focusMinutes, 0);
  const monthlyAvg = daysElapsed > 0 ? totalThisMonth / daysElapsed : 0;

  return { bestDay, monthlyAvg };
}

// Focus minutes split by hour of day, used to hint at peak hours. Returns 24
// buckets, index 0 being midnight.
export function focusByHour(sessions: WorkSession[]): number[] {
  const hours = new Array(24).fill(0);
  for (const s of sessions) {
    const h = new Date(s.started_at).getHours();
    hours[h] += sessionMinutes(s);
  }
  return hours;
}
