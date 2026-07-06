import { anthropic, CLAUDE_MODEL, extractJson, firstText } from './client';

// One session, flattened to the fields that actually carry signal about focus.
// The route handler builds these from the raw rows before sending them over.
export interface SessionForAnalysis {
  started_at: string;
  actual_duration_minutes: number;
  focus_rating: number | null;
  session_type: string;
  project: string | null;
  location: string | null;
  interruption_count: number;
  ambient_used: string | null;
  day_of_week: string;
  hour_of_day: number;
}

export interface FocusAnalysis {
  peak_hours: string;
  best_conditions: string[];
  patterns: string[];
  suggestions: string[];
}

// Hands a batch of work sessions to Claude and asks it to read back the shape of
// the person's focus, when they do their best work and under what conditions.
// Deliberately descriptive, not prescriptive, it reflects the data rather than
// telling anyone how to live.
export async function analyzeFocusPatterns(
  sessions: SessionForAnalysis[]
): Promise<FocusAnalysis> {
  const response = await anthropic.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 900,
    system: `You analyse deep work session data to identify focus patterns. Be specific, data driven and warm. You are holding up a mirror, not handing out orders. Never shame the person for a bad day.

Patterns worth looking for:
- Time of day effects on focus quality
- Location effects (home vs cafe vs office vs coworking)
- Session length sweet spots (some people fade after 25 minutes, some hit their stride at 50)
- Day of week patterns
- Session type effects on focus (creative vs admin vs learning)
- Interruption frequency against focus rating
- Ambient sound effects

Only claim a pattern the data actually supports. If the sample is thin, say so plainly rather than inventing a trend. Refer to the person as "you".

Return valid JSON, no prose outside it:
{
  "peak_hours": string (describe their strongest focus windows, with the numbers behind it),
  "best_conditions": string[] (2 to 4 conditions that line up with higher focus ratings),
  "patterns": string[] (3 to 5 notable, specific patterns in the data),
  "suggestions": string[] (2 to 3 gentle, concrete things to try next)
}`,
    messages: [
      {
        role: 'user',
        content: `Analyse these ${sessions.length} work sessions:\n${JSON.stringify(sessions)}`,
      },
    ],
  });

  const raw = extractJson(firstText(response));
  try {
    const parsed = JSON.parse(raw) as Partial<FocusAnalysis>;
    return {
      peak_hours: parsed.peak_hours ?? 'Not enough data yet to call a peak window.',
      best_conditions: parsed.best_conditions ?? [],
      patterns: parsed.patterns ?? [],
      suggestions: parsed.suggestions ?? [],
    };
  } catch {
    return {
      peak_hours: 'Not enough data yet to call a peak window.',
      best_conditions: [],
      patterns: [],
      suggestions: [],
    };
  }
}
