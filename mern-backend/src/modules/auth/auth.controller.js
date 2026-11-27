import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function login(req, res) {
  const email = req.body?.email?.trim();
  const password = req.body?.password;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const rows = await q(
      `SELECT u.*, r.name AS role
         FROM users u
         JOIN roles r ON r.id = u.role_id
        WHERE LOWER(u.email) = LOWER(?)`,
      [email]
    );
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({ message: 'Account is not active' });
    }

    if (!user.password_hash) {
      return res.status(500).json({ message: 'User account is missing password hash' });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const perms = await q(
      `SELECT p.code
         FROM role_permissions rp
         JOIN permissions p ON p.id = rp.permission_id
         JOIN roles r ON r.id = rp.role_id
        WHERE r.name = ?`,
      [user.role]
    );

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'Server JWT_SECRET is not configured' });
    }

    const token = jwt.sign(
      { sub: user.id, role: user.role },
      secret,
      { expiresIn: process.env.JWT_EXPIRES || '8h' }
    );

    await q('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]).catch(() => {});
    await logActivity(user.id, 'USER_LOGIN', 'auth', user.id, `${user.email} signed in`);

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        role: user.role,
        labId: user.lab_id ?? null,
        permissions: perms.map((p) => p.code),
      },
    });
  } catch (error) {
    console.error('Login error:', error.code || '', error.message);
    return res.status(500).json({ message: 'Server error during login' });
  }
}
