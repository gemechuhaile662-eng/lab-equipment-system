import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function listComponents(req, res) {
  try {
    const { search, lab_id, type, low_stock } = req.query || {};

    let sql = `
      SELECT c.id, c.part_code, c.name, c.type, c.lab_id,
             l.name AS lab_name, c.quantity, c.min_quantity, c.unit, c.created_at
        FROM components c
        LEFT JOIN labs l ON l.id = c.lab_id
       WHERE 1 = 1
    `;
    const params = [];

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ` AND (c.part_code LIKE ? OR c.name LIKE ? OR c.type LIKE ?)`;
      params.push(term, term, term);
    }

    if (lab_id) {
      sql += ` AND c.lab_id = ?`;
      params.push(Number(lab_id));
    }

    if (type && String(type).trim()) {
      sql += ` AND c.type = ?`;
      params.push(String(type).trim());
    }

    if (low_stock === 'true') {
      sql += ` AND c.quantity < c.min_quantity`;
    }

    sql += ` ORDER BY c.id DESC`;

    const rows = await q(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error('listComponents error:', err.message);
    return res.status(500).json({ message: 'Failed to load components' });
  }
}

export async function getComponentById(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q(
      `SELECT c.id, c.part_code, c.name, c.type, c.lab_id,
              l.name AS lab_name, c.quantity, c.min_quantity, c.unit, c.created_at
         FROM components c
         LEFT JOIN labs l ON l.id = c.lab_id
        WHERE c.id = ?`,
      [id]
    );
    if (!rows[0]) {
      return res.status(404).json({ message: 'Component not found' });
    }
    return res.json(rows[0]);
  } catch (err) {
    console.error('getComponentById error:', err.message);
    return res.status(500).json({ message: 'Failed to load component' });
  }
}

export async function createComponent(req, res) {
  const { part_code, name, type, lab_id = null, quantity = 0, min_quantity = 10, unit = 'pcs' } = req.body || {};

  if (!part_code?.trim() || !name?.trim() || !type?.trim()) {
    return res.status(400).json({ message: 'Part code, name, and type are required' });
  }

  try {
    const result = await q(
      `INSERT INTO components (part_code, name, type, lab_id, quantity, min_quantity, unit)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        part_code.trim(),
        name.trim(),
        type.trim(),
        lab_id ? Number(lab_id) : null,
        Math.max(0, Number(quantity) || 0),
        Math.max(0, Number(min_quantity) || 0),
        unit?.trim() || 'pcs',
      ]
    );
    const newId = result.insertId ?? result.lastInsertRowid;
    const created = await q(
      `SELECT c.*, l.name AS lab_name FROM components c LEFT JOIN labs l ON l.id = c.lab_id WHERE c.id = ?`,
      [newId]
    );
    await logActivity(req.user.id, 'COMPONENT_CREATE', 'component', newId, `Added ${part_code.trim()} (${name.trim()})`);
    return res.status(201).json(created[0] || { message: 'Component created' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ message: 'Part code already exists' });
    }
    console.error('createComponent error:', err.message);
    return res.status(500).json({ message: 'Failed to create component' });
  }
}

export async function updateComponent(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q('SELECT * FROM components WHERE id = ?', [id]);
    const existing = rows[0];
    if (!existing) {
      return res.status(404).json({ message: 'Component not found' });
    }

    const {
      part_code = existing.part_code,
      name = existing.name,
      type = existing.type,
      lab_id = existing.lab_id,
      quantity = existing.quantity,
      min_quantity = existing.min_quantity,
      unit = existing.unit,
    } = req.body || {};

    if (!String(part_code).trim() || !String(name).trim() || !String(type).trim()) {
      return res.status(400).json({ message: 'Part code, name, and type are required' });
    }

    const nextQty = Math.max(0, Number(quantity));
    const nextMin = Math.max(0, Number(min_quantity));

    await q(
      `UPDATE components
          SET part_code = ?, name = ?, type = ?, lab_id = ?, quantity = ?, min_quantity = ?, unit = ?
        WHERE id = ?`,
      [
        String(part_code).trim(),
        String(name).trim(),
        String(type).trim(),
        lab_id ? Number(lab_id) : null,
        nextQty,
        nextMin,
        String(unit).trim() || 'pcs',
        id,
      ]
    );
    const updated = await q(
      `SELECT c.*, l.name AS lab_name FROM components c LEFT JOIN labs l ON l.id = c.lab_id WHERE c.id = ?`,
      [id]
    );
    await logActivity(req.user.id, 'COMPONENT_UPDATE', 'component', id, `Updated ${String(part_code).trim()} (qty: ${nextQty})`);
    return res.json(updated[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ message: 'Part code already exists' });
    }
    console.error('updateComponent error:', err.message);
    return res.status(500).json({ message: 'Failed to update component' });
  }
}

export async function deleteComponent(req, res) {
  const id = Number(req.params.id);
  try {
    const existing = await q('SELECT id FROM components WHERE id = ?', [id]);
    if (!existing[0]) {
      return res.status(404).json({ message: 'Component not found' });
    }
    await q('DELETE FROM components WHERE id = ?', [id]);
    await logActivity(req.user.id, 'COMPONENT_DELETE', 'component', id, `Deleted component #${id}`);
    return res.json({ message: 'Component deleted', id });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ message: 'Cannot delete component referenced by stock logs' });
    }
    console.error('deleteComponent error:', err.message);
    return res.status(500).json({ message: 'Failed to delete component' });
  }
}
