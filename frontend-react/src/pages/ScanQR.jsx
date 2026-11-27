import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import api from '../api/client';

function normalizePayload(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && parsed.id) {
      return `EQ:${parsed.id}`;
    }
  } catch {
    // Plain EQ:id or CMP:id payload
  }
  return trimmed;
}

function getItemStatus(result) {
  if (!result?.item) return 'Unknown';
  if (result.item_type === 'equipment') {
    return String(result.item.status || 'available').replace(/_/g, ' ');
  }
  const qty = Number(result.item.quantity || 0);
  const minQty = Number(result.item.min_quantity || 0);
  if (qty <= 0) return 'Out of Stock';
  if (qty < minQty) return 'Low Stock';
  return 'In Stock';
}

export default function ScanQR() {
  const [result, setResult] = useState(null);
  const [lastPayload, setLastPayload] = useState('');
  const [manual, setManual] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Active inline action: 'borrow' | 'maintenance' | 'stock' | null
  const [activeAction, setActiveAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [borrowForm, setBorrowForm] = useState({ quantity: 1, due_date: '', purpose: '' });
  const [maintForm, setMaintForm] = useState({ type: 'repair', notes: '' });
  const [stockForm, setStockForm] = useState({ quantity: 1, notes: '' });

  const scannerRef = useRef(null);

  const lookup = useCallback(async (rawPayload) => {
    const payload = normalizePayload(rawPayload);
    if (!payload) return;

    setError('');
    setFeedback({ type: '', text: '' });
    setActiveAction(null);
    setLoading(true);
    setLastPayload(payload);

    try {
      const { data } = await api.get(`/qrcode/lookup/${encodeURIComponent(payload)}`);
      setResult(data);
    } catch (e) {
      setResult(null);
      setError(e.response?.data?.message || 'Item not found');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );
    scannerRef.current = scanner;

    const onSuccess = async (decodedText) => {
      try {
        scanner.pause(true);
      } catch {
        // Ignore if scanner is not in active scanning state
      }
      await lookup(decodedText);
    };

    scanner.render(onSuccess, () => {});

    return () => {
      scanner.clear().catch(() => {});
      scannerRef.current = null;
    };
  }, [lookup]);

  const submitManual = (e) => {
    e.preventDefault();
    if (manual.trim()) {
      lookup(manual.trim());
    }
  };

  const resumeScan = () => {
    setResult(null);
    setError('');
    setFeedback({ type: '', text: '' });
    setActiveAction(null);
    try {
      if (scannerRef.current) {
        scannerRef.current.resume();
      }
    } catch {
      // Ignore if camera scanner was not paused
    }
  };

  const handleBorrowSubmit = async (e) => {
    e.preventDefault();
    if (!result?.item?.id) return;
    setActionBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/borrowing/request', {
        equipment_id: result.item.id,
        quantity: Number(borrowForm.quantity),
        due_date: borrowForm.due_date,
        purpose: borrowForm.purpose,
      });
      setBorrowForm({ quantity: 1, due_date: '', purpose: '' });
      setActiveAction(null);
      setFeedback({ type: 'success', text: 'Borrow request submitted successfully.' });
      if (lastPayload) await lookup(lastPayload);
    } catch (e) {
      setFeedback({ type: 'error', text: e.response?.data?.message || 'Borrow request failed' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleMaintenanceSubmit = async (e) => {
    e.preventDefault();
    if (!result?.item?.id) return;
    setActionBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/maintenance', {
        equipment_id: result.item.id,
        type: maintForm.type,
        status: 'pending',
        notes: maintForm.notes,
      });
      setMaintForm({ type: 'repair', notes: '' });
      setActiveAction(null);
      setFeedback({ type: 'success', text: 'Maintenance report logged successfully.' });
      if (lastPayload) await lookup(lastPayload);
    } catch (e) {
      setFeedback({ type: 'error', text: e.response?.data?.message || 'Failed to report maintenance' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (!result?.item?.id) return;
    setActionBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/stock', {
        component_id: result.item.id,
        action: 'IN',
        quantity: Number(stockForm.quantity),
        notes: stockForm.notes,
      });
      setStockForm({ quantity: 1, notes: '' });
      setActiveAction(null);
      setFeedback({ type: 'success', text: 'Component stock added successfully.' });
      if (lastPayload) await lookup(lastPayload);
    } catch (e) {
      setFeedback({ type: 'error', text: e.response?.data?.message || 'Failed to add stock' });
    } finally {
      setActionBusy(false);
    }
  };

  const item = result?.item;
  const perms = result?.permissions || {};
  const itemStatus = getItemStatus(result);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-ink">Scan QR Code</h1>
        <p className="text-sm text-ink/60 mt-1">
          Point your camera at a QR label or enter a payload manually (e.g., <code className="font-mono text-primary">EQ:1</code> or <code className="font-mono text-primary">CMP:1</code>).
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Live Camera Feed */}
        <div className="card space-y-3">
          <h2 className="text-base font-semibold text-ink">Camera Scanner</h2>
          <div id="qr-reader" className="w-full rounded-xl overflow-hidden border border-ink/10 bg-ink/5" />
          <p className="text-xs text-ink/50 text-center">
            Allow camera access when prompted and center the QR code in the frame.
          </p>
        </div>

        {/* Manual Input Fallback & Lookup Result */}
        <div className="space-y-4">
          <form onSubmit={submitManual} className="card space-y-3">
            <h2 className="text-base font-semibold text-ink">Manual Code Fallback</h2>
            <div className="flex gap-2">
              <input
                type="text"
                className="input flex-1"
                placeholder="Enter EQ:1 or CMP:5"
                value={manual}
                onChange={(e) => setManual(e.target.value)}
              />
              <button type="submit" disabled={loading} className="btn-primary shrink-0">
                {loading ? 'Looking up...' : 'Look Up'}
              </button>
            </div>
          </form>

          {error && (
            <div className="rounded-xl border border-ink/25 bg-ink/5 px-4 py-3 text-sm font-medium text-ink">
              {error}
            </div>
          )}

          {feedback.text && (
            <div
              className={
                'rounded-xl border px-4 py-3 text-sm font-medium ' +
                (feedback.type === 'error'
                  ? 'border-ink/25 bg-ink/5 text-ink'
                  : 'border-primary/25 bg-primary/10 text-primary')
              }
            >
              {feedback.text}
            </div>
          )}

          {item && (
            <div className="card border-t-4 border-t-primary space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="badge-primary uppercase tracking-wide">{result.item_type}</span>
                <span className="font-mono text-xs font-semibold text-primary">
                  {item.asset_code || item.part_code}
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Item Name</p>
                <h3 className="text-xl font-bold text-ink mt-0.5">{item.name}</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-ink/10 bg-ink/5 p-3.5 text-sm">
                <div>
                  <span className="block text-xs font-semibold text-ink/50">Lab</span>
                  <span className="font-semibold text-ink">{item.lab_name || 'Unassigned'}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-ink/50">Quantity</span>
                  <span className="font-semibold text-ink">
                    {result.item_type === 'equipment'
                      ? `${item.available_qty ?? item.quantity} / ${item.quantity} avail`
                      : `${item.quantity} ${item.unit || 'pcs'}`}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-ink/50">Status</span>
                  <span className="badge-ink capitalize mt-0.5">{itemStatus}</span>
                </div>
              </div>

              {/* Action Buttons Based on Backend Permissions */}
              <div className="pt-3 border-t border-ink/10 flex flex-wrap items-center gap-2.5">
                {perms.can_borrow && (
                  <button
                    type="button"
                    onClick={() => setActiveAction(activeAction === 'borrow' ? null : 'borrow')}
                    className="btn-primary text-sm"
                  >
                    Request to Borrow
                  </button>
                )}
                {perms.can_report_maintenance && (
                  <button
                    type="button"
                    onClick={() => setActiveAction(activeAction === 'maintenance' ? null : 'maintenance')}
                    className="btn-ghost text-sm"
                  >
                    Report Maintenance
                  </button>
                )}
                {perms.can_add_stock && (
                  <button
                    type="button"
                    onClick={() => setActiveAction(activeAction === 'stock' ? null : 'stock')}
                    className="btn-primary text-sm"
                  >
                    Add Stock
                  </button>
                )}

                <button
                  type="button"
                  onClick={resumeScan}
                  className="ml-auto text-sm font-semibold text-primary hover:underline"
                >
                  Scan Another
                </button>
              </div>

              {/* Inline Borrow Request Form */}
              {activeAction === 'borrow' && perms.can_borrow && (
                <form onSubmit={handleBorrowSubmit} className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <h4 className="text-sm font-semibold text-ink">Borrow Request</h4>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink/70 mb-1">Quantity</label>
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, Number(item.available_qty || 1))}
                        required
                        className="input"
                        value={borrowForm.quantity}
                        onChange={(e) => setBorrowForm({ ...borrowForm, quantity: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink/70 mb-1">Due Date</label>
                      <input
                        type="datetime-local"
                        required
                        className="input"
                        value={borrowForm.due_date}
                        onChange={(e) => setBorrowForm({ ...borrowForm, due_date: e.target.value })}
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    className="input"
                    placeholder="Purpose (optional)"
                    value={borrowForm.purpose}
                    onChange={(e) => setBorrowForm({ ...borrowForm, purpose: e.target.value })}
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" className="btn-ghost text-xs" onClick={() => setActiveAction(null)}>
                      Cancel
                    </button>
                    <button type="submit" disabled={actionBusy} className="btn-primary text-xs">
                      {actionBusy ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </div>
                </form>
              )}

              {/* Inline Report Maintenance Form */}
              {activeAction === 'maintenance' && perms.can_report_maintenance && (
                <form onSubmit={handleMaintenanceSubmit} className="space-y-3 rounded-xl border border-ink/15 bg-ink/5 p-4">
                  <h4 className="text-sm font-semibold text-ink">Report Maintenance</h4>
                  <select
                    className="input"
                    value={maintForm.type}
                    onChange={(e) => setMaintForm({ ...maintForm, type: e.target.value })}
                  >
                    <option value="repair">Repair</option>
                    <option value="calibration">Calibration</option>
                    <option value="inspection">Inspection</option>
                  </select>
                  <input
                    type="text"
                    className="input"
                    placeholder="Describe the issue..."
                    value={maintForm.notes}
                    onChange={(e) => setMaintForm({ ...maintForm, notes: e.target.value })}
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" className="btn-ghost text-xs" onClick={() => setActiveAction(null)}>
                      Cancel
                    </button>
                    <button type="submit" disabled={actionBusy} className="btn-primary text-xs">
                      {actionBusy ? 'Logging...' : 'Submit Report'}
                    </button>
                  </div>
                </form>
              )}

              {/* Inline Add Stock Form */}
              {activeAction === 'stock' && perms.can_add_stock && (
                <form onSubmit={handleStockSubmit} className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <h4 className="text-sm font-semibold text-ink">Add Component Stock</h4>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="number"
                      min={1}
                      required
                      className="input"
                      placeholder="Quantity to add"
                      value={stockForm.quantity}
                      onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })}
                    />
                    <input
                      type="text"
                      className="input"
                      placeholder="Notes (optional)"
                      value={stockForm.notes}
                      onChange={(e) => setStockForm({ ...stockForm, notes: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" className="btn-ghost text-xs" onClick={() => setActiveAction(null)}>
                      Cancel
                    </button>
                    <button type="submit" disabled={actionBusy} className="btn-primary text-xs">
                      {actionBusy ? 'Saving...' : 'Confirm Stock IN'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
