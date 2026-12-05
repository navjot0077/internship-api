# Security Checklist — Internship Board Integration

- [x] **Parameterized SQL Queries:** All SQLite queries in `src/server.js` use `?` placeholders to prevent SQL injection.
- [x] **Secure HTTP Headers:** `helmet` middleware is enabled globally to set protective headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options`, etc.).
- [x] **Rate Limiting:** `express-rate-limit` restricts general `/api` traffic to 100 requests per 15 minutes and `/apply` submissions to 20 requests per 15 minutes per IP.
- [x] **Request Body Size Limit:** `express.json({ limit: '100kb' })` prevents oversized payload attacks.
- [x] **Client & Server Input Validation:** Both `public/app.js` and `src/validators.js` enforce required names (min 2 chars), valid email formats, and safe `http://` or `https://` URLs (blocking `javascript:` and `data:` links).
- [x] **XSS Protection:** Frontend rendering in `public/app.js` escapes all API text with `escapeHtml()` before inserting it into the DOM.
- [x] **Duplicate Prevention:** Database `UNIQUE (internship_id, applicant_email)` constraint and server checks return `409 Conflict` on duplicate applications.
- [x] **Safe Logging & Secrets:** Logs only method, path, status, and response time (no PII or secrets). `.env` and `database.sqlite` are excluded via `.gitignore`.