# Internship Board REST API

A Node.js, Express, and SQLite REST API for managing student internship listings and applications. Built with input validation, search/filtering, pagination, consistent response envelopes, and safe request logging.

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express
- **Database:** SQLite (`sqlite3` + `sqlite`)
- **Config:** `dotenv`, `cors`

## Project Structure
```text
internship-api/
├── db/
│   ├── schema.sql        # SQLite tables (internships, applications)
│   ├── seed.json         # Starter internship records (INT-101 to INT-105)
│   └── seed.js           # Script to initialize and seed the database
├── src/
│   ├── database.js       # SQLite connection helper
│   ├── validators.js     # Input, email, and URL validation rules
│   └── server.js         # Express routes, pagination, and error handling
├── .env.example          # Environment variable template (no secrets)
├── .gitignore
└── package.json

## Frontend Integration & Security (Task 04)

- **Connected Frontend (`public/`):** Served directly at `http://localhost:3000` with live search, work-mode filtering, loading/error/retry states, and a client- + server-validated application modal.
- **Security Controls:** Protected with `helmet` headers, `express-rate-limit`, `100kb` JSON body limits, XSS-safe DOM rendering, and parameterized SQLite queries. See `SECURITY.md` for the full checklist.

## Automated Test Report

Run the integration and security test suite with:
```bash
npm test