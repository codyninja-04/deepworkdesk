import { redirect } from 'next/navigation';
import { getOrCreateProfile, isOnboarded } from '@/lib/user-profile';
import OnboardingForm from '@/components/onboarding/OnboardingForm';

// Sits outside the (app) group so it does not trigger the layout's onboarding
// redirect. Guards auth itself, and skips ahead if it is already done.
export default async function OnboardingPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect('/login');
  if (isOnboarded(profile)) redirect('/focus');

  return (
    <main className="min-h-screen bg-background px-6 py-12 text-ink">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm text-focus">Welcome to DeepWorkDesk</p>
        <h1 className="mt-1 text-2xl font-semibold">Set up your desk</h1>
        <p className="mt-2 text-muted">
          A few quick questions so your sessions and daily goal fit the way you
          actually work. You can change all of this later in settings.
        </p>
        <div className="mt-8">
          <OnboardingForm />
        </div>
      </div>
    </main>
  );
}
