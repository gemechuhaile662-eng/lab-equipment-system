import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { q } from '../../config/db.js';

export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

  try {
    // 1. Look for the user and JOIN with roles
    const rows = await q(
      `SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?`,
      [email]
    );
    const user = rows[0];

    // DEBUG: This will print in your backend terminal
    console.log("-----------------------------------------");
    console.log("🔍 Login attempt for:", email);
    console.log("👤 Found user in DB:", user ? "YES" : "NO (User not found or roles table is empty)");
    
    if (!user) {
      console.log("❌ Returning 401: Invalid credentials (User not found)");
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.status !== 'active') {
      console.log("❌ Returning 403: Account suspended");
      return res.status(403).json({ message: 'Account suspended' });
    }

    // 2. Check the password
    const ok = await bcrypt.compare(password, user.password_hash);
    console.log("🔑 Password match:", ok ? "YES" : "NO");
    
    if (!ok) {
      console.log("❌ Returning 401: Invalid credentials (Password mismatch)");
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // 3. Get the permissions
    const perms = await q(
      `SELECT p.code FROM role_permissions rp
         JOIN permissions p ON p.id = rp.permission_id
         JOIN roles r ON r.id = rp.role_id
        WHERE r.name = ?`, [user.role]
    );

    // 4. Create the token
    const token = jwt.sign(
      { sub: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || '8h' }
    );
    await q('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    console.log("✅ Login successful! Sending token to frontend.");
    console.log("-----------------------------------------");

    res.json({
      token,
      user: {
        id: user.id, name: user.full_name, email: user.email,
        role: user.role, labId: user.lab_id,
        permissions: perms.map((p) => p.code),
      },
    });
  } catch (error) {
    console.log("❌ SERVER ERROR during login:", error.message);
    res.status(500).json({ message: 'Server error during login' });
  }
}