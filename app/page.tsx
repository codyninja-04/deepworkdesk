import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// Public landing page. If someone is already signed in, skip the pitch and drop
// them at their desk.
export default async function LandingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect('/focus');

  return (
    <main className="min-h-screen bg-background text-ink">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <span className="text-lg font-semibold tracking-tight">
          DeepWork<span className="text-focus">Desk</span>
        </span>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/login" className="text-muted transition hover:text-ink">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-focus px-4 py-2 font-medium text-background transition hover:opacity-90"
          >
            Get started
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16 pt-12 sm:pt-20">
        <p className="mb-4 inline-block rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
          A focus timer that learns how you work
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Deep work, tracked like{' '}
          <span className="text-focus">training</span>.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          Say what you are working on and what done looks like. Run a quiet
          full-screen timer with generated ambient sound. Rate the session and
          note what pulled you away. Over time, Claude reads back when and how
          you actually focus best.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/signup"
            className="rounded-lg bg-focus px-6 py-3 font-medium text-background transition hover:opacity-90"
          >
            Start your first session
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-border px-6 py-3 font-medium text-ink transition hover:bg-surface"
          >
            I already have an account
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-6 pb-20 sm:grid-cols-3">
        {[
          {
            title: 'Set an intent, then go',
            body: 'A session starts with a plan, not a blank timer. Name the task and what finished looks like, so you sit down knowing exactly what you are here to do.',
          },
          {
            title: 'A screen that gets out of the way',
            body: 'Dark, full-screen, one breathing ring counting down. Rain, cafe or brown noise generated right in the browser. Nothing to pull your eye away.',
          },
          {
            title: 'Patterns, not pressure',
            body: 'Rate focus, log distractions, and let Claude show you your peak hours, your best conditions and where the interruptions really come from.',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <h3 className="mb-2 font-medium text-ink">{card.title}</h3>
            <p className="text-sm leading-relaxed text-muted">{card.body}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-6 py-8 text-xs leading-relaxed text-muted">
          DeepWorkDesk is a personal focus and deep work tracker. It does not
          block apps or watch your screen. It only knows what you choose to log.
        </div>
      </footer>
    </main>
  );
}
