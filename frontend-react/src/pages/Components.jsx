import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';

const EMPTY_FORM = {
  part_code: '',
  name: '',
  type: '',
  lab_id: '',
  quantity: 0,
  min_quantity: 10,
  unit: 'pcs',
};

const COMPONENT_TYPES = [
  'Resistor',
  'Capacitor',
  'Inductor',
  'Active',
  'Passive',
  'Microcontroller',
  'Prototyping',
  'Sensor',
];

export default function Components() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [labs, setLabs] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingQty, setEditingQty] = useState({});

  // Search & filters
  const [search, setSearch] = useState('');
  const [labFilter, setLabFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (labFilter) params.set('lab_id', labFilter);
      if (lowStockOnly) params.set('low_stock', 'true');

      const query = params.toString() ? `?${params.toString()}` : '';
      const [compRes, labRes] = await Promise.all([
        api.get(`/components${query}`),
        api.get('/labs').catch(() => ({ data: [] })),
      ]);
      setItems(compRes.data || []);
      setLabs(labRes.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load components' });
    } finally {
      setLoading(false);
    }
  }, [search, labFilter, lowStockOnly]);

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
      min_quantity: Number(form.min_quantity),
    };

    try {
      if (editingId) {
        await api.put(`/components/${editingId}`, payload);
        setFeedback({ type: 'success', text: 'Component updated successfully.' });
      } else {
        await api.post('/components', payload);
        setFeedback({ type: 'success', text: 'Component added successfully.' });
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
      part_code: item.part_code || '',
      name: item.name || '',
      type: item.type || '',
      lab_id: item.lab_id ? String(item.lab_id) : '',
      quantity: item.quantity ?? 0,
      min_quantity: item.min_quantity ?? 10,
      unit: item.unit || 'pcs',
    });
    setShowForm(true);
    setFeedback({ type: '', text: '' });
  };

  const handleUpdateQty = async (item, nextQty) => {
    const qty = Math.max(0, Number(nextQty));
    try {
      await api.put(`/components/${item.id}`, { quantity: qty });
      setEditingQty((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      setFeedback({ type: 'success', text: `Updated ${item.name} quantity to ${qty}.` });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to update quantity' });
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete component "${item.name}" (${item.part_code})?`)) return;
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/components/${item.id}`);
      setFeedback({ type: 'success', text: 'Component deleted.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to delete component' });
    }
  };

  const canCreate = can('components:create');
  const canUpdate = can('components:update');
  const canDelete = can('components:delete');
  const canShowForm = showForm && (editingId ? canUpdate : canCreate);
  const lowCount = items.filter((c) => Number(c.quantity) < Number(c.min_quantity)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Components</h1>
          <p className="text-sm text-ink/60 mt-0.5">
            Electronic and consumable parts (Resistors, Capacitors, Inductors). Soft indigo rows are below minimum stock.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="badge-primary">{items.length} parts</span>
          {lowCount > 0 && <span className="badge-ink">{lowCount} low stock</span>}
          {canCreate && (
            <button type="button" className="btn-primary" onClick={startCreate}>
              {showForm && !editingId ? 'Close Form' : '+ Add Component'}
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
              {editingId ? 'Update Component' : 'Add Component'}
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
              <label className="block text-xs font-semibold text-ink/70 mb-1">Part Code *</label>
              <input
                className="input"
                required
                placeholder="CP-1007"
                value={form.part_code}
                onChange={(e) => setForm({ ...form, part_code: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-ink/70 mb-1">Component Name *</label>
              <input
                className="input"
                required
                placeholder="Resistor 10k Ohm (1/4W)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Type *</label>
              <input
                className="input"
                required
                list="component-types"
                placeholder="Resistor / Passive"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              />
              <datalist id="component-types">
                {COMPONENT_TYPES.map((t) => (
                  <option key={t} value={t} />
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
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-ink/70 mb-1">Qty</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink/70 mb-1">Min</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  required
                  value={form.min_quantity}
                  onChange={(e) => setForm({ ...form, min_quantity: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink/70 mb-1">Unit</label>
                <input
                  className="input"
                  value={form.unit}
                  placeholder="pcs"
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Add Component'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="card p-4 flex flex-col md:flex-row gap-3">
        <input
          className="input flex-1"
          placeholder="Search by part code, name, or type..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input md:w-64"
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
        <label className="inline-flex items-center gap-2 rounded-lg border border-ink/20 bg-surface px-3.5 py-2 text-sm font-medium text-ink cursor-pointer whitespace-nowrap">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Low Stock Only
        </label>
      </div>

      {/* Components Table */}
      <div className="card overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-sm text-ink/60">Loading components...</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Part Code</th>
                <th>Name</th>
                <th>Type</th>
                <th>Laboratory</th>
                <th>Quantity</th>
                <th>Min Qty</th>
                {(canUpdate || canDelete) && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((c) => {
                const isLow = Number(c.quantity) < Number(c.min_quantity);
                const draftQty = editingQty[c.id] ?? c.quantity;
                return (
                  <tr key={c.id} className={isLow ? 'bg-primary/5' : 'hover:bg-ink/5 transition-colors'}>
                    <td className="font-mono text-xs font-semibold text-primary">{c.part_code}</td>
                    <td className="font-semibold text-ink">
                      {c.name}
                      {isLow && <span className="badge-primary ml-2">Low</span>}
                    </td>
                    <td className="text-ink/75">{c.type}</td>
                    <td className="text-ink/75">{c.lab_name || 'Unassigned'}</td>
                    <td className="font-semibold">
                      {c.quantity} {c.unit}
                    </td>
                    <td className="text-ink/60">{c.min_quantity}</td>
                    {(canUpdate || canDelete) && (
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {canUpdate && (
                            <>
                              <input
                                type="number"
                                min={0}
                                className="input w-20 py-1 text-xs"
                                value={draftQty}
                                onChange={(e) => setEditingQty({ ...editingQty, [c.id]: e.target.value })}
                              />
                              <button
                                type="button"
                                className="btn-primary py-1 px-2.5 text-xs"
                                onClick={() => handleUpdateQty(c, draftQty)}
                              >
                                Save Qty
                              </button>
                              <button
                                type="button"
                                className="btn-ghost py-1 px-2.5 text-xs"
                                onClick={() => startEdit(c)}
                              >
                                Edit
                              </button>
                            </>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="btn-ghost py-1 px-2.5 text-xs text-ink/80 hover:bg-ink/10"
                              onClick={() => handleDelete(c)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
              {!items.length && (
                <tr>
                  <td colSpan={canUpdate || canDelete ? 7 : 6} className="py-8 text-center text-ink/50">
                    No components found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
