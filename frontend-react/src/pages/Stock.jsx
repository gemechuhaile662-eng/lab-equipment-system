import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, Spinner, ToastBanner } from '../components/UiFeedback';

export default function Stock() {
  const { can } = useAuth();
  const [logs, setLogs] = useState([]);
  const [components, setComponents] = useState([]);
  const [form, setForm] = useState({ component_id: '', action: 'IN', quantity: 1, notes: '' });
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (actionFilter) params.set('action', actionFilter);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';

      const [sRes, cRes] = await Promise.all([api.get(`/stock${query}`), api.get('/components')]);
      setLogs(sRes.data || []);
      setComponents(cRes.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load stock logs' });
    } finally {
      setLoading(false);
    }
  }, [actionFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      await api.post('/stock', {
        ...form,
        component_id: Number(form.component_id),
        quantity: Number(form.quantity),
      });
      setForm({ component_id: '', action: 'IN', quantity: 1, notes: '' });
      setFeedback({ type: 'success', text: 'Stock movement logged successfully.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to log stock movement' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Stock Management</h1>
          <p className="text-sm text-ink/60 mt-0.5">Record component stock-in and stock-out movements.</p>
        </div>
        <span className="badge-primary">{logs.length} logs</span>
      </div>

      <ToastBanner feedback={feedback} onClose={() => setFeedback({ type: '', text: '' })} />

      {can('stock:manage') && (
        <form onSubmit={handleSubmit} className="card space-y-4">
          <h2 className="text-base font-semibold text-ink">Log Stock Movement</h2>
          <div className="grid gap-3 md:grid-cols-4">
            <select
              className="input"
              required
              value={form.component_id}
              onChange={(e) => setForm({ ...form, component_id: e.target.value })}
            >
              <option value="">-- Select component --</option>
              {components.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.part_code} - {c.name} ({c.quantity} in stock)
                </option>
              ))}
            </select>
            <select
              className="input"
              value={form.action}
              onChange={(e) => setForm({ ...form, action: e.target.value })}
            >
              <option value="IN">Stock IN (+)</option>
              <option value="OUT">Stock OUT (-)</option>
            </select>
            <input
              className="input"
              type="number"
              min={1}
              required
              placeholder="Quantity"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
            <input
              className="input"
              placeholder="Notes (optional)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end">
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Recording...' : 'Record Movement'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="card p-4 grid gap-3 md:grid-cols-2">
        <input
          className="input"
          placeholder="Search component, part code, user, or notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
          <option value="">All Movements (IN & OUT)</option>
          <option value="IN">Stock IN Only</option>
          <option value="OUT">Stock OUT Only</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="text-base font-semibold text-ink mb-4">Movement History</h2>
        {loading ? (
          <Spinner label="Loading stock movements..." />
        ) : !logs.length ? (
          <EmptyState title="No stock movements recorded yet" />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Component</th>
                <th>Action</th>
                <th>Qty</th>
                <th>Recorded By</th>
                <th>Notes</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-primary/5 transition-colors">
                  <td>
                    <span className="font-mono text-xs text-primary mr-2">{log.part_code}</span>
                    <span className="font-semibold text-ink">{log.component_name}</span>
                  </td>
                  <td>
                    <span className={log.action === 'IN' ? 'badge-primary' : 'badge-ink'}>{log.action}</span>
                  </td>
                  <td className="font-semibold">{log.quantity}</td>
                  <td className="text-ink/80">{log.user_name}</td>
                  <td className="text-ink/70">{log.notes || '—'}</td>
                  <td className="text-ink/60 text-xs">{new Date(log.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
