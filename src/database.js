const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'database.sqlite');
const SCHEMA_PATH = path.join(__dirname, '..', 'db', 'schema.sql');
const SEED_PATH = path.join(__dirname, '..', 'db', 'seed.json');

let dbPromise;

async function initDb() {
  const db = await open({
    filename: DB_PATH,
    driver: sqlite3.Database,
  });

  await db.exec('PRAGMA foreign_keys = ON;');

  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  await db.exec(schema);

  const row = await db.get('SELECT COUNT(*) as count FROM internships');
  if (row.count === 0 && fs.existsSync(SEED_PATH)) {
    const parsed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
    const seedData = Array.isArray(parsed) ? parsed : (parsed.internships || []);
    for (const item of seedData) {
      await db.run(
        `INSERT OR IGNORE INTO internships
         (id, title, domain, mode, location, skills, openings, duration_weeks, applications_open)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.title,
          item.domain,
          item.mode,
          item.location || 'Remote',
          JSON.stringify(item.skills || []),
          item.openings ?? 1,
          item.duration_weeks ?? 4,
          item.applications_open === false ? 0 : 1,
        ]
      );
    }
    console.log(`Auto-seeded ${seedData.length} internships into SQLite.`);
  }

  return db;
}

function getDb() {
  if (!dbPromise) {
    dbPromise = initDb();
  }
  return dbPromise;
}

module.exports = { getDb };