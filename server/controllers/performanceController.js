// Performance KPIs, chart series, and detailed log rows
import pool from '../db.js';
import { parseId, isValidDate, sendDbError } from './helpers.js';

export async function getPerformance(req, res) {
  try {
    const where = [];
    const values = [];

    let plantId = null;
    if (req.query.plantId) {
      plantId = parseId(req.query.plantId);
      if (!plantId) return res.status(400).json({ error: 'Invalid plantId' });
      values.push(plantId);
      where.push(`pl.plant_id = $${values.length}`);
    }

    const from = req.query.from?.trim() || '';
    if (from) {
      if (!isValidDate(from)) return res.status(400).json({ error: 'from must be YYYY-MM-DD' });
      values.push(from);
      where.push(`pl.log_date >= $${values.length}`);
    }

    const to = req.query.to?.trim() || '';
    if (to) {
      if (!isValidDate(to)) return res.status(400).json({ error: 'to must be YYYY-MM-DD' });
      values.push(to);
      where.push(`pl.log_date <= $${values.length}`);
    }

    if (from && to && from > to) {
      return res.status(400).json({ error: 'from date cannot be after to date' });
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const plantWhere = plantId ? 'WHERE id = $1' : '';
    const plantValues = plantId ? [plantId] : [];

    const [kpiLogs, kpiPlants, dailySeries, plantEfficiency, logs] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(ROUND((SUM(pl.energy_kwh) / 1000.0)::numeric, 2), 0)::float AS total_energy_mwh,
           COALESCE(ROUND(AVG(pl.efficiency_pct)::numeric, 2), 0)::float AS avg_efficiency_pct
         FROM performance_logs pl
         ${whereClause}`,
        values
      ),
      pool.query(
        `SELECT
           COALESCE(MAX(current_output_mw), 0)::float AS peak_output_mw,
           COUNT(*) FILTER (WHERE status = 'Operational')::int AS active_plants
         FROM plants
         ${plantWhere}`,
        plantValues
      ),
      pool.query(
        `SELECT
           TO_CHAR(pl.log_date, 'YYYY-MM-DD') AS log_date,
           ROUND((SUM(pl.energy_kwh) / 1000.0)::numeric, 2)::float AS energy_mwh,
           ROUND(AVG(pl.efficiency_pct)::numeric, 2)::float AS avg_efficiency_pct
         FROM performance_logs pl
         ${whereClause}
         GROUP BY pl.log_date
         ORDER BY pl.log_date ASC`,
        values
      ),
      pool.query(
        `SELECT
           p.id AS plant_id,
           p.name AS plant_name,
           ROUND(AVG(pl.efficiency_pct)::numeric, 2)::float AS avg_efficiency_pct,
           ROUND((SUM(pl.energy_kwh) / 1000.0)::numeric, 2)::float AS total_energy_mwh,
           CASE WHEN AVG(pl.efficiency_pct) >= 80 THEN 'Optimal' ELSE 'Suboptimal' END AS status
         FROM performance_logs pl
         JOIN plants p ON p.id = pl.plant_id
         ${whereClause}
         GROUP BY p.id, p.name
         ORDER BY avg_efficiency_pct DESC`,
        values
      ),
      pool.query(
        `SELECT
           pl.id,
           pl.plant_id,
           p.name AS plant_name,
           p.plant_code,
           TO_CHAR(pl.log_date, 'YYYY-MM-DD') AS log_date,
           pl.energy_kwh::float AS energy_kwh,
           pl.efficiency_pct::float AS efficiency_pct,
           CASE WHEN pl.efficiency_pct >= 80 THEN 'Optimal' ELSE 'Suboptimal' END AS status
         FROM performance_logs pl
         JOIN plants p ON p.id = pl.plant_id
         ${whereClause}
         ORDER BY pl.log_date DESC, p.name ASC`,
        values
      ),
    ]);

    res.json({
      summary: {
        total_energy_mwh: kpiLogs.rows[0].total_energy_mwh,
        avg_efficiency_pct: kpiLogs.rows[0].avg_efficiency_pct,
        peak_output_mw: kpiPlants.rows[0].peak_output_mw,
        active_plants: kpiPlants.rows[0].active_plants,
      },
      daily_energy: dailySeries.rows,
      efficiency_by_plant: plantEfficiency.rows,
      logs: logs.rows,
    });
  } catch (err) {
    return sendDbError(res, err, 'getPerformance');
  }
}
