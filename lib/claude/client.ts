import Anthropic from '@anthropic-ai/sdk';

// One shared Claude client for the whole app. DeepWorkDesk uses Claude to read
// back patterns in your own work data, never to nag or moralise, and that tone
// is set in the system prompts rather than here.
export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

// The current workhorse model. Quick enough for an end of day review and sharp
// enough to notice a real pattern in a pile of session rows.
export const CLAUDE_MODEL = 'claude-sonnet-5';

// Pulls the first text block out of a Claude response, or an empty string if
// there was not one. Saves every caller repeating the same content[0] dance.
export function firstText(message: {
  content: Array<{ type: string; text?: string }>;
}): string {
  const block = message.content.find((b) => b.type === 'text');
  return block?.text ?? '';
}

// Claude sometimes wraps JSON in prose or a ```json fence. This digs the object
// out so JSON.parse does not choke on the surrounding text.
export function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    return text.slice(start, end + 1);
  }
  return text.trim();
}
