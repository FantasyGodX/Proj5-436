import { createClient } from '@supabase/supabase-js';

// Publishable key only. The secret key must never appear anywhere in the site.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);
