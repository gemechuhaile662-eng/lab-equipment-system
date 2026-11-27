import bcrypt from 'bcryptjs';
import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function listUsers(_req, res) {
  try {
    const rows = await q(
      `SELECT u.id, u.full_name, u.email, u.role_id, r.name AS role,
              u.lab_id, l.name AS lab_name, u.status, u.last_login, u.created_at
         FROM users u
         JOIN roles r ON r.id = u.role_id
         LEFT JOIN labs l ON l.id = u.lab_id
        ORDER BY u.id DESC`
    );
    return res.json(rows);
  } catch (err) {
    console.error('listUsers error:', err.message);
    return res.status(500).json({ message: 'Failed to load users' });
  }
}

export async function listRoles(_req, res) {
  try {
    const rows = await q('SELECT id, name FROM roles ORDER BY id ASC');
    return res.json(rows);
  } catch {
    return res.status(500).json({ message: 'Failed to load roles' });
  }
}

export async function listRolePermissions(_req, res) {
  try {
    const [roles, permissions, mappings] = await Promise.all([
      q('SELECT id, name FROM roles ORDER BY id ASC'),
      q('SELECT id, code FROM permissions ORDER BY id ASC'),
      q('SELECT role_id, permission_id FROM role_permissions'),
    ]);

    const rolePermMap = {};
    for (const r of roles) rolePermMap[r.id] = [];
    const permById = Object.fromEntries(permissions.map((p) => [p.id, p.code]));
    for (const m of mappings) {
      if (rolePermMap[m.role_id] && permById[m.permission_id]) {
        rolePermMap[m.role_id].push(permById[m.permission_id]);
      }
    }

    return res.json({
      roles: roles.map((r) => ({
        ...r,
        permissions: rolePermMap[r.id] || [],
      })),
      permissions: permissions.map((p) => p.code),
    });
  } catch (err) {
    console.error('listRolePermissions error:', err.message);
    return res.status(500).json({ message: 'Failed to load role permissions' });
  }
}

export async function updateRolePermissions(req, res) {
  const roleId = Number(req.params.id);
  const { permissions } = req.body || {};

  if (!Array.isArray(permissions)) {
    return res.status(400).json({ message: 'Permissions array is required' });
  }

  try {
    const roleRows = await q('SELECT id, name FROM roles WHERE id = ?', [roleId]);
    const role = roleRows[0];
    if (!role) {
      return res.status(404).json({ message: 'Role not found' });
    }
    if (role.name === 'Admin') {
      return res.status(400).json({ message: 'Admin permissions cannot be restricted' });
    }

    const allPerms = await q('SELECT id, code FROM permissions');
    const permMap = Object.fromEntries(allPerms.map((p) => [p.code, p.id]));

    await q('DELETE FROM role_permissions WHERE role_id = ?', [roleId]);
    for (const code of permissions) {
      const permId = permMap[code];
      if (permId) {
        await q('INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)', [roleId, permId]);
      }
    }

    await logActivity(req.user.id, 'ROLE_PERMISSIONS_UPDATE', 'role', roleId, `Updated permissions for ${role.name}`);
    return res.json({ id: roleId, name: role.name, permissions });
  } catch (err) {
    console.error('updateRolePermissions error:', err.message);
    return res.status(500).json({ message: 'Failed to update role permissions' });
  }
}

export async function createUser(req, res) {
  const { full_name, email, password, role = 'Viewer', lab_id = null } = req.body || {};

  if (!full_name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'Full name, email, and password are required' });
  }

  try {
    const roleRows = await q('SELECT id, name FROM roles WHERE LOWER(name) = LOWER(?)', [role]);
    if (!roleRows[0]) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await q(
      `INSERT INTO users (full_name, email, password_hash, role_id, lab_id, status)
       VALUES (?, ?, ?, ?, ?, 'active')`,
      [full_name.trim(), email.trim().toLowerCase(), passwordHash, roleRows[0].id, lab_id ? Number(lab_id) : null]
    );
    const newId = result.insertId ?? result.lastInsertRowid;

    const created = await q(
      `SELECT u.id, u.full_name, u.email, u.role_id, r.name AS role, u.lab_id, l.name AS lab_name, u.status
         FROM users u
         JOIN roles r ON r.id = u.role_id
         LEFT JOIN labs l ON l.id = u.lab_id
        WHERE u.id = ?`,
      [newId]
    );
    await logActivity(req.user.id, 'USER_CREATE', 'user', newId, `Created user ${email.trim().toLowerCase()} (${roleRows[0].name})`);
    return res.status(201).json(created[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ message: 'Email is already registered' });
    }
    console.error('createUser error:', err.message);
    return res.status(500).json({ message: 'Failed to create user' });
  }
}

export async function updateUser(req, res) {
  const id = Number(req.params.id);
  const { full_name, email, password, role, lab_id, status } = req.body || {};

  try {
    const existingRows = await q('SELECT * FROM users WHERE id = ?', [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ message: 'User not found' });
    }

    let nextRoleId = existing.role_id;
    if (role) {
      const roleRows = await q('SELECT id FROM roles WHERE LOWER(name) = LOWER(?)', [role]);
      if (!roleRows[0]) {
        return res.status(400).json({ message: 'Invalid role' });
      }
      nextRoleId = roleRows[0].id;
    }

    const nextName = full_name !== undefined ? String(full_name).trim() : existing.full_name;
    const nextEmail = email !== undefined ? String(email).trim().toLowerCase() : existing.email;
    const nextLabId = lab_id !== undefined ? (lab_id ? Number(lab_id) : null) : existing.lab_id;
    const nextStatus = status && ['active', 'suspended', 'inactive'].includes(status) ? status : existing.status;

    if (!nextName || !nextEmail) {
      return res.status(400).json({ message: 'Full name and email cannot be empty' });
    }

    if (id === req.user.id && nextStatus !== 'active') {
      return res.status(400).json({ message: 'You cannot deactivate your own account' });
    }

    if (password && String(password).trim()) {
      const passwordHash = await bcrypt.hash(String(password), 12);
      await q(
        'UPDATE users SET full_name = ?, email = ?, password_hash = ?, role_id = ?, lab_id = ?, status = ? WHERE id = ?',
        [nextName, nextEmail, passwordHash, nextRoleId, nextLabId, nextStatus, id]
      );
    } else {
      await q(
        'UPDATE users SET full_name = ?, email = ?, role_id = ?, lab_id = ?, status = ? WHERE id = ?',
        [nextName, nextEmail, nextRoleId, nextLabId, nextStatus, id]
      );
    }

    const updated = await q(
      `SELECT u.id, u.full_name, u.email, u.role_id, r.name AS role, u.lab_id, l.name AS lab_name, u.status
         FROM users u
         JOIN roles r ON r.id = u.role_id
         LEFT JOIN labs l ON l.id = u.lab_id
        WHERE u.id = ?`,
      [id]
    );
    await logActivity(req.user.id, 'USER_UPDATE', 'user', id, `Updated user ${nextEmail}`);
    return res.json(updated[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ message: 'Email is already registered' });
    }
    console.error('updateUser error:', err.message);
    return res.status(500).json({ message: 'Failed to update user' });
  }
}

export async function updateUserRole(req, res) {
  return updateUser(req, res);
}

export async function toggleUserStatus(req, res) {
  const id = Number(req.params.id);
  const { status } = req.body || {};

  try {
    const existingRows = await q('SELECT * FROM users WHERE id = ?', [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ message: 'User not found' });
    }

    const nextStatus =
      status && ['active', 'suspended', 'inactive'].includes(status)
        ? status
        : existing.status === 'active'
          ? 'inactive'
          : 'active';

    if (id === req.user.id && nextStatus !== 'active') {
      return res.status(400).json({ message: 'You cannot deactivate your own account' });
    }

    await q('UPDATE users SET status = ? WHERE id = ?', [nextStatus, id]);
    await logActivity(req.user.id, 'USER_STATUS', 'user', id, `Set ${existing.email} status to ${nextStatus}`);
    return res.json({ id, status: nextStatus });
  } catch (err) {
    console.error('toggleUserStatus error:', err.message);
    return res.status(500).json({ message: 'Failed to update user status' });
  }
}
