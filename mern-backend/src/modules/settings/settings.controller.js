import { q } from '../../config/db.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function listSettings(_req, res) {
  try {
    const rows = await q(
      `SELECT s.id, s.setting_key, s.setting_value, s.updated_at, u.full_name AS updated_by_name
         FROM system_settings s
         LEFT JOIN users u ON u.id = s.updated_by
        ORDER BY s.id ASC`
    );
    const map = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
    return res.json({ settings: map, items: rows });
  } catch (err) {
    console.error('listSettings error:', err.message);
    return res.status(500).json({ message: 'Failed to load settings' });
  }
}

export async function updateSettings(req, res) {
  const updates = req.body || {};
  const entries = Object.entries(updates).filter(
    ([key, val]) => typeof key === 'string' && key.trim() && val !== undefined && val !== null
  );

  if (entries.length === 0) {
    return res.status(400).json({ message: 'No settings provided to update' });
  }

  try {
    for (const [key, val] of entries) {
      const cleanKey = key.trim();
      const cleanVal = String(val).trim();
      const existing = await q('SELECT id FROM system_settings WHERE setting_key = ?', [cleanKey]);
      if (existing[0]) {
        await q(
          'UPDATE system_settings SET setting_value = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_key = ?',
          [cleanVal, req.user.id, cleanKey]
        );
      } else {
        await q(
          'INSERT INTO system_settings (setting_key, setting_value, updated_by) VALUES (?, ?, ?)',
          [cleanKey, cleanVal, req.user.id]
        );
      }
    }

    await logActivity(req.user.id, 'SETTINGS_UPDATE', 'settings', null, `Updated ${entries.map(([k]) => k).join(', ')}`);
    const rows = await q('SELECT setting_key, setting_value FROM system_settings ORDER BY id ASC');
    return res.json({
      message: 'Settings saved successfully',
      settings: Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value])),
    });
  } catch (err) {
    console.error('updateSettings error:', err.message);
    return res.status(500).json({ message: 'Failed to save settings' });
  }
}
