const path = require('path');
require('./config/loadEnv');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const { pool } = require('./config/db');
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const skillsRoutes = require('./routes/skills');
const projectsRoutes = require('./routes/projects');
const invitationsRoutes = require('./routes/invitations');
const candidatesRoutes = require('./routes/candidates');
const categoriesRoutes = require('./routes/categories');
const myRoutes = require('./routes/my');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = Number(process.env.PORT || 3000);

// ── CORS ──────────────────────────────────────────────────────────────────────
// Lock to the frontend origin in production. In development allow any origin.
const allowedOrigin = process.env.CORS_ORIGIN;
app.use(
  cors(
    allowedOrigin
      ? {
          origin: allowedOrigin,
          methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'Authorization'],
          credentials: true,
        }
      : {} // open in dev (no CORS_ORIGIN set)
  )
);

// ── Logging ───────────────────────────────────────────────────────────────────
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json());

// ── Static files ──────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── Rate limiting ─────────────────────────────────────────────────────────────
// Auth endpoints: stricter limit to prevent brute-force attacks.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 30 : 500, // 30 in prod, 500 in dev
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too_many_requests', message: 'Too many attempts, please try again later.' },
});

// General API limiter: loose limit to protect against abuse.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too_many_requests', message: 'Rate limit exceeded.' },
});

// ── API Router ────────────────────────────────────────────────────────────────
const api = express.Router();

api.use(apiLimiter);
api.use('/auth', authLimiter, authRoutes);
api.use('/profile', profileRoutes);
api.use('/skills', skillsRoutes);
api.use('/categories', categoriesRoutes);
api.use('/projects', projectsRoutes);
api.use('/invitations', invitationsRoutes);
api.use('/candidates', candidatesRoutes);
api.use('/my', myRoutes);
api.use('/admin', adminRoutes);

api.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1 AS ok');
    res.json({ ok: true, database: 'connected' });
  } catch (err) {
    const body = { ok: false, error: 'database_unavailable' };
    if (process.env.NODE_ENV !== 'production') {
      body.code = err.code;
      body.message = err.message;
    }
    res.status(503).json(body);
  }
});

app.use('/api', api);

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ error: 'server_error', message: err.message, stack: err.stack });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server listening on http://localhost:${PORT}`);
});

module.exports = app; // exported for testing
