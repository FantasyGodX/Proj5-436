import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

// Admin client (secret key). Used ONLY to ask Supabase who a token belongs to.
// It bypasses RLS, so it is never used for reading or writing quests.
export const admin = createClient(url, secretKey, noSession);

// Anonymous client (publishable key, no token): reads public data, RLS still applies.
export const anon = createClient(url, publishableKey, noSession);

// Per-request client: publishable key + the caller's token.
// Postgres sees auth.uid() = that user, so RLS decides what the query may touch.
export function clientForUser(token) {
  return createClient(url, publishableKey, {
    ...noSession,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}
