// The shapes DeepWorkDesk works with, kept close to the database schema in
// supabase/schema.sql. Where the database allows null, so do these, so the code
// has to think about the empty case rather than pretend it away.

export type WorkType =
  | 'remote_employee'
  | 'freelancer'
  | 'student'
  | 'founder'
  | 'other';

export type SessionType = 'focus' | 'admin' | 'meeting' | 'creative' | 'learning';

export type LocationType = 'home' | 'office' | 'cafe' | 'coworking' | 'other';

export type AmbientType = 'none' | 'rain' | 'cafe' | 'white_noise' | 'brown_noise';

export type DeviceType = 'laptop' | 'desktop' | 'phone';

export type InterruptionType =
  | 'social_media'
  | 'email'
  | 'colleague'
  | 'phone'
  | 'other';

export interface UserProfile {
  user_id: string;
  updated_at: string;
  work_type: WorkType | null;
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

export interface WorkSession {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  planned_duration_minutes: number;
  actual_duration_minutes: number | null;
  project: string | null;
  task_description: string;
  success_criteria: string | null;
  session_type: SessionType;
  focus_rating: number | null;
  task_completed: boolean | null;
  completion_notes: string | null;
  location: LocationType | null;
  ambient_used: string | null;
  device: DeviceType | null;
  interruption_count: number;
  interruption_types: string[];
}

export interface DailySummary {
  id: string;
  user_id: string;
  summary_date: string;
  generated_at: string;
  total_focus_minutes: number;
  session_count: number;
  avg_focus_rating: number | null;
  tasks_completed: number | null;
  sessions_data: unknown;
  ai_summary: string | null;
  ai_suggestions: string[] | null;
}

export interface FocusGoal {
  id: string;
  user_id: string;
  created_at: string;
  goal_type: 'daily' | 'weekly' | 'project' | null;
  target_minutes: number | null;
  project: string | null;
  deadline: string | null;
  is_achieved: boolean;
}

// The intent a user sets before a focus session starts. Everything here is
// captured on the intent screen and carried through to the saved session.
export interface SessionIntent {
  project: string;
  task_description: string;
  success_criteria: string;
  session_type: SessionType;
  planned_duration_minutes: number;
}

// What the review screen collects once the timer is done, and the environment
// context we attach on save.
export interface SessionOutcome {
  focus_rating: number;
  task_completed: boolean;
  completion_notes: string;
  interruption_count: number;
  interruption_types: InterruptionType[];
  location: LocationType | null;
  ambient_used: string | null;
  device: DeviceType | null;
}
