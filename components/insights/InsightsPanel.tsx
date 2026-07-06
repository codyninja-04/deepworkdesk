'use client';

import { useState } from 'react';
import type { FocusAnalysis } from '@/lib/claude/focus-patterns';

// The Claude read-out. Calls the analyse endpoint on demand, since each run is a
// model call, and lays the result out in plain sections. Nothing here tells you
// what to do, it shows you what your own data already says.
export default function InsightsPanel({ canAnalyze }: { canAnalyze: boolean }) {
  const [analysis, setAnalysis] = useState<FocusAnalysis | null>(null);
  const [sampleSize, setSampleSize] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze', { method: 'POST' });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? 'Something went wrong. Try again.');
        return;
      }
      setAnalysis(body.analysis as FocusAnalysis);
      setSampleSize(body.sampleSize as number);
    } catch {
      setError('Could not reach the analyser. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-medium text-ink">What Claude sees in your focus</h2>
          <p className="mt-0.5 text-sm text-muted">
            {sampleSize
              ? `Read from your last ${sampleSize} rated sessions.`
              : 'A read of your peak hours, best conditions and patterns.'}
          </p>
        </div>
        <button
          onClick={run}
          disabled={loading || !canAnalyze}
          className="shrink-0 rounded-lg bg-focus px-4 py-2 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Reading…' : analysis ? 'Run again' : 'Analyse my sessions'}
        </button>
      </div>

      {!canAnalyze && (
        <p className="mt-4 text-sm text-muted">
          A handful more rated sessions and this unlocks. It needs a bit of data
          to say anything worth reading.
        </p>
      )}

      {error && <p className="mt-4 text-sm text-low">{error}</p>}

      {analysis && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-sm text-muted">Peak hours</p>
            <p className="mt-1 leading-relaxed text-ink">{analysis.peak_hours}</p>
          </div>

          {analysis.best_conditions.length > 0 && (
            <Block title="Your best conditions" items={analysis.best_conditions} accent="text-high" />
          )}
          {analysis.patterns.length > 0 && (
            <Block title="Patterns worth knowing" items={analysis.patterns} accent="text-focus" />
          )}
          {analysis.suggestions.length > 0 && (
            <Block title="Gentle things to try" items={analysis.suggestions} accent="text-mid" />
          )}
        </div>
      )}
    </section>
  );
}

function Block({
  title,
  items,
  accent,
}: {
  title: string;
  items: string[];
  accent: string;
}) {
  return (
    <div>
      <p className="mb-2 text-sm text-muted">{title}</p>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-ink">
            <span className={accent}>•</span>
            <span className="leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
