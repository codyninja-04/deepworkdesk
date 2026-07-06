'use client';

import { createBrowserClient } from '@supabase/ssr';

// Browser side Supabase client, used by the auth pages and any client component
// that talks to the database directly. RLS keeps every user scoped to their own
// rows.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
