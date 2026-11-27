import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';

const EMPTY_FORM = {
  asset_code: '',
  name: '',
  category: '',
  lab_id: '',
  quantity: 1,
  available_qty: 1,
  status: 'available',
};

const CATEGORIES = [
  'Test Instrument',
  'Oscilloscope',
  'Multimeter',
  'Power Supply',
  'Power',
  'Machine',
  'Trainer',
  'Other',
];

export default function Equipment() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [labs, setLabs] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // Search & filters
  const [search, setSearch] = useState('');
  const [labFilter, setLabFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // QR modal state
  const [qrItem, setQrItem] = useState(null);
  const [qrBusy, setQrBusy] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (labFilter) params.set('lab_id', labFilter);
      if (statusFilter) params.set('status', statusFilter);

      const query = params.toString() ? `?${params.toString()}` : '';
      const [eqRes, labRes] = await Promise.all([
        api.get(`/equipment${query}`),
        api.get('/labs').catch(() => ({ data: [] })),
      ]);
      setItems(eqRes.data || []);
      setLabs(labRes.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load equipment' });
    } finally {
      setLoading(false);
    }
  }, [search, labFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });

    const payload = {
      ...form,
      lab_id: form.lab_id ? Number(form.lab_id) : null,
      quantity: Number(form.quantity),
      available_qty: editingId ? Number(form.available_qty) : Number(form.quantity),
    };

    try {
      if (editingId) {
        await api.put(`/equipment/${editingId}`, payload);
        setFeedback({ type: 'success', text: 'Equipment updated successfully.' });
      } else {
        await api.post('/equipment', payload);
        setFeedback({ type: 'success', text: 'Equipment registered successfully.' });
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Operation failed' });
    } finally {
      setBusy(false);
    }
  };

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFeedback({ type: '', text: '' });
    setShowForm((prev) => !prev);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      asset_code: item.asset_code || '',
      name: item.name || '',
      category: item.category || '',
      lab_id: item.lab_id ? String(item.lab_id) : '',
      quantity: item.quantity ?? 1,
      available_qty: item.available_qty ?? 1,
      status: item.status || 'available',
    });
    setShowForm(true);
    setFeedback({ type: '', text: '' });
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" (${item.asset_code})?`)) return;
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/equipment/${item.id}`);
      setFeedback({ type: 'success', text: 'Equipment removed.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to delete equipment' });
    }
  };

  const openQr = async (item) => {
    setQrBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const { data } = await api.get(`/equipment/${item.id}/qr`);
      setQrItem(data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to generate QR code' });
    } finally {
      setQrBusy(false);
    }
  };

  const canCreate = can('equipment:create');
  const canUpdate = can('equipment:update');
  const canDelete = can('equipment:delete');
  const canShowForm = showForm && (editingId ? canUpdate : canCreate);

  const totalUnits = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
  const availableUnits = items.reduce((sum, i) => sum + Number(i.available_qty || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Equipment</h1>
          <p className="text-sm text-ink/60 mt-0.5">
            Track laboratory equipment inventory, availability, and QR asset codes.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="badge-primary">
            {items.length} assets ({availableUnits}/{totalUnits} avail)
          </span>
          {canCreate && (
            <button type="button" className="btn-primary" onClick={startCreate}>
              {showForm && !editingId ? 'Close Form' : '+ Add Equipment'}
            </button>
          )}
        </div>
      </div>

      {feedback.text && (
        <div
          className={
            'rounded-xl border px-4 py-3 text-sm font-medium ' +
            (feedback.type === 'error'
              ? 'border-ink/20 bg-ink/5 text-ink'
              : 'border-primary/20 bg-primary/10 text-primary')
          }
        >
          {feedback.text}
        </div>
      )}

      {canShowForm && (
        <form onSubmit={handleSubmit} className="card space-y-4 border-primary/25 bg-primary/5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              {editingId ? 'Update Equipment' : 'Register New Equipment'}
            </h2>
            <button
              type="button"
              className="btn-ghost py-1 text-xs"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
                setShowForm(false);
              }}
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Asset Code *</label>
              <input
                className="input"
                required
                placeholder="EQ-0008"
                value={form.asset_code}
                onChange={(e) => setForm({ ...form, asset_code: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-ink/70 mb-1">Equipment Name *</label>
              <input
                className="input"
                required
                placeholder="Digital Oscilloscope 100MHz"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Category</label>
              <input
                className="input"
                list="equipment-categories"
                placeholder="Test Instrument"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <datalist id="equipment-categories">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Laboratory</label>
              <select
                className="input"
                value={form.lab_id}
                onChange={(e) => setForm({ ...form, lab_id: e.target.value })}
              >
                <option value="">-- Unassigned --</option>
                {labs.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Total Qty *</label>
              <input
                className="input"
                type="number"
                min={1}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </div>

            {editingId && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-ink/70 mb-1">Available Qty</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={form.quantity}
                    required
                    value={form.available_qty}
                    onChange={(e) => setForm({ ...form, available_qty: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink/70 mb-1">Status</label>
                  <select
                    className="input"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="available">Available</option>
                    <option value="under_maintenance">Under Maintenance</option>
                    <option value="damaged">Damaged</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Register Equipment'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="card p-4 grid gap-3 md:grid-cols-3">
        <input
          className="input"
          placeholder="Search asset code, name, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input"
          value={labFilter}
          onChange={(e) => setLabFilter(e.target.value)}
        >
          <option value="">All Laboratories</option>
          {labs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="under_maintenance">Under Maintenance</option>
          <option value="damaged">Damaged</option>
          <option value="retired">Retired</option>
        </select>
      </div>

      {/* Equipment Table */}
      <div className="card overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-sm text-ink/60">Loading equipment...</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Asset Code</th>
                <th>Equipment Name</th>
                <th>Category</th>
                <th>Laboratory</th>
                <th>Quantity</th>
                <th>Available</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-primary/5 transition-colors">
                  <td className="font-mono text-xs font-semibold text-primary">{item.asset_code}</td>
                  <td className="font-semibold text-ink">{item.name}</td>
                  <td className="text-ink/70">{item.category || '—'}</td>
                  <td className="text-ink/80">{item.lab_name || 'Unassigned'}</td>
                  <td>{item.quantity}</td>
                  <td>
                    <span className={item.available_qty > 0 ? 'badge-primary' : 'badge-ink'}>
                      {item.available_qty}
                    </span>
                  </td>
                  <td>
                    <span className={item.status === 'available' ? 'badge-primary capitalize' : 'badge-ink capitalize'}>
                      {String(item.status || 'available').replace('_', ' ')}
                    </span>
                  </td>
                  <td className="text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      className="btn-ghost py-1 px-2.5 text-xs"
                      disabled={qrBusy}
                      onClick={() => openQr(item)}
                    >
                      QR
                    </button>
                    {canUpdate && (
                      <button type="button" className="btn-ghost py-1 px-2.5 text-xs" onClick={() => startEdit(item)}>
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        className="btn-ghost py-1 px-2.5 text-xs text-ink/80 hover:bg-ink/10"
                        onClick={() => handleDelete(item)}
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!items.length && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-ink/50">
                    No equipment found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* QR Code Modal */}
      {qrItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="card max-w-sm w-full text-center space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-primary">{qrItem.asset_code}</span>
              <button type="button" className="btn-ghost py-1 px-2 text-xs" onClick={() => setQrItem(null)}>
                Close
              </button>
            </div>
            <h3 className="text-lg font-bold text-ink">{qrItem.name}</h3>
            <div className="flex justify-center">
              <img
                src={qrItem.qrDataUrl}
                alt={`QR for ${qrItem.asset_code}`}
                className="rounded-xl border border-ink/10 p-2 bg-surface"
              />
            </div>
            <p className="text-xs text-ink/60">{qrItem.lab_name || 'Unassigned'}</p>
            <a
              href={qrItem.qrDataUrl}
              download={`${qrItem.asset_code}-qr.png`}
              className="btn-primary w-full"
            >
              Download QR PNG
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
