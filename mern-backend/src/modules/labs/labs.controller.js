import { q } from '../../config/db.js';

export async function listLabs(_req, res) {
  try {
    const rows = await q(
      `SELECT l.id, l.name, l.code, l.location, l.created_at,
              (SELECT COUNT(*) FROM equipment e WHERE e.lab_id = l.id) AS equipment_count,
              (SELECT COUNT(*) FROM components c WHERE c.lab_id = l.id) AS component_count
         FROM labs l
        ORDER BY l.id ASC`
    );
    return res.json(rows);
  } catch (err) {
    console.error('listLabs error:', err.message);
    return res.status(500).json({ message: 'Failed to load laboratories' });
  }
}

export async function createLab(req, res) {
  const { name, code, location = null } = req.body || {};
  if (!name?.trim() || !code?.trim()) {
    return res.status(400).json({ message: 'Lab name and code are required' });
  }
  try {
    const result = await q('INSERT INTO labs (name, code, location) VALUES (?, ?, ?)', [
      name.trim(),
      code.trim().toUpperCase(),
      location?.trim() || null,
    ]);
    const rows = await q('SELECT * FROM labs WHERE id = ?', [result.insertId ?? result.lastInsertRowid]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ message: 'Lab name or code already exists' });
    }
    return res.status(500).json({ message: 'Failed to create laboratory' });
  }
}
