import mysql from 'mysql2/promise';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { ensureSchema, ensureRbacAndDefaults, seedRecords } from '../utils/seedData.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SQLITE_PATH = path.resolve(__dirname, '../../database/lab_inventory.sqlite');
const DB_NAME = process.env.DB_NAME || 'lab_inventory';
const MYSQL_UNREACHABLE_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EHOSTUNREACH',
  'ENETUNREACH',
]);

let mode = null; // 'mysql' | 'sqlite'
let mysqlPool = null;
let sqliteDb = null;
let initPromise = null;

function runSqlite(sql, params = []) {
  const trimmed = sql.trim().toUpperCase();
  if (trimmed.startsWith('PRAGMA') && !trimmed.includes('?')) {
    sqliteDb.exec(sql);
    return [];
  }
  const stmt = sqliteDb.prepare(sql);
  if (trimmed.startsWith('SELECT') || trimmed.startsWith('WITH')) {
    return stmt.all(...params).map((row) => ({ ...row }));
  }
  return stmt.run(...params);
}

async function runMysql(sql, params = []) {
  const [rows] = await mysqlPool.execute(sql, params);
  return rows;
}

async function initMysql() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASS || '';

  const bootstrapConn = await mysql.createConnection({
    host,
    user,
    password,
    connectTimeout: 2000,
  });

  try {
    await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
  } finally {
    await bootstrapConn.end();
  }

  mysqlPool = mysql.createPool({
    host,
    user,
    password,
    database: DB_NAME,
    connectTimeout: 2000,
  });

  await ensureSchema(runMysql, 'mysql');
  const [{ count }] = await runMysql('SELECT COUNT(*) AS count FROM users');
  if (Number(count) === 0) {
    await seedRecords(runMysql, 'mysql');
  } else {
    await ensureRbacAndDefaults(runMysql, 'mysql');
  }

  mode = 'mysql';
  console.log(`Connected to MySQL (${DB_NAME})`);
}

async function initSqlite() {
  fs.mkdirSync(path.dirname(SQLITE_PATH), { recursive: true });
  sqliteDb = new DatabaseSync(SQLITE_PATH);
  await ensureSchema(async (sql, params) => runSqlite(sql, params), 'sqlite');
  const [{ count }] = runSqlite('SELECT COUNT(*) AS count FROM users');
  if (Number(count) === 0) {
    await seedRecords(async (sql, params) => runSqlite(sql, params), 'sqlite');
    console.log('Seeded local SQLite database with default Admin (admin@lab.local / Admin@123).');
  } else {
    await ensureRbacAndDefaults(async (sql, params) => runSqlite(sql, params), 'sqlite');
  }
  mode = 'sqlite';
  console.log(`Using local SQLite database at ${SQLITE_PATH}`);
}

export async function initDb() {
  if (mode) return mode;
  if (!initPromise) {
    initPromise = (async () => {
      if (process.env.DB_CLIENT === 'sqlite') {
        await initSqlite();
        return mode;
      }
      try {
        await initMysql();
      } catch (err) {
        if (!MYSQL_UNREACHABLE_CODES.has(err.code)) {
          throw err;
        }
        console.warn(`MySQL unavailable (${err.code}); falling back to local SQLite database.`);
        await initSqlite();
      }
      return mode;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function q(sql, params = []) {
  await initDb();
  return mode === 'mysql' ? runMysql(sql, params) : runSqlite(sql, params);
}

export async function checkDbHealth() {
  const activeMode = await initDb();
  await q('SELECT 1');
  return { ok: true, db: activeMode };
}

export async function reseedDb() {
  const activeMode = await initDb();
  const queryFn = activeMode === 'mysql' ? runMysql : async (sql, params) => runSqlite(sql, params);
  await ensureSchema(queryFn, activeMode);
  await seedRecords(queryFn, activeMode);
  return activeMode;
}

export async function closeDb() {
  if (mysqlPool) {
    await mysqlPool.end();
    mysqlPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  mode = null;
  initPromise = null;
}
