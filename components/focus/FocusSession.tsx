'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDeepWorkTimer, type TimerPrefs } from '@/hooks/useDeepWorkTimer';
import { AmbientController } from '@/lib/audio/ambient';
import { primeTimerAudio } from '@/lib/audio/timer-sound';
import { formatClock, formatMinutes } from '@/lib/format';
import { saveSession } from '@/app/(app)/actions';
import type { AmbientType, SessionIntent, SessionOutcome } from '@/lib/types';
import TimerRing from './TimerRing';
import IntentForm from './IntentForm';
import ReviewForm from './ReviewForm';
import AmbientPicker from './AmbientPicker';

// The whole focus flow lives here as one client component. It drives the timer
// hook through its states, keeps the screen awake and the ambient sound going
// while a block runs, and saves the finished session. Everything above the idle
// state renders as a full-screen layer so nothing else on the page competes for
// attention.
export default function FocusSession({
  prefs,
  preferredAmbient,
  recentProjects,
  todayFocusMinutes,
  goalMinutes,
}: {
  prefs: TimerPrefs;
  preferredAmbient: AmbientType;
  recentProjects: string[];
  todayFocusMinutes: number;
  goalMinutes: number;
}) {
  const router = useRouter();
  const timer = useDeepWorkTimer(prefs);
  const { ctx } = timer;

  const [ambient, setAmbient] = useState<AmbientType>(preferredAmbient);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const ambientRef = useRef<AmbientController | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  // One ambient controller for the life of the screen.
  useEffect(() => {
    ambientRef.current = new AmbientController();
    return () => ambientRef.current?.dispose();
  }, []);

  // Keep the sound in step with the timer state. It plays through focus blocks
  // and breaks, and falls quiet while you are setting an intent or reviewing.
  const soundOn = ctx.state === 'focusing' || ctx.state === 'break';
  useEffect(() => {
    const ctrl = ambientRef.current;
    if (!ctrl) return;
    if (soundOn && ambient !== 'none') {
      ctrl.play(ambient);
    } else {
      ctrl.stop();
    }
  }, [soundOn, ambient]);

  // Hold a screen wake lock while a block or break is counting down, so a phone
  // does not dim mid-session. Re-acquire it if the tab was hidden and returns.
  useEffect(() => {
    const active = ctx.state === 'focusing' || ctx.state === 'break';

    async function acquire() {
      if (!active) return;
      try {
        wakeLockRef.current = await navigator.wakeLock?.request('screen');
      } catch {
        // Wake lock is a nice to have. If the browser refuses, carry on.
      }
    }
    async function release() {
      try {
        await wakeLockRef.current?.release();
      } catch {
        // ignore
      }
      wakeLockRef.current = null;
    }

    if (active) acquire();
    else release();

    function onVisible() {
      if (document.visibilityState === 'visible' && active) acquire();
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      release();
    };
  }, [ctx.state]);

  const handleStart = useCallback(
    (intent: SessionIntent) => {
      // Both audio graphs need a user gesture to begin. This handler is one, so
      // prime the chime and kick off the ambient sound here.
      primeTimerAudio();
      if (ambient !== 'none') ambientRef.current?.play(ambient);
      timer.beginFocus(intent);
    },
    [ambient, timer]
  );

  async function handleReview(outcome: SessionOutcome) {
    if (!ctx.intent || !ctx.startedAt) return;
    setSaving(true);
    setSaveError(null);
    const elapsedMin = Math.max(1, Math.round(timer.elapsedSeconds() / 60));
    const res = await saveSession({
      intent: ctx.intent,
      outcome,
      started_at: ctx.startedAt,
      actual_duration_minutes: elapsedMin,
    });
    setSaving(false);
    if (!res.ok) {
      setSaveError(res.error ?? 'Could not save the session. Try again.');
      return;
    }
    router.refresh();
    timer.startBreak();
  }

  const fraction =
    ctx.phase === 'break'
      ? ctx.timeRemaining /
        Math.max(
          1,
          (ctx.isLongBreak ? prefs.long_break_minutes : prefs.short_break_minutes) * 60
        )
      : ctx.timeRemaining /
        Math.max(1, (ctx.intent?.planned_duration_minutes ?? prefs.session_duration_minutes) * 60);

  // ------------------------------------------------------------------ idle
  if (ctx.state === 'idle') {
    const remainingToGoal = Math.max(0, goalMinutes - todayFocusMinutes);
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-sm text-muted">
          {todayFocusMinutes > 0
            ? `${formatMinutes(todayFocusMinutes)} of deep work so far today`
            : 'A fresh day. Nothing logged yet.'}
        </p>
        <h1 className="mt-2 max-w-md text-3xl font-semibold text-ink">
          Ready for a session?
        </h1>
        <p className="mt-2 max-w-sm text-muted">
          {remainingToGoal > 0
            ? `${formatMinutes(remainingToGoal)} left to reach today's goal of ${formatMinutes(goalMinutes)}.`
            : `You have already hit today's goal of ${formatMinutes(goalMinutes)}. Anything more is a bonus.`}
        </p>
        <button
          onClick={timer.openIntent}
          className="mt-8 rounded-xl bg-focus px-8 py-3.5 font-medium text-background transition hover:opacity-90"
        >
          Start a session
        </button>
      </div>
    );
  }

  // Everything past idle takes over the screen.
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col px-6 py-8">
        {ctx.state === 'intent_setting' && (
          <div className="flex flex-1 items-center">
            <IntentForm
              defaultDuration={prefs.session_duration_minutes}
              recentProjects={recentProjects}
              onStart={handleStart}
              onCancel={timer.cancelIntent}
            />
          </div>
        )}

        {(ctx.state === 'focusing' || ctx.state === 'paused') && (
          <div className="flex flex-1 flex-col">
            <div className="flex items-start justify-between gap-4">
              <span className="text-sm text-muted">
                Session {ctx.currentSession} of {ctx.totalSessions}
              </span>
              <AmbientPicker current={ambient} onChange={setAmbient} />
            </div>

            <div className="flex flex-1 flex-col items-center justify-center gap-8 py-8">
              <TimerRing
                fraction={fraction}
                timeLabel={formatClock(ctx.timeRemaining)}
                phase="focus"
                centerLabel={ctx.intent?.task_description}
              />
              {ctx.state === 'paused' && (
                <p className="text-sm text-mid">Paused</p>
              )}
              {ctx.intent?.success_criteria && (
                <p className="max-w-md text-center text-sm text-muted">
                  Done looks like: {ctx.intent.success_criteria}
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 pb-6">
              {ctx.state === 'focusing' ? (
                <button
                  onClick={timer.pause}
                  className="rounded-lg border border-border px-6 py-2.5 text-ink transition hover:bg-surface"
                >
                  Pause
                </button>
              ) : (
                <button
                  onClick={timer.resume}
                  className="rounded-lg bg-focus px-6 py-2.5 font-medium text-background transition hover:opacity-90"
                >
                  Resume
                </button>
              )}
              <button
                onClick={timer.endEarly}
                className="rounded-lg border border-border px-6 py-2.5 text-muted transition hover:text-ink"
              >
                End session
              </button>
            </div>
          </div>
        )}

        {ctx.state === 'review' && ctx.intent && (
          <div className="flex flex-1 items-center py-8">
            <div className="w-full">
              <ReviewForm
                intent={ctx.intent}
                elapsedMinutes={Math.max(1, Math.round(timer.elapsedSeconds() / 60))}
                defaultAmbient={ambient}
                onSubmit={handleReview}
                submitting={saving}
              />
              {saveError && (
                <p className="mt-3 text-center text-sm text-low">{saveError}</p>
              )}
            </div>
          </div>
        )}

        {ctx.state === 'break' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-8 py-8 text-center">
            <div>
              <p className="text-sm text-rest">
                {ctx.isLongBreak ? 'Long break' : 'Short break'}
              </p>
              <h1 className="mt-1 text-2xl font-semibold text-ink">
                Step away for a moment
              </h1>
            </div>
            <TimerRing
              fraction={fraction}
              timeLabel={formatClock(ctx.timeRemaining)}
              phase="break"
            />
            <div className="flex items-center gap-3">
              <button
                onClick={timer.skipBreak}
                className="rounded-lg border border-border px-6 py-2.5 text-ink transition hover:bg-surface"
              >
                {ctx.isLongBreak ? 'Skip break' : 'Next session now'}
              </button>
              <button
                onClick={timer.finishForNow}
                className="rounded-lg border border-border px-6 py-2.5 text-muted transition hover:text-ink"
              >
                Done for now
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
