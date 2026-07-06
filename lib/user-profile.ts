import { createClient } from '@/lib/supabase/server';
import type { UserProfile } from '@/lib/types';

// Fetches the signed in user's profile row, creating a default one on first
// sight. Everything downstream can assume a profile exists. Returns null only
// when there is no authenticated user at all.
export async function getOrCreateProfile(): Promise<UserProfile | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: existing } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) return existing as UserProfile;

  const { data: created } = await supabase
    .from('user_profiles')
    .insert({ user_id: user.id })
    .select('*')
    .single();

  return (created as UserProfile) ?? null;
}

// Onboarding is considered done once a work_type has been chosen. Keeping the
// signal on an existing column means there is no extra flag to keep in sync.
export function isOnboarded(profile: UserProfile): boolean {
  return profile.work_type !== null;
}
