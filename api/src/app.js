import express from 'express';
import cors from 'cors';
import questsRouter from './routes/quests.js';

const app = express();

// CORS allow list: only the origins named in CORS_ORIGINS (live site + localhost).
// No wildcard. Requests with no Origin header (curl, server-to-server) are not browsers,
// so CORS does not apply to them; the bouncer protects those routes instead.
const allowed = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowed.includes(origin)) return cb(null, true);
      cb(null, false); // no CORS headers: the browser blocks the response
    },
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);

app.use(express.json({ limit: '10kb' }));

app.get('/', (_req, res) => res.json({ name: 'Quest Board API', health: '/health', quests: '/quests' }));
app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/quests', questsRouter);

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// Malformed JSON and other client errors should not look like server crashes.
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Body too large' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

export default app;
