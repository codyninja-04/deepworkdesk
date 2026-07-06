'use client';

import { useState } from 'react';
import {
  FOCUS_RATING_LABELS,
  INTERRUPTIONS,
  LOCATIONS,
} from '@/lib/constants';
import { formatMinutes } from '@/lib/format';
import type {
  DeviceType,
  InterruptionType,
  LocationType,
  SessionIntent,
  SessionOutcome,
} from '@/lib/types';

// The screen right after the timer stops. Quick to fill in, because a review
// you dread is a review you skip. Focus rating and whether the task got done are
// the important parts, everything else is optional context that makes the later
// pattern analysis sharper.
export default function ReviewForm({
  intent,
  elapsedMinutes,
  defaultAmbient,
  onSubmit,
  submitting,
}: {
  intent: SessionIntent;
  elapsedMinutes: number;
  defaultAmbient: string;
  onSubmit: (outcome: SessionOutcome) => void;
  submitting: boolean;
}) {
  const [rating, setRating] = useState(0);
  const [completed, setCompleted] = useState<boolean | null>(null);
  const [notes, setNotes] = useState('');
  const [interruptions, setInterruptions] = useState<InterruptionType[]>([]);
  const [interruptionCount, setInterruptionCount] = useState(0);
  const [location, setLocation] = useState<LocationType | null>(null);
  const [device, setDevice] = useState<DeviceType | null>(null);

  const canSubmit = rating > 0 && completed !== null && !submitting;

  function toggleInterruption(k: InterruptionType) {
    setInterruptions((prev) => {
      const next = prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k];
      // Keep the count at least as high as the number of distinct kinds picked,
      // so logging three types never reads as fewer than three interruptions.
      setInterruptionCount((c) => Math.max(c, next.length));
      return next;
    });
  }

  function submit() {
    if (!canSubmit) return;
    onSubmit({
      focus_rating: rating,
      task_completed: completed ?? false,
      completion_notes: notes.trim(),
      interruption_count: interruptionCount,
      interruption_types: interruptions,
      location,
      ambient_used: defaultAmbient === 'none' ? null : defaultAmbient,
      device,
    });
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      <p className="text-center text-sm text-muted">
        {formatMinutes(elapsedMinutes)} on
      </p>
      <h1 className="mt-1 text-center text-2xl font-semibold text-ink">
        {intent.task_description}
      </h1>
      {intent.success_criteria && (
        <p className="mt-2 text-center text-sm text-muted">
          Done looked like: {intent.success_criteria}
        </p>
      )}

      <div className="mt-8 space-y-6">
        <div>
          <label className="mb-2 block text-sm text-muted">
            How was your focus?
          </label>
          <div className="flex items-center justify-between gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className={`flex-1 rounded-xl border py-3 text-lg transition ${
                  rating === n
                    ? 'border-focus bg-focus/10 text-ink'
                    : 'border-border text-muted hover:text-ink'
                }`}
              >
                {n <= rating ? '★' : '☆'}
              </button>
            ))}
          </div>
          {rating > 0 && (
            <p className="mt-2 text-center text-sm text-muted">
              {FOCUS_RATING_LABELS[rating]}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm text-muted">
            Did you get it done?
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCompleted(true)}
              className={`flex-1 rounded-lg border py-2.5 text-sm transition ${
                completed === true
                  ? 'border-high bg-high/10 text-ink'
                  : 'border-border text-muted hover:text-ink'
              }`}
            >
              Yes, done
            </button>
            <button
              type="button"
              onClick={() => setCompleted(false)}
              className={`flex-1 rounded-lg border py-2.5 text-sm transition ${
                completed === false
                  ? 'border-mid bg-mid/10 text-ink'
                  : 'border-border text-muted hover:text-ink'
              }`}
            >
              Not yet
            </button>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm text-muted">
            Anything pull you away?
          </label>
          <div className="mb-3 flex flex-wrap gap-2">
            {INTERRUPTIONS.map((i) => (
              <button
                key={i.key}
                type="button"
                onClick={() => toggleInterruption(i.key)}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  interruptions.includes(i.key)
                    ? 'border-focus bg-focus/10 text-ink'
                    : 'border-border text-muted hover:text-ink'
                }`}
              >
                {i.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted">
            <span>How many times, roughly?</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setInterruptionCount((c) => Math.max(0, c - 1))}
                className="h-7 w-7 rounded-md border border-border text-muted transition hover:text-ink"
              >
                −
              </button>
              <span className="tabular w-8 text-center text-ink">
                {interruptionCount}
              </span>
              <button
                type="button"
                onClick={() => setInterruptionCount((c) => c + 1)}
                className="h-7 w-7 rounded-md border border-border text-muted transition hover:text-ink"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-muted">Where were you?</label>
            <div className="flex flex-wrap gap-2">
              {LOCATIONS.map((l) => (
                <button
                  key={l.key}
                  type="button"
                  onClick={() => setLocation(l.key === location ? null : l.key)}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                    location === l.key
                      ? 'border-focus bg-focus/10 text-ink'
                      : 'border-border text-muted hover:text-ink'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-muted">On what?</label>
            <div className="flex flex-wrap gap-2">
              {(['laptop', 'desktop', 'phone'] as DeviceType[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDevice(d === device ? null : d)}
                  className={`rounded-lg border px-3 py-1.5 text-sm capitalize transition ${
                    device === d
                      ? 'border-focus bg-focus/10 text-ink'
                      : 'border-border text-muted hover:text-ink'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-muted">
            Notes <span className="text-muted/70">optional</span>
          </label>
          <textarea
            rows={2}
            placeholder="Where you got to, what to pick up next time…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus"
          />
        </div>
      </div>

      <button
        type="button"
        disabled={!canSubmit}
        onClick={submit}
        className="mt-8 w-full rounded-lg bg-focus py-3 font-medium text-background transition hover:opacity-90 disabled:opacity-50"
      >
        {submitting ? 'Saving…' : 'Save and take a break'}
      </button>
      {rating === 0 || completed === null ? (
        <p className="mt-2 text-center text-xs text-muted">
          A focus rating and whether it got done are all that is required.
        </p>
      ) : null}
    </div>
  );
}
