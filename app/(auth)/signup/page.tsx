'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    // With email confirmation on there is no session yet. Otherwise go straight
    // into onboarding.
    if (data.session) {
      router.push('/onboarding');
      router.refresh();
      return;
    }
    setNotice('Check your inbox to confirm your email, then log in.');
    setLoading(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center text-2xl font-semibold">
          DeepWork<span className="text-focus">Desk</span>
        </Link>
        <div className="rounded-2xl border border-border bg-surface p-8">
          <h1 className="mb-1 text-xl font-semibold text-ink">
            Start doing deeper work
          </h1>
          <p className="mb-6 text-sm text-muted">
            Free to create. Your data stays yours.
          </p>
          {notice ? (
            <p className="rounded-lg border border-border bg-background p-4 text-sm text-ink">
              {notice}
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-muted">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-focus"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-ink outline-none focus:border-focus"
                />
              </div>
              {error && <p className="text-sm text-low">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-focus py-2.5 font-medium text-background transition hover:opacity-90 disabled:opacity-60"
              >
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>
          )}
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link href="/login" className="text-focus hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
