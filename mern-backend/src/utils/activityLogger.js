import { q } from '../config/db.js';

export async function logActivity(userId, action, entityType, entityId = null, details = null) {
  if (!userId || !action || !entityType) return;
  try {
    await q(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
       VALUES (?, ?, ?, ?, ?)`,
      [Number(userId), String(action), String(entityType), entityId ? Number(entityId) : null, details ? String(details) : null]
    );
  } catch (err) {
    console.error('logActivity error:', err.message);
  }
}
