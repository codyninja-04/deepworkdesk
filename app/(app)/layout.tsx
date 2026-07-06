import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getOrCreateProfile, isOnboarded } from '@/lib/user-profile';
import NavLink from '@/components/shell/NavLink';
import SignOutButton from '@/components/shell/SignOutButton';

// Shared chrome for every signed in page. Guards auth, makes sure a profile row
// exists, and sends anyone who has not finished onboarding to do that first.
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getOrCreateProfile();
  if (!profile) redirect('/login');
  if (!isOnboarded(profile)) redirect('/onboarding');

  return (
    <div className="min-h-screen bg-background text-ink">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-8">
            <Link href="/focus" className="text-lg font-semibold">
              DeepWork<span className="text-focus">Desk</span>
            </Link>
            <nav className="hidden items-center gap-6 text-sm md:flex">
              <NavLink href="/focus">Focus</NavLink>
              <NavLink href="/dashboard">Today</NavLink>
              <NavLink href="/history">History</NavLink>
              <NavLink href="/insights">Insights</NavLink>
              <NavLink href="/settings">Settings</NavLink>
            </nav>
          </div>
          <SignOutButton />
        </div>
        {/* Compact nav for small screens. */}
        <nav className="flex items-center gap-5 overflow-x-auto border-t border-border px-6 py-2 text-sm md:hidden">
          <NavLink href="/focus">Focus</NavLink>
          <NavLink href="/dashboard">Today</NavLink>
          <NavLink href="/history">History</NavLink>
          <NavLink href="/insights">Insights</NavLink>
          <NavLink href="/settings">Settings</NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
