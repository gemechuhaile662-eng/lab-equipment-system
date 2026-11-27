import { useEffect, useState } from 'react';
import api from '../api/client';
import { EmptyState, Spinner, ToastBanner } from '../components/UiFeedback';

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/reports/summary');
        setSummary(data);
      } catch (err) {
        setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load report summary' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const downloadFile = async (endpoint, filename, mimeType, key) => {
    setBusyKey(key);
    setFeedback({ type: '', text: '' });
    try {
      const response = await api.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: mimeType }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setFeedback({ type: 'success', text: `Downloaded ${filename}.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || `Failed to export ${filename}` });
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Reports & Exports</h1>
        <p className="text-sm text-ink/60 mt-0.5">
          Export laboratory inventory data as PDF or CSV and review live operational alerts.
        </p>
      </div>

      <ToastBanner feedback={feedback} onClose={() => setFeedback({ type: '', text: '' })} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="card space-y-3 flex flex-col justify-between">
          <div>
            <span className="badge-primary">PDF Export</span>
            <h2 className="text-base font-bold text-ink mt-2">Equipment Report (PDF)</h2>
            <p className="text-xs text-ink/65 mt-1">Formatted printable PDF of all registered assets and availability.</p>
          </div>
          <button
            type="button"
            className="btn-primary w-full"
            disabled={busyKey === 'eq-pdf'}
            onClick={() => downloadFile('/reports/equipment/pdf', 'equipment-report.pdf', 'application/pdf', 'eq-pdf')}
          >
            {busyKey === 'eq-pdf' ? 'Generating...' : 'Download PDF'}
          </button>
        </div>

        <div className="card space-y-3 flex flex-col justify-between">
          <div>
            <span className="badge-primary">CSV Export</span>
            <h2 className="text-base font-bold text-ink mt-2">Equipment CSV</h2>
            <p className="text-xs text-ink/65 mt-1">Spreadsheet-ready export of equipment, labs, and stock counts.</p>
          </div>
          <button
            type="button"
            className="btn-ghost w-full"
            disabled={busyKey === 'eq-csv'}
            onClick={() => downloadFile('/reports/equipment/csv', 'equipment-report.csv', 'text/csv', 'eq-csv')}
          >
            {busyKey === 'eq-csv' ? 'Exporting...' : 'Download CSV'}
          </button>
        </div>

        <div className="card space-y-3 flex flex-col justify-between">
          <div>
            <span className="badge-primary">CSV Export</span>
            <h2 className="text-base font-bold text-ink mt-2">Components CSV</h2>
            <p className="text-xs text-ink/65 mt-1">Electronic parts, stock balances, thresholds, and low-stock flags.</p>
          </div>
          <button
            type="button"
            className="btn-ghost w-full"
            disabled={busyKey === 'cp-csv'}
            onClick={() => downloadFile('/reports/components/csv', 'components-report.csv', 'text/csv', 'cp-csv')}
          >
            {busyKey === 'cp-csv' ? 'Exporting...' : 'Download CSV'}
          </button>
        </div>

        <div className="card space-y-3 flex flex-col justify-between">
          <div>
            <span className="badge-primary">CSV Export</span>
            <h2 className="text-base font-bold text-ink mt-2">Borrowings CSV</h2>
            <p className="text-xs text-ink/65 mt-1">Full borrowing history, borrower details, due dates, and returns.</p>
          </div>
          <button
            type="button"
            className="btn-ghost w-full"
            disabled={busyKey === 'br-csv'}
            onClick={() => downloadFile('/reports/borrowings/csv', 'borrowings-report.csv', 'text/csv', 'br-csv')}
          >
            {busyKey === 'br-csv' ? 'Exporting...' : 'Download CSV'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card">
          <Spinner label="Loading report summary..." />
        </div>
      ) : summary ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-ink">Low-Stock Components</h2>
              <span className="badge-primary">{summary.low_stock?.length || 0} items</span>
            </div>
            {!summary.low_stock?.length ? (
              <EmptyState title="All component stocks are healthy" />
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Part Code</th>
                    <th>Name</th>
                    <th>Stock</th>
                    <th>Min</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.low_stock.map((c) => (
                    <tr key={c.id} className="bg-primary/5">
                      <td className="font-mono text-xs text-primary">{c.part_code}</td>
                      <td className="font-medium text-ink">{c.name}</td>
                      <td className="font-bold text-primary">
                        {c.quantity} {c.unit}
                      </td>
                      <td className="text-ink/60">{c.min_quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-ink">Damaged & Maintenance Equipment</h2>
              <span className="badge-ink">{summary.damaged?.length || 0} assets</span>
            </div>
            {!summary.damaged?.length ? (
              <EmptyState title="No damaged or under-maintenance equipment" />
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Asset Code</th>
                    <th>Name</th>
                    <th>Lab</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.damaged.map((e) => (
                    <tr key={e.id}>
                      <td className="font-mono text-xs text-primary">{e.asset_code}</td>
                      <td className="font-medium text-ink">{e.name}</td>
                      <td className="text-ink/70">{e.lab_name || 'Unassigned'}</td>
                      <td>
                        <span className="badge-ink capitalize">{String(e.status).replace('_', ' ')}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
