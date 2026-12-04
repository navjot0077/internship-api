const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
require('dotenv').config();

async function seedDatabase() {
  const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'database.sqlite');
  const schemaPath = path.join(__dirname, 'schema.sql');
  const seedPath = path.join(__dirname, 'seed.json');

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  // Turn on foreign key rules in SQLite
  await db.exec('PRAGMA foreign_keys = ON;');

  // 1. Run schema.sql to build fresh tables
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  await db.exec(schemaSql);

  // 2. Read seed.json and insert each internship record
  const seedData = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));

  for (const item of seedData.internships) {
    await db.run(
      `INSERT INTO internships (id, title, domain, mode, location, skills, openings, duration_weeks, applications_open)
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
        item.applications_open ?? 1,
      ]
    );
  }

  console.log(`Database seeded successfully with ${seedData.internships.length} internships!`);
  await db.close();
}

seedDatabase().catch((err) => {
  console.error('Failed to seed database:', err.message);
  process.exit(1);
});