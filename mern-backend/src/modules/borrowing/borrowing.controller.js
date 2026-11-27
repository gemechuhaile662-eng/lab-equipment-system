import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function listBorrowings(req, res) {
  try {
    const isPrivileged = ['Admin', 'Storekeeper', 'Technician'].includes(req.user.role);
    const { status, search } = req.query || {};

    let sql = `
      SELECT b.id, b.equipment_id, b.borrower_id, b.quantity, b.due_date, b.purpose,
             b.status, b.returned_at, b.return_condition, b.created_at,
             e.asset_code, e.name AS equipment_name,
             u.full_name AS borrower_name, u.email AS borrower_email
        FROM borrowings b
        JOIN equipment e ON e.id = b.equipment_id
        JOIN users u ON u.id = b.borrower_id
       WHERE 1 = 1
    `;
    const params = [];

    if (!isPrivileged) {
      sql += ` AND b.borrower_id = ?`;
      params.push(req.user.id);
    }

    if (status && ['pending', 'approved', 'rejected', 'issued', 'returned'].includes(status)) {
      sql += ` AND b.status = ?`;
      params.push(status);
    }

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ` AND (e.asset_code LIKE ? OR e.name LIKE ? OR u.full_name LIKE ?)`;
      params.push(term, term, term);
    }

    sql += ` ORDER BY b.id DESC`;

    const rows = await q(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error('listBorrowings error:', err.message);
    return res.status(500).json({ message: 'Failed to load borrowing records' });
  }
}

export async function requestBorrow(req, res) {
  const { equipment_id, quantity = 1, due_date, purpose = '' } = req.body || {};
  const qty = Math.max(1, Number(quantity) || 1);

  if (!equipment_id || !due_date) {
    return res.status(400).json({ message: 'Equipment and due date are required' });
  }

  try {
    const eqRows = await q('SELECT * FROM equipment WHERE id = ?', [Number(equipment_id)]);
    const eq = eqRows[0];
    if (!eq) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    if (eq.available_qty < qty) {
      return res.status(400).json({ message: `Only ${eq.available_qty} unit(s) available` });
    }

    const result = await q(
      `INSERT INTO borrowings (equipment_id, borrower_id, quantity, due_date, purpose, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [eq.id, req.user.id, qty, due_date, purpose.trim() || null]
    );
    const id = result.insertId ?? result.lastInsertRowid;
    await logActivity(req.user.id, 'BORROW_REQUEST', 'borrowing', id, `Requested ${qty}x ${eq.asset_code}`);
    return res.status(201).json({ id, status: 'pending' });
  } catch (err) {
    console.error('requestBorrow error:', err.message);
    return res.status(500).json({ message: 'Failed to submit borrow request' });
  }
}

export async function approveBorrow(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q('SELECT * FROM borrowings WHERE id = ?', [id]);
    const b = rows[0];
    if (!b) return res.status(404).json({ message: 'Borrow record not found' });
    if (b.status !== 'pending') return res.status(400).json({ message: 'Only pending requests can be approved' });

    await q('UPDATE borrowings SET status = ?, approved_by = ? WHERE id = ?', ['approved', req.user.id, id]);
    await logActivity(req.user.id, 'BORROW_APPROVE', 'borrowing', id, `Approved borrow request #${id}`);
    return res.json({ id, status: 'approved' });
  } catch {
    return res.status(500).json({ message: 'Failed to approve request' });
  }
}

export async function rejectBorrow(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q('SELECT * FROM borrowings WHERE id = ?', [id]);
    const b = rows[0];
    if (!b) return res.status(404).json({ message: 'Borrow record not found' });
    if (b.status !== 'pending') return res.status(400).json({ message: 'Only pending requests can be rejected' });

    await q('UPDATE borrowings SET status = ?, approved_by = ? WHERE id = ?', ['rejected', req.user.id, id]);
    await logActivity(req.user.id, 'BORROW_REJECT', 'borrowing', id, `Rejected borrow request #${id}`);
    return res.json({ id, status: 'rejected' });
  } catch {
    return res.status(500).json({ message: 'Failed to reject request' });
  }
}

export async function issueBorrow(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q('SELECT * FROM borrowings WHERE id = ?', [id]);
    const b = rows[0];
    if (!b) return res.status(404).json({ message: 'Borrow record not found' });
    if (b.status !== 'approved') return res.status(400).json({ message: 'Only approved requests can be issued' });

    const eqRows = await q('SELECT * FROM equipment WHERE id = ?', [b.equipment_id]);
    const eq = eqRows[0];
    if (!eq || eq.available_qty < b.quantity) {
      return res.status(400).json({ message: 'Insufficient available equipment stock' });
    }

    await q('UPDATE equipment SET available_qty = available_qty - ? WHERE id = ?', [b.quantity, eq.id]);
    await q('UPDATE borrowings SET status = ?, issued_by = ? WHERE id = ?', ['issued', req.user.id, id]);
    await logActivity(req.user.id, 'BORROW_ISSUE', 'borrowing', id, `Issued ${b.quantity}x ${eq.asset_code}`);
    return res.json({ id, status: 'issued' });
  } catch (err) {
    console.error('issueBorrow error:', err.message);
    return res.status(500).json({ message: 'Failed to issue equipment' });
  }
}

export async function returnBorrow(req, res) {
  const id = Number(req.params.id);
  const condition = req.body?.condition || 'good';
  try {
    const rows = await q('SELECT * FROM borrowings WHERE id = ?', [id]);
    const b = rows[0];
    if (!b) return res.status(404).json({ message: 'Borrow record not found' });
    if (b.status !== 'issued') return res.status(400).json({ message: 'Only issued items can be returned' });

    const eqRows = await q('SELECT * FROM equipment WHERE id = ?', [b.equipment_id]);
    const eq = eqRows[0];
    if (eq) {
      const nextAvail = Math.min(eq.quantity, eq.available_qty + b.quantity);
      const nextStatus = condition === 'damaged' ? 'damaged' : eq.status;
      await q('UPDATE equipment SET available_qty = ?, status = ? WHERE id = ?', [nextAvail, nextStatus, eq.id]);
    }

    await q(
      'UPDATE borrowings SET status = ?, returned_at = CURRENT_TIMESTAMP, return_condition = ? WHERE id = ?',
      ['returned', condition, id]
    );
    await logActivity(req.user.id, 'BORROW_RETURN', 'borrowing', id, `Returned borrow #${id} (${condition})`);
    return res.json({ id, status: 'returned' });
  } catch (err) {
    console.error('returnBorrow error:', err.message);
    return res.status(500).json({ message: 'Failed to return equipment' });
  }
}
