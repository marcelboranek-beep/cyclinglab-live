import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { products } from './butik';
export function db() {
  if (process.env.VERCEL) throw new Error('Pro Vercel je nutné připojit trvalou databázi.');
  const dir = process.env.CCL_DATA_DIR || path.join(process.cwd(), '.ccl-data');
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'butik.sqlite'));
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, kind TEXT NOT NULL, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL); CREATE TABLE IF NOT EXISTS meta (id TEXT PRIMARY KEY);');
  if (!db.prepare('SELECT id FROM meta WHERE id=?').get('seed')) {
    db.exec('BEGIN IMMEDIATE');
    for (const p of products) db.prepare('INSERT OR IGNORE INTO records VALUES (?, ?, ?)').run(p.id,'product',JSON.stringify(p));
    db.prepare('INSERT OR IGNORE INTO meta VALUES (?)').run('seed'); db.exec('COMMIT');
  }
  return db;
}
export function list(kind: string) { const d=db(); try {return d.prepare('SELECT data FROM records WHERE kind=? ORDER BY rowid DESC').all(kind).map(r=>JSON.parse(String(r.data)));} finally {d.close();} }
