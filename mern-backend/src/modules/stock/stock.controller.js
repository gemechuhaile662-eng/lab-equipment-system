import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function listStockLogs(req, res) {
  try {
    const { action, search } = req.query || {};

    let sql = `
      SELECT s.id, s.component_id, s.user_id, s.action, s.quantity, s.notes, s.created_at,
             c.part_code, c.name AS component_name, c.quantity AS current_quantity,
             u.full_name AS user_name
        FROM stock_logs s
        JOIN components c ON c.id = s.component_id
        JOIN users u ON u.id = s.user_id
       WHERE 1 = 1
    `;
    const params = [];

    if (action && ['IN', 'OUT'].includes(String(action).toUpperCase())) {
      sql += ` AND s.action = ?`;
      params.push(String(action).toUpperCase());
    }

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ` AND (c.part_code LIKE ? OR c.name LIKE ? OR u.full_name LIKE ? OR s.notes LIKE ?)`;
      params.push(term, term, term, term);
    }

    sql += ` ORDER BY s.id DESC`;

    const rows = await q(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error('listStockLogs error:', err.message);
    return res.status(500).json({ message: 'Failed to load stock logs' });
  }
}

export async function logStockMovement(req, res) {
  const { component_id, action, quantity, notes = '' } = req.body || {};
  const qty = Math.max(1, Number(quantity) || 0);
  const normalizedAction = String(action || '').toUpperCase();

  if (!component_id || !['IN', 'OUT'].includes(normalizedAction) || qty <= 0) {
    return res.status(400).json({ message: 'Component, valid action (IN/OUT), and positive quantity are required' });
  }

  try {
    const compRows = await q('SELECT * FROM components WHERE id = ?', [Number(component_id)]);
    const comp = compRows[0];
    if (!comp) {
      return res.status(404).json({ message: 'Component not found' });
    }

    if (normalizedAction === 'OUT' && comp.quantity < qty) {
      return res.status(400).json({ message: `Insufficient stock (available: ${comp.quantity})` });
    }

    const delta = normalizedAction === 'IN' ? qty : -qty;
    await q('UPDATE components SET quantity = quantity + ? WHERE id = ?', [delta, comp.id]);

    const result = await q(
      `INSERT INTO stock_logs (component_id, user_id, action, quantity, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [comp.id, req.user.id, normalizedAction, qty, notes.trim() || null]
    );
    const logId = result.insertId ?? result.lastInsertRowid;
    await logActivity(
      req.user.id,
      `STOCK_${normalizedAction}`,
      'component',
      comp.id,
      `${normalizedAction} ${qty}x ${comp.part_code}`
    );

    return res.status(201).json({
      id: logId,
      new_quantity: comp.quantity + delta,
    });
  } catch (err) {
    console.error('logStockMovement error:', err.message);
    return res.status(500).json({ message: 'Failed to log stock movement' });
  }
}
