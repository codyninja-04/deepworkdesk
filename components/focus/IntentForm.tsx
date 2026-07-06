'use client';

import { useState } from 'react';
import { DURATION_PRESETS, SESSION_TYPES } from '@/lib/constants';
import type { SessionIntent, SessionType } from '@/lib/types';

// The screen you see before a session starts. Naming the task and what "done"
// looks like is the whole point, it turns a blank timer into a session with a
// target. Past projects come through as chips so you are not retyping.
export default function IntentForm({
  defaultDuration,
  recentProjects,
  onStart,
  onCancel,
}: {
  defaultDuration: number;
  recentProjects: string[];
  onStart: (intent: SessionIntent) => void;
  onCancel: () => void;
}) {
  const [project, setProject] = useState('');
  const [task, setTask] = useState('');
  const [criteria, setCriteria] = useState('');
  const [type, setType] = useState<SessionType>('focus');
  const [duration, setDuration] = useState(defaultDuration);

  const canStart = task.trim().length > 0;

  function start() {
    if (!canStart) return;
    onStart({
      project: project.trim(),
      task_description: task.trim(),
      success_criteria: criteria.trim(),
      session_type: type,
      planned_duration_minutes: duration,
    });
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      <h1 className="text-center text-2xl font-semibold text-ink">
        What are you working on?
      </h1>
      <p className="mt-1 text-center text-sm text-muted">
        Name it, and what finished looks like. Then it is just you and the timer.
      </p>

      <div className="mt-8 space-y-5">
        {recentProjects.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm text-muted">Project</label>
            <div className="mb-2 flex flex-wrap gap-2">
              {recentProjects.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProject(p === project ? '' : p)}
                  className={`rounded-full border px-3 py-1 text-sm transition ${
                    project === p
                      ? 'border-focus bg-focus/10 text-ink'
                      : 'border-border text-muted hover:text-ink'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
        <input
          type="text"
          placeholder={recentProjects.length ? 'Or a new project name' : 'Project (optional)'}
          value={project}
          onChange={(e) => setProject(e.target.value)}
          className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus"
        />

        <div>
          <label className="mb-1.5 block text-sm text-muted">The task</label>
          <textarea
            rows={2}
            autoFocus
            placeholder="e.g. Draft the intro section of the report"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-muted">
            What does done look like?{' '}
            <span className="text-muted/70">optional, but worth it</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Three paragraphs I would not be embarrassed to send"
            value={criteria}
            onChange={(e) => setCriteria(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-muted">Session type</label>
          <div className="flex flex-wrap gap-2">
            {SESSION_TYPES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setType(t.key)}
                className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                  type === t.key
                    ? 'border-focus bg-focus/10 text-ink'
                    : 'border-border text-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-muted">How long?</label>
          <div className="flex items-center gap-2">
            {DURATION_PRESETS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDuration(d)}
                className={`tabular rounded-lg border px-4 py-1.5 text-sm transition ${
                  duration === d
                    ? 'border-focus bg-focus/10 text-ink'
                    : 'border-border text-muted hover:text-ink'
                }`}
              >
                {d}m
              </button>
            ))}
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={120}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="tabular w-20 rounded-lg border border-border bg-surface px-3 py-1.5 text-ink outline-none focus:border-focus"
              />
              <span className="text-sm text-muted">min</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-3">
        <button
          type="button"
          disabled={!canStart}
          onClick={start}
          className="flex-1 rounded-lg bg-focus py-3 font-medium text-background transition hover:opacity-90 disabled:opacity-50"
        >
          Start {duration} minute session
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-border px-5 py-3 text-muted transition hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
