import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function listSuppliers(req, res) {
  try {
    const { search, status } = req.query || {};
    let sql = `
      SELECT id, name, contact_person, email, phone, address, category, notes, status, created_at
        FROM suppliers
       WHERE 1 = 1
    `;
    const params = [];

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ` AND (name LIKE ? OR contact_person LIKE ? OR category LIKE ? OR email LIKE ?)`;
      params.push(term, term, term, term);
    }

    if (status && ['active', 'inactive'].includes(status)) {
      sql += ` AND status = ?`;
      params.push(status);
    }

    sql += ` ORDER BY id DESC`;
    const rows = await q(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error('listSuppliers error:', err.message);
    return res.status(500).json({ message: 'Failed to load suppliers' });
  }
}

export async function createSupplier(req, res) {
  const {
    name,
    contact_person = null,
    email = null,
    phone = null,
    address = null,
    category = null,
    notes = null,
    status = 'active',
  } = req.body || {};

  if (!name?.trim()) {
    return res.status(400).json({ message: 'Supplier name is required' });
  }
  if (!['active', 'inactive'].includes(status)) {
    return res.status(400).json({ message: 'Invalid supplier status' });
  }

  try {
    const result = await q(
      `INSERT INTO suppliers (name, contact_person, email, phone, address, category, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        contact_person?.trim() || null,
        email?.trim() || null,
        phone?.trim() || null,
        address?.trim() || null,
        category?.trim() || null,
        notes?.trim() || null,
        status,
      ]
    );
    const id = result.insertId ?? result.lastInsertRowid;
    const created = await q('SELECT * FROM suppliers WHERE id = ?', [id]);
    await logActivity(req.user.id, 'SUPPLIER_CREATE', 'supplier', id, `Added supplier ${name.trim()}`);
    return res.status(201).json(created[0]);
  } catch (err) {
    console.error('createSupplier error:', err.message);
    return res.status(500).json({ message: 'Failed to create supplier' });
  }
}

export async function updateSupplier(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q('SELECT * FROM suppliers WHERE id = ?', [id]);
    const existing = rows[0];
    if (!existing) {
      return res.status(404).json({ message: 'Supplier not found' });
    }

    const {
      name = existing.name,
      contact_person = existing.contact_person,
      email = existing.email,
      phone = existing.phone,
      address = existing.address,
      category = existing.category,
      notes = existing.notes,
      status = existing.status,
    } = req.body || {};

    if (!String(name).trim()) {
      return res.status(400).json({ message: 'Supplier name is required' });
    }
    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({ message: 'Invalid supplier status' });
    }

    await q(
      `UPDATE suppliers
          SET name = ?, contact_person = ?, email = ?, phone = ?, address = ?, category = ?, notes = ?, status = ?
        WHERE id = ?`,
      [
        String(name).trim(),
        contact_person ? String(contact_person).trim() : null,
        email ? String(email).trim() : null,
        phone ? String(phone).trim() : null,
        address ? String(address).trim() : null,
        category ? String(category).trim() : null,
        notes ? String(notes).trim() : null,
        status,
        id,
      ]
    );
    const updated = await q('SELECT * FROM suppliers WHERE id = ?', [id]);
    await logActivity(req.user.id, 'SUPPLIER_UPDATE', 'supplier', id, `Updated supplier ${String(name).trim()}`);
    return res.json(updated[0]);
  } catch (err) {
    console.error('updateSupplier error:', err.message);
    return res.status(500).json({ message: 'Failed to update supplier' });
  }
}

export async function deleteSupplier(req, res) {
  const id = Number(req.params.id);
  try {
    const rows = await q('SELECT id, name FROM suppliers WHERE id = ?', [id]);
    if (!rows[0]) {
      return res.status(404).json({ message: 'Supplier not found' });
    }
    await q('DELETE FROM suppliers WHERE id = ?', [id]);
    await logActivity(req.user.id, 'SUPPLIER_DELETE', 'supplier', id, `Deleted supplier ${rows[0].name}`);
    return res.json({ message: 'Supplier deleted', id });
  } catch (err) {
    console.error('deleteSupplier error:', err.message);
    return res.status(500).json({ message: 'Failed to delete supplier' });
  }
}
