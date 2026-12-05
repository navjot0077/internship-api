const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const { getDb } = require('./database');
const {
  formatInternship,
  validateInternshipInput,
  validateApplicationInput,
} = require('./validators');

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Security headers (Helmet)
app.use(helmet());

// 2. CORS and JSON body parsing (with size limit to prevent huge payload attacks)
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// 3. Rate limiters
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // max 100 requests per 15 mins per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    error: { message: 'Too many requests. Please try again later.' },
    data: null,
    pagination: null,
  },
});

const applyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // stricter limit for application submissions
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    error: { message: 'Too many application attempts. Please wait before trying again.' },
    data: null,
    pagination: null,
  },
});

app.use('/api', apiLimiter);

// 4. Serve frontend files from the "public" folder
app.use(express.static(path.join(__dirname, '..', 'public')));

// Safe request logger: logs method, path, status, and duration only (no PII or secrets)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} -> ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Helper for predictable response envelope
function sendSuccess(res, statusCode, data, pagination = null) {
  return res.status(statusCode).json({
    status: 'success',
    data,
    pagination,
  });
}

function sendError(res, statusCode, message, details = null) {
  const payload = {
    status: 'error',
    error: { message },
    data: null,
    pagination: null,
  };
  if (details) {
    payload.error.details = details;
  }
  return res.status(statusCode).json(payload);
}

// Health check
// Health check (verifies DB connectivity and reports uptime)
app.get('/api/health', async (req, res) => {
  try {
    const db = await getDb();
    await db.get('SELECT 1');
    return sendSuccess(res, 200, {
      ok: true,
      service: 'internship-api',
      database: 'connected',
      uptime_seconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return sendError(res, 503, 'Service unavailable: database check failed.');
  }
});

// 1. LIST internships (supports search, domain/mode filters, and pagination)
app.get('/api/internships', async (req, res) => {
  try {
    const db = await getDb();

    const search = (req.query.q || req.query.search || '').trim().toLowerCase();
    const domain = (req.query.domain || '').trim();
    const mode = (req.query.mode || '').trim();

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(LOWER(title) LIKE ? OR LOWER(domain) LIKE ? OR LOWER(location) LIKE ? OR LOWER(skills) LIKE ?)');
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    if (domain) {
      conditions.push('LOWER(domain) = LOWER(?)');
      params.push(domain);
    }

    if (mode) {
      conditions.push('LOWER(mode) = LOWER(?)');
      params.push(mode);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = await db.get(
      `SELECT COUNT(*) as total FROM internships ${whereClause}`,
      params
    );
    const total = countRow.total;
    const totalPages = Math.ceil(total / limit) || 1;

    const rows = await db.all(
      `SELECT * FROM internships ${whereClause} ORDER BY id ASC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const formatted = rows.map(formatInternship);

    return sendSuccess(res, 200, formatted, {
      page,
      limit,
      total,
      totalPages,
    });
  } catch (err) {
    console.error('Error listing internships:', err.message);
    return sendError(res, 500, 'Failed to fetch internships.');
  }
});

// 2. DETAIL: Get a single internship by ID
app.get('/api/internships/:id', async (req, res) => {
  try {
    const db = await getDb();
    const row = await db.get('SELECT * FROM internships WHERE id = ?', [req.params.id]);

    if (!row) {
      return sendError(res, 404, `Internship with ID '${req.params.id}' was not found.`);
    }

    return sendSuccess(res, 200, formatInternship(row));
  } catch (err) {
    console.error('Error fetching internship:', err.message);
    return sendError(res, 500, 'Failed to fetch internship details.');
  }
});

// 3. CREATE: Add a new internship
app.post('/api/internships', async (req, res) => {
  try {
    const errors = validateInternshipInput(req.body, false);
    if (errors.length > 0) {
      return sendError(res, 400, 'Validation failed.', errors);
    }

    const db = await getDb();

    let id = req.body.id ? String(req.body.id).trim() : null;
    if (!id) {
      const countRow = await db.get('SELECT COUNT(*) as count FROM internships');
      const nextNum = 101 + countRow.count;
      id = `INT-${nextNum}`;
    }

    const existing = await db.get('SELECT id FROM internships WHERE id = ?', [id]);
    if (existing) {
      return sendError(res, 409, `An internship with ID '${id}' already exists.`);
    }

    const title = req.body.title.trim();
    const domain = req.body.domain.trim();
    const mode = req.body.mode;
    const location = (req.body.location || 'Remote').trim();
    const skills = JSON.stringify(req.body.skills || []);
    const openings = req.body.openings ?? 1;
    const durationWeeks = req.body.duration_weeks ?? 4;
    const applicationsOpen = req.body.applications_open === false ? 0 : 1;

    await db.run(
      `INSERT INTO internships (id, title, domain, mode, location, skills, openings, duration_weeks, applications_open)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title, domain, mode, location, skills, openings, durationWeeks, applicationsOpen]
    );

    const created = await db.get('SELECT * FROM internships WHERE id = ?', [id]);
    return sendSuccess(res, 201, formatInternship(created));
  } catch (err) {
    console.error('Error creating internship:', err.message);
    return sendError(res, 500, 'Failed to create internship.');
  }
});

// 4. UPDATE: Edit an existing internship
app.put('/api/internships/:id', async (req, res) => {
  try {
    const db = await getDb();
    const existing = await db.get('SELECT * FROM internships WHERE id = ?', [req.params.id]);

    if (!existing) {
      return sendError(res, 404, `Internship with ID '${req.params.id}' was not found.`);
    }

    const errors = validateInternshipInput(req.body, true);
    if (errors.length > 0) {
      return sendError(res, 400, 'Validation failed.', errors);
    }

    const title = req.body.title !== undefined ? req.body.title.trim() : existing.title;
    const domain = req.body.domain !== undefined ? req.body.domain.trim() : existing.domain;
    const mode = req.body.mode !== undefined ? req.body.mode : existing.mode;
    const location = req.body.location !== undefined ? req.body.location.trim() : existing.location;
    const skills = req.body.skills !== undefined ? JSON.stringify(req.body.skills) : existing.skills;
    const openings = req.body.openings !== undefined ? req.body.openings : existing.openings;
    const durationWeeks =
      req.body.duration_weeks !== undefined ? req.body.duration_weeks : existing.duration_weeks;
    const applicationsOpen =
      req.body.applications_open !== undefined
        ? req.body.applications_open ? 1 : 0
        : existing.applications_open;

    await db.run(
      `UPDATE internships
       SET title = ?, domain = ?, mode = ?, location = ?, skills = ?, openings = ?, duration_weeks = ?, applications_open = ?
       WHERE id = ?`,
      [title, domain, mode, location, skills, openings, durationWeeks, applicationsOpen, req.params.id]
    );

    const updated = await db.get('SELECT * FROM internships WHERE id = ?', [req.params.id]);
    return sendSuccess(res, 200, formatInternship(updated));
  } catch (err) {
    console.error('Error updating internship:', err.message);
    return sendError(res, 500, 'Failed to update internship.');
  }
});

// 5. DELETE: Remove an internship
app.delete('/api/internships/:id', async (req, res) => {
  try {
    const db = await getDb();
    const existing = await db.get('SELECT * FROM internships WHERE id = ?', [req.params.id]);

    if (!existing) {
      return sendError(res, 404, `Internship with ID '${req.params.id}' was not found.`);
    }

    await db.run('DELETE FROM internships WHERE id = ?', [req.params.id]);
    return sendSuccess(res, 200, { deleted: true, id: req.params.id });
  } catch (err) {
    console.error('Error deleting internship:', err.message);
    return sendError(res, 500, 'Failed to delete internship.');
  }
});

// 6. APPLY: Submit a student application to an internship (with stricter rate limit)
app.post('/api/internships/:id/apply', applyLimiter, async (req, res) => {
  try {
    const db = await getDb();
    const internship = await db.get('SELECT * FROM internships WHERE id = ?', [req.params.id]);

    if (!internship) {
      return sendError(res, 404, `Internship with ID '${req.params.id}' was not found.`);
    }

    if (!internship.applications_open) {
      return sendError(res, 400, 'Applications are currently closed for this internship.');
    }

    const errors = validateApplicationInput(req.body);
    if (errors.length > 0) {
      return sendError(res, 400, 'Application validation failed.', errors);
    }

    const name = req.body.applicant_name.trim();
    const email = req.body.applicant_email.trim().toLowerCase();
    const portfolioUrl = req.body.portfolio_url ? req.body.portfolio_url.trim() : null;

    const duplicate = await db.get(
      'SELECT id FROM applications WHERE internship_id = ? AND LOWER(applicant_email) = ?',
      [req.params.id, email]
    );
    if (duplicate) {
      return sendError(res, 409, 'You have already applied to this internship with this email.');
    }

    const result = await db.run(
      `INSERT INTO applications (internship_id, applicant_name, applicant_email, portfolio_url)
       VALUES (?, ?, ?, ?)`,
      [req.params.id, name, email, portfolioUrl]
    );

    return sendSuccess(res, 201, {
      application_id: result.lastID,
      internship_id: req.params.id,
      status: 'submitted',
    });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE constraint failed')) {
      return sendError(res, 409, 'You have already applied to this internship with this email.');
    }
    console.error('Error submitting application:', err.message);
    return sendError(res, 500, 'Failed to submit application.');
  }
});

// Handle unknown API routes cleanly
app.use('/api', (req, res) => {
  return sendError(res, 404, `Route ${req.method} ${req.path} not found.`);
});

// Handle invalid JSON syntax in request body
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'Invalid JSON format in request body.');
  }
  return sendError(res, 500, 'Unexpected server error.');
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;