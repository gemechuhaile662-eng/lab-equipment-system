import { useEffect, useState } from 'react';
import api from '../api/client';
import { Spinner, ToastBanner } from '../components/UiFeedback';

export default function Settings() {
  const [form, setForm] = useState({
    institution_name: 'Jimma University',
    department_name: 'Electrical & Computer Engineering',
    system_version: 'v1.0.0 (JU-IIC)',
    default_borrow_days: '7',
    low_stock_alert_enabled: 'true',
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/settings');
        if (data?.settings) {
          setForm((prev) => ({ ...prev, ...data.settings }));
        }
      } catch (err) {
        setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load system settings' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.put('/settings', form);
      setFeedback({ type: 'success', text: 'System settings saved successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to save settings' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Settings</h1>
        <p className="text-sm text-ink/60 mt-0.5">Institution configuration, borrowing policies, and system metadata.</p>
      </div>

      <ToastBanner feedback={feedback} onClose={() => setFeedback({ type: '', text: '' })} />

      {loading ? (
        <div className="card max-w-xl">
          <Spinner label="Loading settings..." />
        </div>
      ) : (
        <form onSubmit={handleSave} className="card max-w-xl space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink/70 mb-1">Institution Name</label>
            <input
              className="input"
              required
              value={form.institution_name}
              onChange={(e) => setForm({ ...form, institution_name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink/70 mb-1">Department</label>
            <input
              className="input"
              required
              value={form.department_name}
              onChange={(e) => setForm({ ...form, department_name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Default Borrow Days</label>
              <input
                className="input"
                type="number"
                min={1}
                value={form.default_borrow_days}
                onChange={(e) => setForm({ ...form, default_borrow_days: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Low-Stock Alerts</label>
              <select
                className="input"
                value={form.low_stock_alert_enabled}
                onChange={(e) => setForm({ ...form, low_stock_alert_enabled: e.target.value })}
              >
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink/70 mb-1">System Version</label>
            <input
              className="input"
              value={form.system_version}
              onChange={(e) => setForm({ ...form, system_version: e.target.value })}
            />
          </div>

          <div className="flex justify-end pt-2">
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
