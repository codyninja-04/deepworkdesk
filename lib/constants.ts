// App wide constants: the work profiles, session types, locations, interruption
// kinds and ambient sounds, plus a couple of sensible defaults. Keeping the
// option lists here means the forms, the labels on the dashboard and the values
// stored in the database all agree with each other.

import type {
  AmbientType,
  InterruptionType,
  LocationType,
  SessionType,
  WorkType,
} from './types';

// The free plan keeps the timer and recent history open. The analysis and long
// term views are where Pro earns its keep. Nothing here is enforced with a
// payment wall yet, it is the shape of the plan the product is built around.
export const FREE_PLAN = {
  historyDays: 7,
} as const;

export const PRO_PLAN = {
  priceUsd: 5,
} as const;

export const WORK_TYPES: { key: WorkType; label: string; blurb: string }[] = [
  { key: 'remote_employee', label: 'Remote employee', blurb: 'I work for a company, from home or wherever' },
  { key: 'freelancer', label: 'Freelancer', blurb: 'I juggle my own clients and projects' },
  { key: 'student', label: 'Student', blurb: 'Coursework, revision, thesis, the grind' },
  { key: 'founder', label: 'Founder', blurb: 'Building something, wearing every hat' },
  { key: 'other', label: 'Something else', blurb: 'None of these quite fit' },
];

export const SESSION_TYPES: { key: SessionType; label: string; blurb: string }[] = [
  { key: 'focus', label: 'Focus', blurb: 'Deep, uninterrupted work' },
  { key: 'creative', label: 'Creative', blurb: 'Writing, design, ideation' },
  { key: 'learning', label: 'Learning', blurb: 'Reading, courses, study' },
  { key: 'admin', label: 'Admin', blurb: 'Email, planning, the small stuff' },
  { key: 'meeting', label: 'Meeting', blurb: 'A call or a conversation' },
];

export const LOCATIONS: { key: LocationType; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'office', label: 'Office' },
  { key: 'cafe', label: 'Cafe' },
  { key: 'coworking', label: 'Coworking' },
  { key: 'other', label: 'Other' },
];

export const INTERRUPTIONS: { key: InterruptionType; label: string }[] = [
  { key: 'social_media', label: 'Social media' },
  { key: 'email', label: 'Email or chat' },
  { key: 'colleague', label: 'A person' },
  { key: 'phone', label: 'Phone' },
  { key: 'other', label: 'Other' },
];

export const AMBIENT_SOUNDS: { key: AmbientType; label: string; blurb: string }[] = [
  { key: 'none', label: 'Silence', blurb: 'No sound' },
  { key: 'rain', label: 'Rain', blurb: 'Soft steady rainfall' },
  { key: 'cafe', label: 'Cafe', blurb: 'A gentle wash of background hum' },
  { key: 'white_noise', label: 'White noise', blurb: 'Even, neutral static' },
  { key: 'brown_noise', label: 'Brown noise', blurb: 'Deeper, warmer static' },
];

// Sensible bounds for the timer preferences, used by the settings form so a
// user cannot save something absurd like a zero minute session.
export const DURATION_BOUNDS = {
  session: { min: 5, max: 120 },
  shortBreak: { min: 1, max: 30 },
  longBreak: { min: 5, max: 60 },
  cycle: { min: 2, max: 8 },
  dailyGoalMinutes: { min: 30, max: 720 },
} as const;

// Quick duration presets offered on the intent screen.
export const DURATION_PRESETS = [25, 50, 90] as const;

// How a focus rating reads back to the user, one to five.
export const FOCUS_RATING_LABELS: Record<number, string> = {
  1: 'Scattered',
  2: 'Distracted',
  3: 'Okay',
  4: 'Locked in',
  5: 'Deep flow',
};
