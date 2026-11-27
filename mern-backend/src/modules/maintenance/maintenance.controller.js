import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function listMaintenance(req, res) {
  try {
    const { status, search } = req.query || {};

    let sql = `
      SELECT m.id, m.equipment_id, m.technician_id, m.type, m.status, m.notes, m.performed_at,
             e.asset_code, e.name AS equipment_name,
             u.full_name AS technician_name
        FROM maintenance_records m
        JOIN equipment e ON e.id = m.equipment_id
        JOIN users u ON u.id = m.technician_id
       WHERE 1 = 1
    `;
    const params = [];

    if (status && ['pending', 'in_progress', 'completed'].includes(status)) {
      sql += ` AND m.status = ?`;
      params.push(status);
    }

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ` AND (e.asset_code LIKE ? OR e.name LIKE ? OR u.full_name LIKE ? OR m.notes LIKE ?)`;
      params.push(term, term, term, term);
    }

    sql += ` ORDER BY m.id DESC`;

    const rows = await q(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error('listMaintenance error:', err.message);
    return res.status(500).json({ message: 'Failed to load maintenance records' });
  }
}

export async function createMaintenance(req, res) {
  const { equipment_id, type = 'repair', status = 'in_progress', notes = '' } = req.body || {};

  if (!equipment_id) {
    return res.status(400).json({ message: 'Equipment is required' });
  }
  if (!['repair', 'calibration', 'inspection'].includes(type)) {
    return res.status(400).json({ message: 'Invalid maintenance type' });
  }
  if (!['pending', 'in_progress', 'completed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid maintenance status' });
  }

  try {
    const eqRows = await q('SELECT * FROM equipment WHERE id = ?', [Number(equipment_id)]);
    const eq = eqRows[0];
    if (!eq) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    const result = await q(
      `INSERT INTO maintenance_records (equipment_id, technician_id, type, status, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [eq.id, req.user.id, type, status, notes.trim() || null]
    );
    const id = result.insertId ?? result.lastInsertRowid;

    const nextEquipStatus = status === 'completed' ? 'available' : 'under_maintenance';
    await q('UPDATE equipment SET status = ? WHERE id = ?', [nextEquipStatus, eq.id]);
    await logActivity(req.user.id, 'MAINTENANCE_CREATE', 'maintenance', id, `${type} (${status}) for ${eq.asset_code}`);

    return res.status(201).json({ id, status });
  } catch (err) {
    console.error('createMaintenance error:', err.message);
    return res.status(500).json({ message: 'Failed to log maintenance record' });
  }
}

export async function updateMaintenanceStatus(req, res) {
  const id = Number(req.params.id);
  const { status, notes } = req.body || {};
  if (!['pending', 'in_progress', 'completed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid maintenance status' });
  }

  try {
    const rows = await q('SELECT * FROM maintenance_records WHERE id = ?', [id]);
    const rec = rows[0];
    if (!rec) {
      return res.status(404).json({ message: 'Maintenance record not found' });
    }

    const nextNotes = notes !== undefined ? (String(notes).trim() || null) : rec.notes;
    await q('UPDATE maintenance_records SET status = ?, notes = ? WHERE id = ?', [status, nextNotes, id]);
    const nextEquipStatus = status === 'completed' ? 'available' : 'under_maintenance';
    await q('UPDATE equipment SET status = ? WHERE id = ?', [nextEquipStatus, rec.equipment_id]);
    await logActivity(req.user.id, 'MAINTENANCE_UPDATE', 'maintenance', id, `Updated maintenance #${id} to ${status}`);
    return res.json({ id, status, notes: nextNotes });
  } catch (err) {
    console.error('updateMaintenanceStatus error:', err.message);
    return res.status(500).json({ message: 'Failed to update maintenance status' });
  }
}
