// Plant CRUD, filtering, maintenance logs, and alerts
import pool from '../db.js';
import { parseId, isValidDate, parsePagination, sendDbError } from './helpers.js';

const PLANT_STATUSES = ['Operational', 'Maintenance', 'Offline', 'Under Construction'];

function validatePlant(body) {
  if (typeof body.name !== 'string' || !body.name.trim()) return 'name is required';
  if (typeof body.location !== 'string' || !body.location.trim()) return 'location is required';
  if (typeof body.plant_code !== 'string' || !body.plant_code.trim()) return 'plant_code is required';

  const capacity = Number(body.capacity_mw);
  if (!Number.isFinite(capacity) || capacity <= 0) {
    return 'capacity_mw must be a positive number';
  }
  if (!PLANT_STATUSES.includes(body.status)) {
    return `status must be one of: ${PLANT_STATUSES.join(', ')}`;
  }

  if (body.current_output_mw !== undefined && body.current_output_mw !== null) {
    const output = Number(body.current_output_mw);
    if (!Number.isFinite(output) || output < 0) {
      return 'current_output_mw must be 0 or greater';
    }
  }
  if (body.commissioned_on && !isValidDate(body.commissioned_on)) {
    return 'commissioned_on must be YYYY-MM-DD';
  }
  if (body.latitude !== undefined && body.latitude !== null && body.latitude !== '') {
    const lat = Number(body.latitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return 'latitude must be between -90 and 90';
    }
  }
  if (body.longitude !== undefined && body.longitude !== null && body.longitude !== '') {
    const lng = Number(body.longitude);
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      return 'longitude must be between -180 and 180';
    }
  }

  return null;
}

export async function getPlants(req, res) {
  try {
    const paging = parsePagination(req.query, 10);
    if (paging.error) return res.status(400).json({ error: paging.error });

    const where = [];
    const values = [];

    const search = req.query.search?.trim();
    if (search) {
      values.push(`%${search}%`);
      where.push(`(name ILIKE $${values.length} OR location ILIKE $${values.length})`);
    }

    const status = req.query.status?.trim();
    if (status) {
      if (!PLANT_STATUSES.includes(status)) {
        return res.status(400).json({ error: `status must be one of: ${PLANT_STATUSES.join(', ')}` });
      }
      values.push(status);
      where.push(`status = $${values.length}`);
    }

    const filterSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRes = await pool.query(`SELECT COUNT(*) FROM plants ${filterSql}`, values);
    const dataRes = await pool.query(
      `SELECT * FROM plants ${filterSql} ORDER BY id ASC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, paging.limit, paging.offset]
    );

    res.json({
      data: dataRes.rows,
      total: Number(countRes.rows[0].count),
      page: paging.page,
      limit: paging.limit,
    });
  } catch (err) {
    return sendDbError(res, err, 'getPlants');
  }
}

export async function getPlantById(req, res) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid plant id' });

    const { rows } = await pool.query('SELECT * FROM plants WHERE id = $1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Plant not found' });

    res.json(rows[0]);
  } catch (err) {
    return sendDbError(res, err, 'getPlantById');
  }
}

export async function createPlant(req, res) {
  try {
    const body = req.body || {};
    const error = validatePlant(body);
    if (error) return res.status(400).json({ error });

    const { rows } = await pool.query(
      `INSERT INTO plants
        (name, location, capacity_mw, status, plant_code, commissioned_on, latitude, longitude, current_output_mw)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        body.name.trim(),
        body.location.trim(),
        Number(body.capacity_mw),
        body.status,
        body.plant_code.trim(),
        body.commissioned_on || null,
        body.latitude === '' || body.latitude == null ? null : Number(body.latitude),
        body.longitude === '' || body.longitude == null ? null : Number(body.longitude),
        body.current_output_mw === '' || body.current_output_mw == null ? 0 : Number(body.current_output_mw),
      ]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    return sendDbError(res, err, 'createPlant');
  }
}

export async function updatePlant(req, res) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid plant id' });
    if (!req.body || !Object.keys(req.body).length) {
      return res.status(400).json({ error: 'Request body cannot be empty' });
    }

    const existing = await pool.query('SELECT * FROM plants WHERE id = $1', [id]);
    if (!existing.rows.length) return res.status(404).json({ error: 'Plant not found' });

    const current = existing.rows[0];
    const next = {
      ...current,
      commissioned_on: current.commissioned_on?.toISOString().slice(0, 10) ?? null,
      ...req.body,
    };

    const error = validatePlant(next);
    if (error) return res.status(400).json({ error });

    const { rows } = await pool.query(
      `UPDATE plants
       SET name = $1, location = $2, capacity_mw = $3, status = $4, plant_code = $5,
           commissioned_on = $6, latitude = $7, longitude = $8, current_output_mw = $9,
           updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [
        next.name.trim(),
        next.location.trim(),
        Number(next.capacity_mw),
        next.status,
        next.plant_code.trim(),
        next.commissioned_on || null,
        next.latitude === '' || next.latitude == null ? null : Number(next.latitude),
        next.longitude === '' || next.longitude == null ? null : Number(next.longitude),
        next.current_output_mw === '' || next.current_output_mw == null ? 0 : Number(next.current_output_mw),
        id,
      ]
    );

    res.json(rows[0]);
  } catch (err) {
    return sendDbError(res, err, 'updatePlant');
  }
}

export async function deletePlant(req, res) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid plant id' });

    const { rows } = await pool.query('DELETE FROM plants WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Plant not found' });

    res.json({ message: 'Plant deleted', id: rows[0].id });
  } catch (err) {
    return sendDbError(res, err, 'deletePlant');
  }
}

export async function getPlantMaintenanceLogs(req, res) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid plant id' });

    const plant = await pool.query('SELECT id FROM plants WHERE id = $1', [id]);
    if (!plant.rows.length) return res.status(404).json({ error: 'Plant not found' });

    const { rows } = await pool.query(
      `SELECT m.*, a.name AS asset_name
       FROM maintenance_logs m
       LEFT JOIN assets a ON a.id = m.asset_id
       WHERE m.plant_id = $1
       ORDER BY m.performed_on DESC, m.id DESC`,
      [id]
    );

    res.json({ data: rows });
  } catch (err) {
    return sendDbError(res, err, 'getPlantMaintenanceLogs');
  }
}

export async function getPlantAlerts(req, res) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid plant id' });

    const plant = await pool.query('SELECT id FROM plants WHERE id = $1', [id]);
    if (!plant.rows.length) return res.status(404).json({ error: 'Plant not found' });

    const { rows } = await pool.query(
      `SELECT al.*, a.name AS asset_name
       FROM alerts al
       LEFT JOIN assets a ON a.id = al.asset_id
       WHERE al.plant_id = $1
       ORDER BY al.resolved ASC, al.created_at DESC, al.id DESC`,
      [id]
    );

    res.json({ data: rows });
  } catch (err) {
    return sendDbError(res, err, 'getPlantAlerts');
  }
}
