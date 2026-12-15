// Runs schema.sql against PostgreSQL to create all tables
import fs from 'fs';
import pool from './db.js';

const sql = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

try {
  await pool.query(sql);
  console.log('Database schema initialized');
} catch (err) {
  console.error('Failed to initialize schema:', err.code || err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
