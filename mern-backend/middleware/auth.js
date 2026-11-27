import jwt from 'jsonwebtoken';
import { q } from '../config/db.js';

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    const rows = await q(
      `SELECT u.id, u.full_name, u.email, u.lab_id, u.status, r.name AS role
         FROM users u JOIN roles r ON r.id = u.role_id
        WHERE u.id = ?`, [payload.sub]
    );
    const user = rows[0];

    if (!user || user.status !== 'active') {
      return res.status(401).json({ message: 'Account inactive or not found' });
    }

    req.user = { ...user };
    next();
  } catch (error) {
    console.log("❌ Auth Middleware Error:", error.message);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}