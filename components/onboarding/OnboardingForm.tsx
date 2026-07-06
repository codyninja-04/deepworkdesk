'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { completeOnboarding } from '@/app/(app)/actions';
import { AMBIENT_SOUNDS, WORK_TYPES } from '@/lib/constants';
import type { AmbientType, WorkType } from '@/lib/types';

// A short, two step setup. Step one is who you are and when you work, step two
// is the timer rhythm and your daily deep work goal. Nothing here is permanent,
// it just gives the app sensible defaults to start from.
export default function OnboardingForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [workType, setWorkType] = useState<WorkType | null>(null);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');

  const [sessionLen, setSessionLen] = useState(25);
  const [shortBreak, setShortBreak] = useState(5);
  const [longBreak, setLongBreak] = useState(15);
  const [cycle, setCycle] = useState(4);
  const [goalHours, setGoalHours] = useState(4);
  const [ambient, setAmbient] = useState<AmbientType>('none');

  async function handleFinish() {
    if (!workType) return;
    setSaving(true);
    setError(null);
    const res = await completeOnboarding({
      work_type: workType,
      work_start_time: startTime,
      work_end_time: endTime,
      session_duration_minutes: sessionLen,
      short_break_minutes: shortBreak,
      long_break_minutes: longBreak,
      sessions_per_cycle: cycle,
      daily_focus_goal_minutes: Math.round(goalHours * 60),
      preferred_ambient: ambient,
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not save. Try again.');
      setSaving(false);
      return;
    }
    router.push('/focus');
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
      {step === 1 ? (
        <div className="space-y-6">
          <div>
            <h2 className="font-medium text-ink">What kind of work is this for?</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {WORK_TYPES.map((w) => (
                <button
                  key={w.key}
                  type="button"
                  onClick={() => setWorkType(w.key)}
                  className={`rounded-xl border p-4 text-left transition ${
                    workType === w.key
                      ? 'border-focus bg-focus/10'
                      : 'border-border hover:border-muted'
                  }`}
                >
                  <p className="font-medium text-ink">{w.label}</p>
                  <p className="mt-0.5 text-sm text-muted">{w.blurb}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-medium text-ink">When is your working day?</h2>
            <p className="mt-0.5 text-sm text-muted">
              Used to time the gentle end of day review. Rough is fine.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <label className="text-sm text-muted">From</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-focus"
              />
              <label className="text-sm text-muted">to</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-focus"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!workType}
              onClick={() => setStep(2)}
              className="rounded-lg bg-focus px-6 py-2.5 font-medium text-background transition hover:opacity-90 disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField label="Session length" unit="min" value={sessionLen} onChange={setSessionLen} min={5} max={120} step={5} />
            <NumberField label="Sessions per cycle" unit="" value={cycle} onChange={setCycle} min={2} max={8} step={1} />
            <NumberField label="Short break" unit="min" value={shortBreak} onChange={setShortBreak} min={1} max={30} step={1} />
            <NumberField label="Long break" unit="min" value={longBreak} onChange={setLongBreak} min={5} max={60} step={5} />
          </div>

          <div>
            <h2 className="font-medium text-ink">Daily deep work goal</h2>
            <p className="mt-0.5 text-sm text-muted">
              A target for focused hours in a day. Four is a genuinely good day
              for most people.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={goalHours}
                onChange={(e) => setGoalHours(Number(e.target.value))}
                className="flex-1 accent-focus"
              />
              <span className="tabular w-16 text-right text-ink">{goalHours}h</span>
            </div>
          </div>

          <div>
            <h2 className="font-medium text-ink">Default ambient sound</h2>
            <div className="mt-3 flex flex-wrap gap-2">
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
          </div>

          {error && <p className="text-sm text-low">{error}</p>}

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-sm text-muted transition hover:text-ink"
            >
              Back
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="rounded-lg bg-focus px-6 py-2.5 font-medium text-background transition hover:opacity-90 disabled:opacity-60"
            >
              {saving ? 'Setting up…' : 'Go to my desk'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NumberField({
  label,
  unit,
  value,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step: number;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm text-muted">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
          className="tabular w-full rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-focus"
        />
        {unit && <span className="text-sm text-muted">{unit}</span>}
      </div>
    </div>
  );
}
