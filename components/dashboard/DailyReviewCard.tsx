'use client';

import { useState } from 'react';
import { generateReview } from '@/app/(app)/actions';

// The end of day brief. If Claude has already written one for today it shows
// straight away; otherwise a button asks for one. Regenerating is fine, it just
// overwrites, so a review at lunch and another at six both work.
export default function DailyReviewCard({
  initialSummary,
  initialSuggestions,
  hasSessions,
}: {
  initialSummary: string | null;
  initialSuggestions: string[] | null;
  hasSessions: boolean;
}) {
  const [summary, setSummary] = useState(initialSummary);
  const [suggestions, setSuggestions] = useState<string[]>(
    initialSuggestions ?? []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    const res = await generateReview();
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not write a review just now.');
      return;
    }
    setSummary(res.summary);
    setSuggestions(res.suggestions);
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-medium text-ink">Today&apos;s review</h2>
        {hasSessions && (
          <button
            onClick={run}
            disabled={loading}
            className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted transition hover:text-ink disabled:opacity-60"
          >
            {loading ? 'Writing…' : summary ? 'Refresh' : 'Write my review'}
          </button>
        )}
      </div>

      {!hasSessions ? (
        <p className="mt-3 text-sm text-muted">
          Finish a session today and Claude will reflect on how it went.
        </p>
      ) : summary ? (
        <div className="mt-4 space-y-4">
          <p className="leading-relaxed text-ink">{summary}</p>
          {suggestions.length > 0 && (
            <div>
              <p className="mb-2 text-sm text-muted">For tomorrow</p>
              <ul className="space-y-1.5">
                {suggestions.map((s, i) => (
                  <li key={i} className="flex gap-2 text-sm text-ink">
                    <span className="text-focus">→</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">
          A short, honest look back at your day, whenever you are ready for it.
        </p>
      )}

      {error && <p className="mt-3 text-sm text-low">{error}</p>}
    </section>
  );
}
