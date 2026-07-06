'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { playTimerSound } from '@/lib/audio/timer-sound';
import type { SessionIntent } from '@/lib/types';

// The five and a bit states a session moves through, plus break. The screen
// renders a different thing for each, so the state is the single thing that
// decides what you see.
export type TimerState =
  | 'idle'
  | 'intent_setting'
  | 'focusing'
  | 'paused'
  | 'break'
  | 'review';

export interface TimerPrefs {
  session_duration_minutes: number;
  short_break_minutes: number;
  long_break_minutes: number;
  sessions_per_cycle: number;
}

export interface TimerContext {
  state: TimerState;
  timeRemaining: number; // seconds
  phase: 'focus' | 'break';
  currentSession: number; // which pomodoro in the cycle, 1 based
  totalSessions: number;
  isLongBreak: boolean;
  intent: SessionIntent | null;
  startedAt: string | null; // ISO timestamp the focus block began
}

// The timer runs off a target end timestamp rather than by decrementing a
// counter, so it stays accurate even if the tab is throttled or the interval
// drifts. The interval only reads the clock and paints the remaining time.
export function useDeepWorkTimer(prefs: TimerPrefs) {
  const [ctx, setCtx] = useState<TimerContext>({
    state: 'idle',
    timeRemaining: prefs.session_duration_minutes * 60,
    phase: 'focus',
    currentSession: 1,
    totalSessions: prefs.sessions_per_cycle,
    isLongBreak: false,
    intent: null,
    startedAt: null,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const endTimeRef = useRef<number | null>(null); // epoch ms
  const stateRef = useRef<TimerState>('idle');
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  stateRef.current = ctx.state;

  const clear = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // When a focus block runs down to zero. Kept as a ref so the interval always
  // calls the latest version without being torn down and rebuilt.
  const onFocusEndRef = useRef<() => void>(() => {});
  const onBreakEndRef = useRef<() => void>(() => {});

  onFocusEndRef.current = () => {
    clear();
    endTimeRef.current = null;
    playTimerSound('complete');
    setCtx((prev) => ({ ...prev, state: 'review', timeRemaining: 0 }));
  };

  onBreakEndRef.current = () => {
    clear();
    endTimeRef.current = null;
    playTimerSound('break_over');
    setCtx((prev) => {
      // A long break closes out the cycle and returns to idle. A short break
      // leads into the next session's intent.
      if (prev.isLongBreak) {
        return {
          ...prev,
          state: 'idle',
          phase: 'focus',
          currentSession: 1,
          isLongBreak: false,
          intent: null,
          startedAt: null,
          timeRemaining: prefs.session_duration_minutes * 60,
        };
      }
      return {
        ...prev,
        state: 'intent_setting',
        phase: 'focus',
        currentSession: prev.currentSession + 1,
        intent: null,
        startedAt: null,
        timeRemaining: prefs.session_duration_minutes * 60,
      };
    });
  };

  // Starts (or restarts) the ticking loop counting down to endTimeRef.
  const runCountdown = useCallback(() => {
    clear();
    intervalRef.current = setInterval(() => {
      const end = endTimeRef.current;
      if (end == null) return;
      const remaining = Math.max(0, Math.round((end - Date.now()) / 1000));
      setCtx((prev) => ({ ...prev, timeRemaining: remaining }));
      if (remaining <= 0) {
        if (stateRef.current === 'break') onBreakEndRef.current();
        else onFocusEndRef.current();
      }
    }, 250);
  }, [clear]);

  // idle -> intent_setting. Opening the intent form for the next session.
  const openIntent = useCallback(() => {
    setCtx((prev) => ({ ...prev, state: 'intent_setting' }));
  }, []);

  // intent_setting -> idle. Backing out without starting.
  const cancelIntent = useCallback(() => {
    setCtx((prev) => ({
      ...prev,
      state: 'idle',
      timeRemaining: prefs.session_duration_minutes * 60,
    }));
  }, [prefs.session_duration_minutes]);

  // intent_setting -> focusing. Locks in the intent and starts the clock.
  const beginFocus = useCallback(
    (intent: SessionIntent) => {
      const seconds = intent.planned_duration_minutes * 60;
      endTimeRef.current = Date.now() + seconds * 1000;
      setCtx((prev) => ({
        ...prev,
        state: 'focusing',
        phase: 'focus',
        intent,
        startedAt: new Date().toISOString(),
        timeRemaining: seconds,
      }));
      runCountdown();
    },
    [runCountdown]
  );

  // focusing -> paused. Freezes the remaining time.
  const pause = useCallback(() => {
    clear();
    endTimeRef.current = null;
    setCtx((prev) => ({ ...prev, state: 'paused' }));
  }, [clear]);

  // paused -> focusing. Picks the countdown back up from where it stopped.
  const resume = useCallback(() => {
    setCtx((prev) => {
      endTimeRef.current = Date.now() + prev.timeRemaining * 1000;
      return { ...prev, state: 'focusing' };
    });
    runCountdown();
  }, [runCountdown]);

  // focusing or paused -> review. Ending the block by choice, before the timer.
  const endEarly = useCallback(() => {
    clear();
    endTimeRef.current = null;
    setCtx((prev) => ({ ...prev, state: 'review' }));
  }, [clear]);

  // review -> break. The review is saved by the caller; here we just start the
  // right length of break. The last session in a cycle earns a long break.
  const startBreak = useCallback(() => {
    setCtx((prev) => {
      const isLong = prev.currentSession >= prev.totalSessions;
      const minutes = isLong ? prefs.long_break_minutes : prefs.short_break_minutes;
      const seconds = minutes * 60;
      endTimeRef.current = Date.now() + seconds * 1000;
      return {
        ...prev,
        state: 'break',
        phase: 'break',
        isLongBreak: isLong,
        timeRemaining: seconds,
      };
    });
    runCountdown();
  }, [prefs.long_break_minutes, prefs.short_break_minutes, runCountdown]);

  // Lets someone skip straight past a break. Reuses the same end-of-break logic
  // so the cycle bookkeeping stays in one place.
  const skipBreak = useCallback(() => {
    onBreakEndRef.current();
  }, []);

  // review -> idle, without taking a break at all. Ends the working stint here.
  const finishForNow = useCallback(() => {
    clear();
    endTimeRef.current = null;
    setCtx((prev) => ({
      ...prev,
      state: 'idle',
      phase: 'focus',
      currentSession: 1,
      isLongBreak: false,
      intent: null,
      startedAt: null,
      timeRemaining: prefs.session_duration_minutes * 60,
    }));
  }, [clear, prefs.session_duration_minutes]);

  // Tidy up the interval if the screen unmounts mid-session.
  useEffect(() => clear, [clear]);

  // How many seconds have actually elapsed in the current focus block, used to
  // record the real duration when a session is saved.
  const elapsedSeconds = useCallback(() => {
    if (!ctxRef.current.intent) return 0;
    const planned = ctxRef.current.intent.planned_duration_minutes * 60;
    return Math.max(0, planned - ctxRef.current.timeRemaining);
  }, []);

  return {
    ctx,
    openIntent,
    cancelIntent,
    beginFocus,
    pause,
    resume,
    endEarly,
    startBreak,
    skipBreak,
    finishForNow,
    elapsedSeconds,
  };
}
