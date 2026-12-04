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