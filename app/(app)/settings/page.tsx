import { redirect } from 'next/navigation';
import { getOrCreateProfile } from '@/lib/user-profile';
import PreferencesForm from '@/components/settings/PreferencesForm';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect('/login');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Tune the timer and goal to the way you actually work.
        </p>
      </div>
      <PreferencesForm profile={profile} />
    </div>
  );
}
