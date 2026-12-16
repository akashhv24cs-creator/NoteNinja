const { randomBytes } = require('node:crypto');
const path = require('node:path');
let database;

const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    _id text PRIMARY KEY, username text NOT NULL UNIQUE, email text NOT NULL UNIQUE,
    password text NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS notes (
    _id text PRIMARY KEY, "userId" text NOT NULL REFERENCES users(_id) ON DELETE CASCADE,
    title text NOT NULL, content text NOT NULL, category text NOT NULL,
    tags jsonb NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS files (
    _id text PRIMARY KEY, "fileId" text NOT NULL UNIQUE,
    "userId" text NOT NULL REFERENCES users(_id) ON DELETE CASCADE,
    metadata jsonb NOT NULL, shared boolean NOT NULL, body bytea NOT NULL,
    views integer NOT NULL DEFAULT 0, downloads integer NOT NULL DEFAULT 0,
    "uploadDate" timestamptz NOT NULL DEFAULT now()
  )`,
  'CREATE INDEX IF NOT EXISTS notes_owner ON notes ("userId", "createdAt" DESC)',
  'CREATE INDEX IF NOT EXISTS files_owner ON files ("userId", "uploadDate" DESC)'
];

async function connectDB({ test = false } = {}) {
  if (!test && process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    database = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 10000 });
    database.on('error', err => console.error('Idle database connection failed', err.code));
  } else {
    if (!test && (process.env.RENDER || process.env.NODE_ENV === 'production')) {
      throw new Error('Configure DATABASE_URL for production');
    }
    const { PGlite } = require('@electric-sql/pglite');
    database = new PGlite(test ? 'memory://' : path.resolve(__dirname, '../.postgres'));
  }
  for (const sql of schema) await database.query(sql);
}

const rows = async (sql, params) => (await database.query(sql, params)).rows;
const one = async (sql, params) => (await rows(sql, params))[0];
const id = () => randomBytes(12).toString('hex');
function tags(value) {
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch { value = value.split(','); }
  }
  return Array.isArray(value) ? [...new Set(value.map(v => String(v).trim()).filter(Boolean))] : [];
}
module.exports = { connectDB, rows, one, id, tags, close: () => database.end ? database.end() : database.close() };
