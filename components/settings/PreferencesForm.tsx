'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updatePreferences } from '@/app/(app)/actions';
import { AMBIENT_SOUNDS, DURATION_BOUNDS, WORK_TYPES } from '@/lib/constants';
import type { AmbientType, UserProfile, WorkType } from '@/lib/types';

// The settings form. Everything the onboarding asked, plus the bits it did not,
// all editable in one place. Saving revalidates the focus screen so a new
// session length takes effect immediately.
export default function PreferencesForm({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [workType, setWorkType] = useState<WorkType>(
    (profile.work_type as WorkType) ?? 'other'
  );
  const [startTime, setStartTime] = useState(profile.work_start_time);
  const [endTime, setEndTime] = useState(profile.work_end_time);
  const [typicalHours, setTypicalHours] = useState(profile.typical_work_hours);
  const [sessionLen, setSessionLen] = useState(profile.session_duration_minutes);
  const [shortBreak, setShortBreak] = useState(profile.short_break_minutes);
  const [longBreak, setLongBreak] = useState(profile.long_break_minutes);
  const [cycle, setCycle] = useState(profile.sessions_per_cycle);
  const [goalMinutes, setGoalMinutes] = useState(profile.daily_focus_goal_minutes);
  const [ambient, setAmbient] = useState<AmbientType>(
    (profile.preferred_ambient as AmbientType) ?? 'none'
  );

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError(null);
    const res = await updatePreferences({
      work_type: workType,
      typical_work_hours: typicalHours,
      work_start_time: startTime,
      work_end_time: endTime,
      session_duration_minutes: clamp(sessionLen, DURATION_BOUNDS.session),
      short_break_minutes: clamp(shortBreak, DURATION_BOUNDS.shortBreak),
      long_break_minutes: clamp(longBreak, DURATION_BOUNDS.longBreak),
      sessions_per_cycle: clamp(cycle, DURATION_BOUNDS.cycle),
      daily_focus_goal_minutes: clamp(goalMinutes, DURATION_BOUNDS.dailyGoalMinutes),
      preferred_ambient: ambient,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not save. Try again.');
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <Section title="Work">
        <div>
          <label className="mb-1.5 block text-sm text-muted">What is this for?</label>
          <div className="flex flex-wrap gap-2">
            {WORK_TYPES.map((w) => (
              <button
                key={w.key}
                type="button"
                onClick={() => setWorkType(w.key)}
                className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                  workType === w.key
                    ? 'border-focus bg-focus/10 text-ink'
                    : 'border-border text-muted hover:text-ink'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-muted">Working day</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-focus"
          />
          <span className="text-sm text-muted">to</span>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-focus"
          />
        </div>
      </Section>

      <Section title="Timer">
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label="Session length" unit="min" value={sessionLen} onChange={setSessionLen} />
          <NumberField label="Sessions per cycle" unit="" value={cycle} onChange={setCycle} />
          <NumberField label="Short break" unit="min" value={shortBreak} onChange={setShortBreak} />
          <NumberField label="Long break" unit="min" value={longBreak} onChange={setLongBreak} />
        </div>
      </Section>

      <Section title="Goal">
        <div>
          <label className="mb-1.5 block text-sm text-muted">
            Daily deep work goal
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={30}
              max={720}
              step={30}
              value={goalMinutes}
              onChange={(e) => setGoalMinutes(Number(e.target.value))}
              className="flex-1 accent-focus"
            />
            <span className="tabular w-20 text-right text-ink">
              {(goalMinutes / 60).toFixed(1)}h
            </span>
          </div>
        </div>
      </Section>

      <Section title="Sound">
        <div className="flex flex-wrap gap-2">
          {AMBIENT_SOUNDS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setAmbient(s.key)}
              className={`rounded-lg border px-4 py-2 text-sm transition ${
                ambient === s.key
                  ? 'border-focus bg-focus/10 text-ink'
                  : 'border-border text-muted hover:text-ink'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </Section>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-focus px-6 py-2.5 font-medium text-background transition hover:opacity-90 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        {saved && <span className="text-sm text-high">Saved</span>}
        {error && <span className="text-sm text-low">{error}</span>}
      </div>
    </div>
  );
}

function clamp(value: number, bounds: { min: number; max: number }): number {
  if (Number.isNaN(value)) return bounds.min;
  return Math.max(bounds.min, Math.min(bounds.max, Math.round(value)));
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <h2 className="mb-4 font-medium text-ink">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function NumberField({
  label,
  unit,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm text-muted">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="tabular w-full rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-focus"
        />
        {unit && <span className="text-sm text-muted">{unit}</span>}
      </div>
    </div>
  );
}
