// Simulates live solar power output every 5 seconds and broadcasts updates over WebSocket
import { WebSocket } from 'ws';
import pool from './db.js';

export function startSimulator(wss) {
  let busy = false;

  async function tick() {
    if (busy) return;
    busy = true;

    try {
      // Update all operational plants to 55%-95% of their installed capacity in one query
      const { rows } = await pool.query(
        `UPDATE plants
         SET current_output_mw = ROUND((capacity_mw * (0.55 + RANDOM() * 0.40))::numeric, 2),
             updated_at = NOW()
         WHERE status = 'Operational'
         RETURNING id, current_output_mw::float AS current_output_mw`
      );

      const message = JSON.stringify({ type: 'power_updates', plants: rows });
      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      }
    } catch (err) {
      console.error('Simulator tick failed:', err.code || err.message);
    } finally {
      busy = false;
    }
  }

  return setInterval(tick, 5000);
}
