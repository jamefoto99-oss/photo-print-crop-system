const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const { DEFAULT_SHOP_SETTINGS } = require("../config/presets");

let pool;
let initPromise;

function getDatabaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

function createPool() {
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    throw new Error("ยังไม่ได้ตั้งค่า DATABASE_URL สำหรับ Supabase/PostgreSQL");
  }

  pool = new Pool({
    connectionString,
    ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
    max: Number(process.env.PG_POOL_MAX || 5),
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000
  });

  try {
    const { attachDatabasePool } = require("@vercel/functions");
    attachDatabasePool(pool);
  } catch {
    // Running outside Vercel is fine; pg still manages the pool locally.
  }

  return pool;
}

function getPool() {
  return pool || createPool();
}

async function query(text, params = []) {
  return getPool().query(text, params);
}

async function one(text, params = []) {
  const { rows } = await query(text, params);
  return rows[0] || null;
}

async function many(text, params = []) {
  const { rows } = await query(text, params);
  return rows;
}

async function withTransaction(callback) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await callback({
      query: (text, params = []) => client.query(text, params),
      one: async (text, params = []) => {
        const { rows } = await client.query(text, params);
        return rows[0] || null;
      },
      many: async (text, params = []) => {
        const { rows } = await client.query(text, params);
        return rows;
      }
    });
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function migrateSettingsDefaults() {
  const row = await one("SELECT settings_json FROM shop_settings WHERE id = 1");
  if (!row) return;

  try {
    const settings = JSON.parse(row.settings_json);
    settings.caption = { ...DEFAULT_SHOP_SETTINGS.caption, ...(settings.caption || {}) };
    if (settings.caption.align === "center" && !settings.caption.text) {
      settings.caption.align = "right";
    }
    if (settings.caption.offset == null) {
      settings.caption.offset = DEFAULT_SHOP_SETTINGS.caption.offset;
    }
    await query("UPDATE shop_settings SET settings_json = $1, updated_at = NOW() WHERE id = 1", [JSON.stringify(settings)]);
  } catch {
    await query("UPDATE shop_settings SET settings_json = $1, updated_at = NOW() WHERE id = 1", [JSON.stringify(DEFAULT_SHOP_SETTINGS)]);
  }
}

async function seedAdmin() {
  const adminUsername = process.env.ADMIN_USERNAME || "admin";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin1234";
  const existingAdmin = await one("SELECT id FROM users WHERE username = $1", [adminUsername]);
  if (existingAdmin) {
    await query("UPDATE users SET allow_multi_device = 1 WHERE id = $1 AND role = 'admin'", [existingAdmin.id]);
    return;
  }

  const hash = bcrypt.hashSync(adminPassword, 12);
  await query(
    "INSERT INTO users (username, password_hash, role, active, allow_multi_device, store_name) VALUES ($1, $2, 'admin', 1, 1, $3)",
    [adminUsername, hash, "Admin"]
  );
  console.log(`Seeded admin account: ${adminUsername}`);
}

async function initDatabase() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    await query(schema);
    await query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS store_name TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS allow_multi_device INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS bound_device_id TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS device_bound_at TIMESTAMPTZ;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS active_session_id TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    `);
    await query(`
      INSERT INTO shop_settings (id, settings_json)
      VALUES (1, $1)
      ON CONFLICT (id) DO NOTHING
    `, [JSON.stringify(DEFAULT_SHOP_SETTINGS)]);
    await migrateSettingsDefaults();
    await seedAdmin();
  })();

  try {
    await initPromise;
  } catch (error) {
    initPromise = null;
    throw error;
  }

  return initPromise;
}

module.exports = { initDatabase, query, one, many, withTransaction };
