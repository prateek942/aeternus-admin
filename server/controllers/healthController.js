// Runs a quick SQL query to confirm the database is up
import pool from '../db.js';

export async function checkHealth(req, res) {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ ok: true, time: result.rows[0].now });
  } catch (err) {
    console.error('DB health check failed:', err.code || err.message);
    res.status(500).json({ ok: false, error: 'Database connection failed' });
  }
}
