# DeepWorkDesk

A focus and deep work session tracker for remote workers, freelancers and
students. Think of it as a gym tracker, but for cognitive work.

Before each session you say what you are working on and what "done" looks like.
You run a quiet, full-screen timer with ambient sound generated right in the
browser. Afterwards you rate your focus and note anything that pulled you away.
Over time Claude reads back the patterns, when you focus best, which conditions
help, and where the interruptions really come from.

## How it works

- **Set an intent.** Name the task, the success criteria, the session type and
  how long you want to go. A session starts with a plan, not a blank timer.
- **Focus.** A dark full-screen countdown ring, an optional rain, cafe or brown
  noise wash, a screen wake lock so your phone does not dim. Pause or end early
  whenever you need to.
- **Review.** Rate the session one to five, mark whether the task got done, and
  log any interruptions and where you were. Quick on purpose.
- **Break, then repeat.** Short breaks between sessions, a long break at the end
  of a cycle.
- **Look back.** A "Today" view with your daily goal, a GitHub style heat map of
  deep work over time with streaks, and an Insights page where Claude analyses
  your peak hours and best conditions.

## Tech stack

- Next.js 14 (App Router) and TypeScript in strict mode
- Supabase (Postgres with row level security) for data and auth
- Claude (`@anthropic-ai/sdk`) for the daily review and focus pattern analysis
- Web Audio API for ambient sound and timer chimes, no audio files, no requests
- Recharts for the peak hours chart
- Tailwind CSS, deployed on Vercel

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.

3. Copy `.env.local.example` to `.env.local` and fill in the values:

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   ANTHROPIC_API_KEY=
   ```

   The two `VAPID` keys are only needed once web push reminders are wired up and
   can be left blank in development.

4. Run the dev server:

   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run typecheck` — TypeScript, no emit
- `npm run lint` — Next.js ESLint

## Notes

DeepWorkDesk only ever knows what you choose to log. It does not block apps,
watch your screen or track billable hours. The AI features are reflective, they
hold up a mirror to your own data rather than telling you how to live.
