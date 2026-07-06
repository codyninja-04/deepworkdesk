import { anthropic, CLAUDE_MODEL, extractJson, firstText } from './client';

// The compact stats a day's review is written from. The action that calls this
// computes them from the day's sessions first, so Claude sees a tidy summary
// rather than a wall of rows.
export interface DailyReviewInput {
  date: string;
  total_focus_minutes: number;
  goal_minutes: number;
  session_count: number;
  tasks_completed: number;
  avg_focus_rating: number | null;
  sessions: Array<{
    task: string;
    project: string | null;
    type: string;
    minutes: number;
    focus_rating: number | null;
    completed: boolean | null;
    interruptions: number;
    started_at: string;
  }>;
}

export interface DailyReview {
  summary: string;
  suggestions: string[];
}

// Writes the two or three sentence end of day brief and a single suggestion for
// tomorrow. The tone is a supportive colleague looking over the day with you,
// not a productivity coach with a whistle.
export async function generateDailyReview(
  input: DailyReviewInput
): Promise<DailyReview> {
  const response = await anthropic.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 500,
    system: `You write a short, honest end of day reflection for someone tracking their deep work. Two or three sentences, warm and specific to their actual day. Notice what went well before what did not. If it was a light day, treat that as fine, rest is part of the work. Never guilt trip. Refer to the person as "you".

Then give one or two concrete, gentle suggestions for tomorrow, each grounded in what today's data showed.

Return valid JSON, no prose outside it:
{
  "summary": string (2 to 3 sentences reflecting on the day),
  "suggestions": string[] (1 to 2 concrete things to try tomorrow)
}`,
    messages: [
      {
        role: 'user',
        content: `Here is today's deep work data:\n${JSON.stringify(input)}`,
      },
    ],
  });

  const raw = extractJson(firstText(response));
  try {
    const parsed = JSON.parse(raw) as Partial<DailyReview>;
    return {
      summary: parsed.summary ?? 'A day logged. Come back tomorrow and the picture keeps filling in.',
      suggestions: parsed.suggestions ?? [],
    };
  } catch {
    return {
      summary: 'A day logged. Come back tomorrow and the picture keeps filling in.',
      suggestions: [],
    };
  }
}
