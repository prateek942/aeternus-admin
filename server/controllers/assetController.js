// Asset listing, creation, updates, and deletion
import pool from '../db.js';
import { parseId, isValidDate, parsePagination, sendDbError } from './helpers.js';

const ASSET_STATUSES = ['Operational', 'Under Maintenance', 'Faulty'];

function validateAsset(body) {
  if (typeof body.name !== 'string' || !body.name.trim()) return 'name is required';
  if (typeof body.type !== 'string' || !body.type.trim()) return 'type is required';
  if (typeof body.serial_no !== 'string' || !body.serial_no.trim()) return 'serial_no is required';
  if (!ASSET_STATUSES.includes(body.status)) {
    return `status must be one of: ${ASSET_STATUSES.join(', ')}`;
  }
  if (body.installed_on && !isValidDate(body.installed_on)) {
    return 'installed_on must be YYYY-MM-DD';
  }
  if (body.last_activity && Number.isNaN(Date.parse(body.last_activity))) {
    return 'last_activity must be a valid timestamp';
  }
  return null;
}

export async function getPlantAssets(req, res) {
  try {
    const plantId = parseId(req.params.id);
    if (!plantId) return res.status(400).json({ error: 'Invalid plant id' });

    const plant = await pool.query('SELECT id FROM plants WHERE id = $1', [plantId]);
    if (!plant.rows.length) return res.status(404).json({ error: 'Plant not found' });

    const paging = parsePagination(req.query, 6);
    if (paging.error) return res.status(400).json({ error: paging.error });

    const where = ['plant_id = $1'];
    const values = [plantId];

    const search = req.query.search?.trim();
    if (search) {
      values.push(`%${search}%`);
      where.push(`(name ILIKE $${values.length} OR serial_no ILIKE $${values.length} OR location ILIKE $${values.length})`);
    }

    const status = req.query.status?.trim();
    if (status) {
      if (!ASSET_STATUSES.includes(status)) {
        return res.status(400).json({ error: `status must be one of: ${ASSET_STATUSES.join(', ')}` });
      }
      values.push(status);
      where.push(`status = $${values.length}`);
    }

    const type = req.query.type?.trim();
    if (type) {
      values.push(type);
      where.push(`type ILIKE $${values.length}`);
    }

    const filterSql = `WHERE ${where.join(' AND ')}`;
    const countRes = await pool.query(`SELECT COUNT(*) FROM assets ${filterSql}`, values);
    const dataRes = await pool.query(
      `SELECT * FROM assets ${filterSql} ORDER BY id ASC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, paging.limit, paging.offset]
    );

    res.json({
      data: dataRes.rows,
      total: Number(countRes.rows[0].count),
      page: paging.page,
      limit: paging.limit,
    });
  } catch (err) {
    return sendDbError(res, err, 'getPlantAssets');
  }
}

export async function createAsset(req, res) {
  try {
    const plantId = parseId(req.params.id);
    if (!plantId) return res.status(400).json({ error: 'Invalid plant id' });

    const plant = await pool.query('SELECT id FROM plants WHERE id = $1', [plantId]);
    if (!plant.rows.length) return res.status(404).json({ error: 'Plant not found' });

    const body = req.body || {};
    const error = validateAsset(body);
    if (error) return res.status(400).json({ error });

    const { rows } = await pool.query(
      `INSERT INTO assets
        (plant_id, name, type, status, serial_no, location, installed_on, last_activity, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, NOW()), $9)
       RETURNING *`,
      [
        plantId,
        body.name.trim(),
        body.type.trim(),
        body.status,
        body.serial_no.trim(),
        body.location?.trim() || null,
        body.installed_on || null,
        body.last_activity || null,
        body.image_url?.trim() || null,
      ]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    return sendDbError(res, err, 'createAsset');
  }
}

export async function updateAsset(req, res) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid asset id' });
    if (!req.body || !Object.keys(req.body).length) {
      return res.status(400).json({ error: 'Request body cannot be empty' });
    }

    const existing = await pool.query('SELECT * FROM assets WHERE id = $1', [id]);
    if (!existing.rows.length) return res.status(404).json({ error: 'Asset not found' });

    const current = existing.rows[0];
    const next = {
      ...current,
      installed_on: current.installed_on?.toISOString().slice(0, 10) ?? null,
      last_activity: current.last_activity?.toISOString() ?? null,
      ...req.body,
    };

    const error = validateAsset(next);
    if (error) return res.status(400).json({ error });

    const { rows } = await pool.query(
      `UPDATE assets
       SET name = $1, type = $2, status = $3, serial_no = $4, location = $5,
           installed_on = $6, last_activity = COALESCE($7, last_activity), image_url = $8
       WHERE id = $9
       RETURNING *`,
      [
        next.name.trim(),
        next.type.trim(),
        next.status,
        next.serial_no.trim(),
        next.location?.trim() || null,
        next.installed_on || null,
        next.last_activity || null,
        next.image_url?.trim() || null,
        id,
      ]
    );

    res.json(rows[0]);
  } catch (err) {
    return sendDbError(res, err, 'updateAsset');
  }
}

export async function deleteAsset(req, res) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid asset id' });

    const { rows } = await pool.query('DELETE FROM assets WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Asset not found' });

    res.json({ message: 'Asset deleted', id: rows[0].id });
  } catch (err) {
    return sendDbError(res, err, 'deleteAsset');
  }
}
