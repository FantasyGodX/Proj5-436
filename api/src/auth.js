import { admin } from './supabase.js';

// The bouncer. Runs before every protected route.
// No token or a made-up token -> 401. Never a 2xx, never a 500.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return res.status(401).json({ error: 'Missing bearer token' });
  }

  let result;
  try {
    // Asks Supabase Auth over the network whether this token is real and unexpired.
    result = await admin.auth.getUser(token);
  } catch (err) {
    console.error('auth check failed', err);
    return res.status(503).json({ error: 'Auth service unavailable' });
  }

  const { data, error } = result;
  if (error || !data?.user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  req.user = data.user; // verified identity: the ONLY source of ownership
  req.token = token; // forwarded to Supabase so RLS sees the same user
  next();
}
