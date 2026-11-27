import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { EmptyState, Spinner, ToastBanner } from '../components/UiFeedback';

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (actionFilter) params.set('action', actionFilter);
      const query = params.toString() ? `?${params.toString()}` : '';
      const { data } = await api.get(`/reports/activity${query}`);
      setLogs(data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  }, [search, actionFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const distinctActions = [...new Set(logs.map((l) => l.action))].sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Activity Logs</h1>
          <p className="text-sm text-ink/60 mt-0.5">
            Audit trail of logins, inventory edits, borrowings, stock changes, and user management.
          </p>
        </div>
        <span className="badge-primary">{logs.length} events</span>
      </div>

      <ToastBanner feedback={error ? { type: 'error', text: error } : null} onClose={() => setError('')} />

      <div className="card p-4 grid gap-3 md:grid-cols-2">
        <input
          className="input"
          placeholder="Search user, entity, or details..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        >
          <option value="">All Actions</option>
          {distinctActions.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-x-auto">
        {loading ? (
          <Spinner label="Loading audit log..." />
        ) : !logs.length ? (
          <EmptyState title="No activity logs yet" subtitle="User actions across the system will appear here." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Action</th>
                <th>Target</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-primary/5 transition-colors">
                  <td className="text-xs text-ink/60 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td>
                    <div className="font-semibold text-ink">{log.user_name || 'System'}</div>
                    {log.role && <div className="text-xs text-ink/50">{log.role}</div>}
                  </td>
                  <td>
                    <span className="badge-primary font-mono">{log.action}</span>
                  </td>
                  <td className="text-xs text-ink/75 capitalize">
                    {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                  </td>
                  <td className="text-ink/80">{log.details || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
