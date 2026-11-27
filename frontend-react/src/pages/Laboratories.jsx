import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, Spinner, ToastBanner } from '../components/UiFeedback';

export default function Laboratories() {
  const { can } = useAuth();
  const [labs, setLabs] = useState([]);
  const [form, setForm] = useState({ name: '', code: '', location: '' });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/labs');
      setLabs(res.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load laboratories' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/labs', form);
      setForm({ name: '', code: '', location: '' });
      setFeedback({ type: 'success', text: 'Laboratory created.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to create laboratory' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Laboratories</h1>
          <p className="text-sm text-ink/60 mt-0.5">Jimma University engineering laboratories and inventory distribution.</p>
        </div>
        <span className="badge-primary">{labs.length} labs</span>
      </div>

      <ToastBanner feedback={feedback} onClose={() => setFeedback({ type: '', text: '' })} />

      {can('labs:manage') && (
        <form onSubmit={handleCreate} className="card grid gap-3 md:grid-cols-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-ink/70 mb-1">Lab Code</label>
            <input
              className="input"
              required
              placeholder="LAB-SIG"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink/70 mb-1">Laboratory Name</label>
            <input
              className="input"
              required
              placeholder="Signal Processing Lab"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink/70 mb-1">Location</label>
            <input
              className="input"
              placeholder="Block D, Room 210"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
          <button className="btn-primary" disabled={busy}>
            {busy ? 'Adding...' : 'Add Laboratory'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="card">
          <Spinner label="Loading laboratories..." />
        </div>
      ) : !labs.length ? (
        <div className="card">
          <EmptyState title="No laboratories found" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {labs.map((lab) => (
            <div key={lab.id} className="card space-y-3 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-semibold text-primary">{lab.code}</span>
                  <h2 className="text-lg font-bold text-ink mt-0.5">{lab.name}</h2>
                  <p className="text-xs text-ink/60 mt-0.5">{lab.location || 'Location not specified'}</p>
                </div>
                <span className="badge-primary">Active</span>
              </div>
              <div className="flex gap-4 pt-2 border-t border-ink/10 text-xs font-medium text-ink/70">
                <span>Equipment groups: <strong className="text-ink">{lab.equipment_count}</strong></span>
                <span>Components: <strong className="text-ink">{lab.component_count}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
