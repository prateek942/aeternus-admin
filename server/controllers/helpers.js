// Shared validation and Postgres error helpers
export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return !Number.isNaN(Date.parse(value));
}

export function parsePagination(query, defaultLimit) {
  const page = query.page ? Number(query.page) : 1;
  const limit = query.limit ? Number(query.limit) : defaultLimit;

  if (!Number.isInteger(page) || page < 1) {
    return { error: 'page must be a positive integer' };
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return { error: 'limit must be between 1 and 100' };
  }
  return { page, limit, offset: (page - 1) * limit };
}

export function sendDbError(res, err, label) {
  console.error(`${label}:`, err.code || err.message);

  if (err.code === '23505') {
    return res.status(409).json({ error: 'Duplicate value already exists' });
  }
  if (err.code === '23514' || err.code === '22P02' || err.code === '22007' || err.code === '22008') {
    return res.status(400).json({ error: 'Invalid input value' });
  }
  return res.status(500).json({ error: 'Internal server error' });
}
