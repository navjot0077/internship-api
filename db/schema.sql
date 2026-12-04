DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS internships;

CREATE TABLE internships (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    domain TEXT NOT NULL,
    mode TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT 'Remote',
    skills TEXT NOT NULL DEFAULT '[]',
    openings INTEGER NOT NULL DEFAULT 1,
    duration_weeks INTEGER NOT NULL DEFAULT 4,
    applications_open INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    internship_id TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    applicant_email TEXT NOT NULL,
    portfolio_url TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (internship_id, applicant_email),
    FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE
);