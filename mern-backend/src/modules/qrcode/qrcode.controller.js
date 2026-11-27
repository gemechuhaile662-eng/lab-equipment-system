import { q } from '../../config/db.js';

function buildPermissions(user, itemType) {
  const isAdmin = user?.role === 'Admin';
  const perms = Array.isArray(user?.permissions) ? user.permissions : [];
  const has = (code) => isAdmin || perms.includes(code);

  if (itemType === 'equipment') {
    return {
      can_borrow: has('borrowing:request'),
      can_report_maintenance: has('maintenance:manage'),
      can_add_stock: false,
    };
  }

  return {
    can_borrow: false,
    can_report_maintenance: false,
    can_add_stock: has('stock:manage'),
  };
}

export async function lookup(req, res) {
  try {
    const rawPayload = String(req.params.payload || '').trim();
    const parts = rawPayload.split(':');

    if (parts.length !== 2) {
      return res.status(400).json({ message: 'Invalid QR format. Use EQ:1 or CMP:1' });
    }

    const type = parts[0].trim().toUpperCase();
    const id = Number(parts[1].trim());

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid ID in QR code' });
    }

    if (type === 'EQ') {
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

      return res.json({
        item_type: 'equipment',
        item: rows[0],
        permissions: buildPermissions(req.user, 'equipment'),
      });
    }

    if (type === 'CMP') {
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

      return res.json({
        item_type: 'component',
        item: rows[0],
        permissions: buildPermissions(req.user, 'component'),
      });
    }

    return res.status(400).json({ message: 'Unknown QR type. Use EQ or CMP.' });
  } catch (err) {
    console.error('QR lookup error:', err.message);
    return res.status(500).json({ message: 'Server error during QR lookup' });
  }
}
