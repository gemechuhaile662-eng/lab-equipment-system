import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, Spinner, ToastBanner } from '../components/UiFeedback';

export default function Maintenance() {
  const { can } = useAuth();
  const [records, setRecords] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [form, setForm] = useState({ equipment_id: '', type: 'repair', status: 'in_progress', notes: '' });
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';

      const [mRes, eRes] = await Promise.all([api.get(`/maintenance${query}`), api.get('/equipment')]);
      setRecords(mRes.data || []);
      setEquipment(eRes.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load maintenance records' });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      await api.post('/maintenance', {
        ...form,
        equipment_id: Number(form.equipment_id),
      });
      setForm({ equipment_id: '', type: 'repair', status: 'in_progress', notes: '' });
      setFeedback({ type: 'success', text: 'Maintenance record logged.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to log maintenance' });
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/maintenance/${id}`, { status });
      setFeedback({ type: 'success', text: `Maintenance status updated to ${status.replace('_', ' ')}.` });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to update status' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Maintenance</h1>
          <p className="text-sm text-ink/60 mt-0.5">Log repair, calibration, and inspection activities.</p>
        </div>
        <span className="badge-primary">{records.length} records</span>
      </div>

      <ToastBanner feedback={feedback} onClose={() => setFeedback({ type: '', text: '' })} />

      {can('maintenance:manage') && (
        <form onSubmit={handleSubmit} className="card space-y-4">
          <h2 className="text-base font-semibold text-ink">Log Maintenance Activity</h2>
          <div className="grid gap-3 md:grid-cols-4">
            <select
              className="input"
              required
              value={form.equipment_id}
              onChange={(e) => setForm({ ...form, equipment_id: e.target.value })}
            >
              <option value="">-- Select equipment --</option>
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.asset_code} - {eq.name}
                </option>
              ))}
            </select>
            <select
              className="input"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="repair">Repair</option>
              <option value="calibration">Calibration</option>
              <option value="inspection">Inspection</option>
            </select>
            <select
              className="input"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
            <input
              className="input"
              placeholder="Maintenance notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end">
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Saving...' : 'Log Maintenance'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Filter */}
      <div className="card p-4 grid gap-3 md:grid-cols-2">
        <input
          className="input"
          placeholder="Search equipment, technician, or notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="text-base font-semibold text-ink mb-4">Maintenance History</h2>
        {loading ? (
          <Spinner label="Loading maintenance records..." />
        ) : !records.length ? (
          <EmptyState title="No maintenance records logged yet" />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Type</th>
                <th>Technician</th>
                <th>Notes</th>
                <th>Status</th>
                <th>Date</th>
                {can('maintenance:manage') && <th className="text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr key={rec.id} className="hover:bg-primary/5 transition-colors">
                  <td>
                    <span className="font-mono text-xs text-primary mr-2">{rec.asset_code}</span>
                    <span className="font-semibold text-ink">{rec.equipment_name}</span>
                  </td>
                  <td className="capitalize text-ink/80">{rec.type}</td>
                  <td className="text-ink/80">{rec.technician_name}</td>
                  <td className="text-ink/70">{rec.notes || '—'}</td>
                  <td>
                    <span className={rec.status === 'completed' ? 'badge-primary capitalize' : 'badge-ink capitalize'}>
                      {String(rec.status).replace('_', ' ')}
                    </span>
                  </td>
                  <td className="text-ink/60 text-xs">{new Date(rec.performed_at).toLocaleString()}</td>
                  {can('maintenance:manage') && (
                    <td className="text-right space-x-2 whitespace-nowrap">
                      {rec.status === 'pending' && (
                        <button
                          type="button"
                          className="btn-ghost py-1 px-2.5 text-xs"
                          onClick={() => updateStatus(rec.id, 'in_progress')}
                        >
                          Start
                        </button>
                      )}
                      {rec.status !== 'completed' && (
                        <button
                          type="button"
                          className="btn-primary py-1 px-2.5 text-xs"
                          onClick={() => updateStatus(rec.id, 'completed')}
                        >
                          Mark Completed
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
