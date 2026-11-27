import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, Spinner } from '../components/UiFeedback';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState({ components: [], damaged: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [statsRes, alertsRes] = await Promise.all([
          api.get('/reports/dashboard'),
          api.get('/reports/low-stock').catch(() => ({ data: { components: [], damaged: [] } })),
        ]);
        setStats(statsRes.data);
        setAlerts(alertsRes.data || { components: [], damaged: [] });
      } catch (err) {
        console.log('Could not load dashboard stats. Showing 0s.', err.message);
        setStats({
          total_equipment: 0,
          available_units: 0,
          active_borrows: 0,
          damaged_equipment: 0,
          low_stock_components: 0,
        });
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const cards = [
    { label: 'Total equipment', value: stats?.total_equipment ?? 0 },
    { label: 'Available units', value: stats?.available_units ?? 0 },
    { label: 'Active borrows', value: stats?.active_borrows ?? 0 },
    { label: 'Damaged / maintenance', value: stats?.damaged_equipment ?? 0 },
    { label: 'Low-stock components', value: stats?.low_stock_components ?? 0 },
  ];

  const displayName = user?.name || user?.full_name || 'Admin';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Dashboard</h1>
        <p className="text-sm text-ink/60 mt-0.5">Welcome, {displayName}.</p>
      </div>

      {loading ? (
        <div className="card">
          <Spinner label="Loading laboratory overview..." />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {cards.map((c) => (
              <div key={c.label} className="card hover:shadow-md transition-shadow">
                <div className="text-xs font-semibold uppercase tracking-wider text-ink/60">{c.label}</div>
                <div className="mt-2 text-3xl font-bold text-primary">{c.value}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card overflow-x-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-ink">Low-stock components</h2>
                <span className="badge-primary">{alerts.components?.length || 0}</span>
              </div>
              {alerts.components?.length > 0 ? (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Part</th>
                      <th>Name</th>
                      <th>Qty</th>
                      <th>Min</th>
                      <th>Lab</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.components.map((c) => (
                      <tr key={c.id} className="bg-primary/5">
                        <td className="font-mono text-xs text-primary">{c.part_code}</td>
                        <td className="font-medium text-ink">{c.name}</td>
                        <td className="font-bold text-primary">{c.quantity}</td>
                        <td className="text-ink/70">{c.min_quantity}</td>
                        <td className="text-ink/70">{c.lab_name || 'Unassigned'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <EmptyState title="No low-stock components" subtitle="All component quantities are above thresholds." />
              )}
            </div>

            <div className="card overflow-x-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-ink">Damaged / in maintenance</h2>
                <span className="badge-ink">{alerts.damaged?.length || 0}</span>
              </div>
              {alerts.damaged?.length > 0 ? (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Asset</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Lab</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.damaged.map((e) => (
                      <tr key={e.id}>
                        <td className="font-mono text-xs text-primary">{e.asset_code}</td>
                        <td className="font-medium text-ink">{e.name}</td>
                        <td>
                          <span className="badge-ink capitalize">{String(e.status).replace('_', ' ')}</span>
                        </td>
                        <td className="text-ink/70">{e.lab_name || 'Unassigned'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <EmptyState title="All equipment operational" subtitle="No damaged or under-maintenance equipment." />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
