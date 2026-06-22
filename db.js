const fs = require("fs");
const path = require("path");
const sqlite3 = require("sqlite3");
const { open } = require("sqlite");

const dataDir = path.join(__dirname, "data");
const dbPath = path.join(dataDir, "app.sqlite");

async function initDb() {
  fs.mkdirSync(dataDir, { recursive: true });

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      google_id TEXT UNIQUE NOT NULL,
      display_name TEXT,
      email TEXT,
      photo_url TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const columns = await db.all("PRAGMA table_info(users)");
  const hasRoleColumn = columns.some((column) => column.name === "role");

  if (!hasRoleColumn) {
    await db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user';");
  }

  return db;
}

async function upsertGoogleUser(db, profile, role = "user") {
  const googleId = profile.id;
  const displayName = profile.displayName || null;
  const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
  const photoUrl = profile.photos && profile.photos[0] ? profile.photos[0].value : null;

  await db.run(
    `
      INSERT INTO users (google_id, display_name, email, photo_url, role, updated_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(google_id)
      DO UPDATE SET
        display_name = excluded.display_name,
        email = excluded.email,
        photo_url = excluded.photo_url,
        updated_at = CURRENT_TIMESTAMP;
    `,
    [googleId, displayName, email, photoUrl, role]
  );

  return db.get(
    `
      SELECT id, google_id AS googleId, display_name AS displayName, email, photo_url AS photoUrl, role,
             created_at AS createdAt, updated_at AS updatedAt
      FROM users
      WHERE google_id = ?
    `,
    [googleId]
  );
}

async function findUserByGoogleId(db, googleId) {
  return db.get(
    `
      SELECT id, google_id AS googleId, display_name AS displayName, email, photo_url AS photoUrl, role,
             created_at AS createdAt, updated_at AS updatedAt
      FROM users
      WHERE google_id = ?
    `,
    [googleId]
  );
}

async function listUsers(db) {
  return db.all(`
    SELECT id, google_id AS googleId, display_name AS displayName, email, photo_url AS photoUrl, role,
           created_at AS createdAt, updated_at AS updatedAt
    FROM users
    ORDER BY datetime(updated_at) DESC
  `);
}

async function updateUserRole(db, id, role) {
  await db.run(
    `
      UPDATE users
      SET role = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    [role, id]
  );

  return db.get(
    `
      SELECT id, google_id AS googleId, display_name AS displayName, email, photo_url AS photoUrl, role,
             created_at AS createdAt, updated_at AS updatedAt
      FROM users
      WHERE id = ?
    `,
    [id]
  );
}

module.exports = {
  initDb,
  upsertGoogleUser,
  findUserByGoogleId,
  listUsers,
  updateUserRole,
};
