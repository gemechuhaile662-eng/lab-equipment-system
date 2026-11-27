import QRCode from 'qrcode';
import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

const VALID_STATUSES = ['available', 'under_maintenance', 'damaged', 'retired'];

export async function listEquipment(req, res) {
  try {
    const { search, lab_id, status, category } = req.query || {};

    let sql = `
      SELECT e.id, e.asset_code, e.name, e.category, e.lab_id,
             l.name AS lab_name, e.quantity, e.available_qty, e.status, e.created_at
        FROM equipment e
        LEFT JOIN labs l ON l.id = e.lab_id
       WHERE 1 = 1
    `;
    const params = [];

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ` AND (e.asset_code LIKE ? OR e.name LIKE ? OR e.category LIKE ?)`;
      params.push(term, term, term);
    }

    if (lab_id) {
      sql += ` AND e.lab_id = ?`;
      params.push(Number(lab_id));
    }

    if (status && VALID_STATUSES.includes(status)) {
      sql += ` AND e.status = ?`;
      params.push(status);
    }

    if (category && String(category).trim()) {
      sql += ` AND e.category = ?`;
      params.push(String(category).trim());
    }

    sql += ` ORDER BY e.id DESC`;

    const rows = await q(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error('listEquipment error:', err.message);
    return res.status(500).json({ message: 'Failed to load equipment' });
  }
}

export async function getEquipmentById(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q(
      `SELECT e.id, e.asset_code, e.name, e.category, e.lab_id,
              l.name AS lab_name, e.quantity, e.available_qty, e.status, e.created_at
         FROM equipment e
         LEFT JOIN labs l ON l.id = e.lab_id
        WHERE e.id = ?`,
      [id]
    );
    if (!rows[0]) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    return res.json(rows[0]);
  } catch (err) {
    console.error('getEquipmentById error:', err.message);
    return res.status(500).json({ message: 'Failed to load equipment item' });
  }
}

export async function getEquipmentQr(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q(
      `SELECT e.id, e.asset_code, e.name, e.category, l.name AS lab_name, e.status
         FROM equipment e
         LEFT JOIN labs l ON l.id = e.lab_id
        WHERE e.id = ?`,
      [id]
    );
    const item = rows[0];
    if (!item) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    const qrPayload = JSON.stringify({
      id: item.id,
      asset_code: item.asset_code,
      name: item.name,
    });
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      color: { dark: '#0F172A', light: '#FFFFFF' },
      width: 240,
      margin: 2,
    });
    return res.json({ ...item, qrDataUrl });
  } catch (err) {
    console.error('getEquipmentQr error:', err.message);
    return res.status(500).json({ message: 'Failed to generate QR code' });
  }
}

export async function createEquipment(req, res) {
  const { asset_code, name, category = null, lab_id = null, quantity = 1, available_qty, status = 'available' } = req.body || {};

  if (!name?.trim() || !asset_code?.trim()) {
    return res.status(400).json({ message: 'Asset code and equipment name are required' });
  }
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Invalid equipment status' });
  }

  const totalQty = Math.max(1, Number(quantity) || 1);
  const availQty = available_qty !== undefined ? Math.min(totalQty, Math.max(0, Number(available_qty) || 0)) : totalQty;

  try {
    const result = await q(
      `INSERT INTO equipment (asset_code, name, category, lab_id, quantity, available_qty, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [asset_code.trim(), name.trim(), category?.trim() || null, lab_id ? Number(lab_id) : null, totalQty, availQty, status]
    );
    const newId = result.insertId ?? result.lastInsertRowid;
    const created = await q(
      `SELECT e.*, l.name AS lab_name FROM equipment e LEFT JOIN labs l ON l.id = e.lab_id WHERE e.id = ?`,
      [newId]
    );
    await logActivity(req.user.id, 'EQUIPMENT_CREATE', 'equipment', newId, `Registered ${asset_code.trim()} (${name.trim()})`);
    return res.status(201).json(created[0] || { message: 'Equipment created' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ message: 'Asset code already exists' });
    }
    console.error('createEquipment error:', err.message);
    return res.status(500).json({ message: 'Failed to create equipment' });
  }
}

export async function updateEquipment(req, res) {
  const id = Number(req.params.id);
  try {
    const existingRows = await q('SELECT * FROM equipment WHERE id = ?', [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    const {
      asset_code = existing.asset_code,
      name = existing.name,
      category = existing.category,
      lab_id = existing.lab_id,
      quantity = existing.quantity,
      available_qty = existing.available_qty,
      status = existing.status,
    } = req.body || {};

    if (!String(name).trim() || !String(asset_code).trim()) {
      return res.status(400).json({ message: 'Asset code and equipment name are required' });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid equipment status' });
    }

    const totalQty = Math.max(0, Number(quantity));
    const availQty = Math.min(totalQty, Math.max(0, Number(available_qty)));

    await q(
      `UPDATE equipment
          SET asset_code = ?, name = ?, category = ?, lab_id = ?, quantity = ?, available_qty = ?, status = ?
        WHERE id = ?`,
      [
        String(asset_code).trim(),
        String(name).trim(),
        category ? String(category).trim() : null,
        lab_id ? Number(lab_id) : null,
        totalQty,
        availQty,
        status,
        id,
      ]
    );
    const updated = await q(
      `SELECT e.*, l.name AS lab_name FROM equipment e LEFT JOIN labs l ON l.id = e.lab_id WHERE e.id = ?`,
      [id]
    );
    await logActivity(req.user.id, 'EQUIPMENT_UPDATE', 'equipment', id, `Updated ${String(asset_code).trim()}`);
    return res.json(updated[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ message: 'Asset code already exists' });
    }
    console.error('updateEquipment error:', err.message);
    return res.status(500).json({ message: 'Failed to update equipment' });
  }
}

export async function deleteEquipment(req, res) {
  const id = Number(req.params.id);
  try {
    const existing = await q('SELECT id FROM equipment WHERE id = ?', [id]);
    if (!existing[0]) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    await q('DELETE FROM equipment WHERE id = ?', [id]);
    await logActivity(req.user.id, 'EQUIPMENT_DELETE', 'equipment', id, `Deleted equipment #${id}`);
    return res.json({ message: 'Equipment deleted', id });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ message: 'Cannot delete equipment referenced by borrowing or maintenance records' });
    }
    console.error('deleteEquipment error:', err.message);
    return res.status(500).json({ message: 'Failed to delete equipment' });
  }
}
