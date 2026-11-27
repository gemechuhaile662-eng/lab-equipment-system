import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, Spinner, ToastBanner } from '../components/UiFeedback';

export default function Borrowing() {
  const { can } = useAuth();
  const [list, setList] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [form, setForm] = useState({ equipment_id: '', quantity: 1, due_date: '', purpose: '' });
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [returnConditions, setReturnConditions] = useState({});
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const scannerRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';

      const [b, e] = await Promise.all([api.get(`/borrowing${query}`), api.get('/equipment')]);
      setList(b.data || []);
      setEquipment(e.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load borrowing records' });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const matchScannedAsset = useCallback(
    (rawText) => {
      let code = String(rawText || '').trim();
      let scannedId = null;
      try {
        const parsed = JSON.parse(code);
        if (parsed?.id) scannedId = Number(parsed.id);
        if (parsed?.asset_code) code = String(parsed.asset_code);
      } catch {
        // Plain asset code string
      }

      const found = equipment.find(
        (eq) =>
          (scannedId && eq.id === scannedId) ||
          String(eq.asset_code).toLowerCase() === code.toLowerCase()
      );

      if (found) {
        setForm((prev) => ({ ...prev, equipment_id: String(found.id) }));
        setFeedback({ type: 'success', text: `Selected ${found.asset_code} — ${found.name} via QR scan.` });
        setScannerOpen(false);
      } else {
        setFeedback({ type: 'error', text: `No equipment found matching code "${code}".` });
      }
    },
    [equipment]
  );

  useEffect(() => {
    if (!scannerOpen) return;

    const scanner = new Html5QrcodeScanner(
      'qr-reader-container',
      { fps: 10, qrbox: { width: 220, height: 220 } },
      false
    );
    scannerRef.current = scanner;

    scanner.render(
      (decodedText) => {
        matchScannedAsset(decodedText);
      },
      () => {
        // Ignore per-frame scan errors
      }
    );

    return () => {
      scanner.clear().catch(() => {});
      scannerRef.current = null;
    };
  }, [scannerOpen, matchScannedAsset]);

  const request = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/borrowing/request', {
        ...form,
        equipment_id: Number(form.equipment_id),
        quantity: Number(form.quantity),
      });
      setForm({ equipment_id: '', quantity: 1, due_date: '', purpose: '' });
      setFeedback({ type: 'success', text: 'Borrow request submitted.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Request failed' });
    } finally {
      setBusy(false);
    }
  };

  const act = async (id, action, extra = {}) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.patch(`/borrowing/${id}/${action}`, extra);
      setFeedback({ type: 'success', text: `Borrow request updated (${action}).` });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Action failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Borrowing</h1>
          <p className="text-sm text-ink/60 mt-0.5">
            Scan QR codes, request equipment, approve requests, issue, and process returns.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="badge-primary">{list.length} records</span>
          {can('borrowing:request') && (
            <button type="button" className="btn-ghost" onClick={() => setScannerOpen((v) => !v)}>
              {scannerOpen ? 'Close QR Scanner' : 'Scan QR Code'}
            </button>
          )}
        </div>
      </div>

      <ToastBanner feedback={feedback} onClose={() => setFeedback({ type: '', text: '' })} />

      {/* QR Scanner Panel */}
      {scannerOpen && can('borrowing:request') && (
        <div className="card border-primary/25 bg-primary/5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Scan Equipment QR Code</h2>
            <button type="button" className="btn-ghost py-1 text-xs" onClick={() => setScannerOpen(false)}>
              Close
            </button>
          </div>
          <div id="qr-reader-container" className="max-w-sm mx-auto rounded-xl overflow-hidden bg-surface p-2" />
          <div className="flex gap-2 max-w-sm mx-auto">
            <input
              className="input"
              placeholder="Or type Asset Code (e.g. EQ-0001)"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
            />
            <button
              type="button"
              className="btn-primary shrink-0"
              onClick={() => matchScannedAsset(manualCode)}
            >
              Find
            </button>
          </div>
        </div>
      )}

      {can('borrowing:request') && (
        <form onSubmit={request} className="card space-y-4">
          <h2 className="text-base font-semibold text-ink">Request Equipment Borrow</h2>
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
                  {eq.asset_code} - {eq.name} ({eq.available_qty} avail)
                </option>
              ))}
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
              type="datetime-local"
              required
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
            <input
              className="input"
              placeholder="Purpose (optional)"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
            />
          </div>
          <div className="flex justify-end">
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Submitting...' : 'Request Borrow'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Filter */}
      <div className="card p-4 grid gap-3 md:grid-cols-2">
        <input
          className="input"
          placeholder="Search by equipment, asset code, or borrower..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="issued">Issued</option>
          <option value="returned">Returned</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        {loading ? (
          <Spinner label="Loading borrowing records..." />
        ) : !list.length ? (
          <EmptyState title="No borrow records yet" subtitle="Submitted requests will appear here." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Borrower</th>
                <th>Qty</th>
                <th>Due Date</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id} className="hover:bg-primary/5 transition-colors">
                  <td>
                    <span className="font-mono text-xs text-primary mr-2">{b.asset_code}</span>
                    <span className="font-semibold text-ink">{b.equipment_name}</span>
                  </td>
                  <td className="text-ink/80">{b.borrower_name}</td>
                  <td>{b.quantity}</td>
                  <td className="text-ink/70 text-xs">{new Date(b.due_date).toLocaleString()}</td>
                  <td>
                    <span
                      className={
                        ['approved', 'issued', 'returned'].includes(b.status)
                          ? 'badge-primary capitalize'
                          : 'badge-ink capitalize'
                      }
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="text-right space-x-2 whitespace-nowrap">
                    {b.status === 'pending' && can('borrowing:approve') && (
                      <>
                        <button className="btn-primary py-1 px-2.5 text-xs" onClick={() => act(b.id, 'approve')}>
                          Approve
                        </button>
                        <button className="btn-ghost py-1 px-2.5 text-xs" onClick={() => act(b.id, 'reject')}>
                          Reject
                        </button>
                      </>
                    )}
                    {b.status === 'approved' && can('borrowing:issue') && (
                      <button className="btn-primary py-1 px-2.5 text-xs" onClick={() => act(b.id, 'issue')}>
                        Issue
                      </button>
                    )}
                    {b.status === 'issued' && can('borrowing:return') && (
                      <div className="inline-flex items-center gap-2">
                        <select
                          className="input w-28 py-1 text-xs"
                          value={returnConditions[b.id] || 'good'}
                          onChange={(e) =>
                            setReturnConditions({ ...returnConditions, [b.id]: e.target.value })
                          }
                        >
                          <option value="good">Good</option>
                          <option value="fair">Fair</option>
                          <option value="damaged">Damaged</option>
                        </select>
                        <button
                          className="btn-primary py-1 px-2.5 text-xs"
                          onClick={() =>
                            act(b.id, 'return', { condition: returnConditions[b.id] || 'good' })
                          }
                        >
                          Receive Return
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
