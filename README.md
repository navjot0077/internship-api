# Full-Stack Responsive Internship Board

A deployed, full-stack internship listing and application platform built with a framework-free responsive frontend (`HTML`, `CSS`, `JavaScript`) and a hardened `Node.js` + `Express` + `SQLite` REST API.

## Live Application & Health Check
- **Live App:** [https://internship-api-sehq.onrender.com](https://internship-api-sehq.onrender.com)
- **API Health Check:** [https://internship-api-sehq.onrender.com/api/health](https://internship-api-sehq.onrender.com/api/health)
- **Security Documentation:** [`SECURITY.md`](./SECURITY.md)

## Key Features
- **Complete User Journey & Mobile Experience:** Responsive internship cards, real-time keyword search, domain filtering, empty/error states, and full mobile layout support (`public/`).
- **REST API & Auto-Seeding Database:** Express API backed by SQLite with automatic schema initialization and seed loading on startup (`db/` and `src/`).
- **Observability & Health Checks:** Structured request logging and a live `/api/health` endpoint reporting service status, database connectivity, uptime, and timestamp.
- **Security Hardening:** Configured with `Helmet` security headers, request rate limiting, strict input validation, and environment variable isolation (`.env.example`).

## Quality Assurance & Test Evidence
- **Regression & API Tests:** Automated test suite located in the [`tests/`](./tests) directory verifying API endpoints, validation rules, and error handling (`npm test`).
- **Health Check Verification:** Verified live endpoint at `/api/health` returning `"status": "success"` and `"database": "connected"`.
- **Accessibility Checks:** Semantic HTML landmarks, paired form labels, keyboard focus visibility (`:focus-visible`), and `aria-live` status updates tested via keyboard navigation.
- **Mobile & Performance Checks:** Verified responsive layouts across mobile (360px), tablet (768px), and desktop viewports with zero framework overhead.
- **Security Checks:** Audited headers (`Helmet`), rate limiting, and sanitized data handling documented in [`SECURITY.md`](./SECURITY.md).

## Project Structure
```text
internship-api/
├── db/              # SQLite schema, seed data, and auto-seeding logic
├── public/          # Responsive frontend (HTML, CSS, vanilla JS)
├── src/             # Express server, routes, logging, health check, validators
├── tests/           # Automated regression and API test suite
├── SECURITY.md      # Security controls and verification notes
├── .env.example     # Safe environment variable template
└── package.json     # Dependencies and scripts
