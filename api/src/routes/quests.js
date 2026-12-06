import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { anon, clientForUser } from '../supabase.js';

const router = Router();

const STATUSES = ['open', 'claimed', 'done'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Validates a body and returns only the fields a client may set.
// user_id is deliberately NOT here: ownership comes from the token.
function parseFields(body, { partial }) {
  const out = {};
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};

  if (b.title !== undefined || !partial) {
    if (typeof b.title !== 'string' || !b.title.trim() || b.title.length > 100) {
      errors.push('title is required (1-100 characters)');
    } else out.title = b.title.trim();
  }
  if (b.description !== undefined) {
    if (typeof b.description !== 'string' || b.description.length > 2000) {
      errors.push('description must be text up to 2000 characters');
    } else out.description = b.description;
  }
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) errors.push(`status must be one of ${STATUSES.join(', ')}`);
    else out.status = b.status;
  }
  if (partial && !errors.length && !Object.keys(out).length) errors.push('nothing to update');
  return { fields: out, errors };
}

function badId(req, res, next) {
  if (!UUID.test(req.params.id)) return res.status(404).json({ error: 'Quest not found' });
  next();
}

// PUBLIC read: anyone may browse the board.
router.get('/', async (_req, res) => {
  const { data, error } = await anon
    .from('quests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: 'Could not load quests' });
  res.json(data);
});

// Logged-in only: just my quests. Declared before '/:id' so "mine" is not read as an id.
router.get('/mine', requireAuth, async (req, res) => {
  const { data, error } = await clientForUser(req.token)
    .from('quests')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: 'Could not load your quests' });
  res.json(data);
});

router.post('/', requireAuth, async (req, res) => {
  const { fields, errors } = parseFields(req.body, { partial: false });
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  const { data, error } = await clientForUser(req.token)
    .from('quests')
    .insert({ ...fields, user_id: req.user.id }) // owner stamped from the verified token
    .select()
    .single();
  if (error) return res.status(500).json({ error: 'Could not create quest' });
  res.status(201).json(data);
});

router.patch('/:id', requireAuth, badId, async (req, res) => {
  const { fields, errors } = parseFields(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  // Defense in depth: the API filters by owner AND RLS enforces it in the database.
  const { data, error } = await clientForUser(req.token)
    .from('quests')
    .update(fields)
    .eq('id', req.params.id)
    .eq('user_id', req.user.id)
    .select();
  if (error) return res.status(500).json({ error: 'Could not update quest' });
  // Zero rows means it does not exist or is not yours. Same answer for both: 404.
  if (!data.length) return res.status(404).json({ error: 'Quest not found' });
  res.json(data[0]);
});

router.delete('/:id', requireAuth, badId, async (req, res) => {
  const { data, error } = await clientForUser(req.token)
    .from('quests')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id)
    .select();
  if (error) return res.status(500).json({ error: 'Could not delete quest' });
  if (!data.length) return res.status(404).json({ error: 'Quest not found' });
  res.status(204).end();
});

export default router;
