import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, Spinner, ToastBanner } from '../components/UiFeedback';

const EMPTY_FORM = {
  name: '',
  contact_person: '',
  email: '',
  phone: '',
  address: '',
  category: '',
  notes: '',
  status: 'active',
};

export default function Suppliers() {
  const { can } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      const query = params.toString() ? `?${params.toString()}` : '';

      const res = await api.get(`/suppliers${query}`);
      setSuppliers(res.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load suppliers' });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      if (editingId) {
        await api.put(`/suppliers/${editingId}`, form);
        setFeedback({ type: 'success', text: 'Supplier updated successfully.' });
      } else {
        await api.post('/suppliers', form);
        setFeedback({ type: 'success', text: 'Supplier added successfully.' });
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

  const startEdit = (s) => {
    setEditingId(s.id);
    setForm({
      name: s.name || '',
      contact_person: s.contact_person || '',
      email: s.email || '',
      phone: s.phone || '',
      address: s.address || '',
      category: s.category || '',
      notes: s.notes || '',
      status: s.status || 'active',
    });
    setShowForm(true);
    setFeedback({ type: '', text: '' });
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Delete supplier "${s.name}"?`)) return;
    try {
      await api.delete(`/suppliers/${s.id}`);
      setFeedback({ type: 'success', text: 'Supplier deleted.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to delete supplier' });
    }
  };

  const canManage = can('suppliers:manage');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Suppliers</h1>
          <p className="text-sm text-ink/60 mt-0.5">
            Manage approved laboratory equipment and electronic component vendors.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="badge-primary">{suppliers.length} suppliers</span>
          {canManage && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
                setShowForm((v) => !v);
              }}
            >
              {showForm && !editingId ? 'Close Form' : '+ Add Supplier'}
            </button>
          )}
        </div>
      </div>

      <ToastBanner feedback={feedback} onClose={() => setFeedback({ type: '', text: '' })} />

      {showForm && canManage && (
        <form onSubmit={handleSubmit} className="card space-y-4 border-primary/25 bg-primary/5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              {editingId ? 'Update Supplier' : 'Register New Supplier'}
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

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Supplier Name *</label>
              <input
                className="input"
                required
                placeholder="Addis Lab Instruments PLC"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Contact Person</label>
              <input
                className="input"
                placeholder="Mulugeta Bekele"
                value={form.contact_person}
                onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Category</label>
              <input
                className="input"
                placeholder="Test Instruments / Components"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Email</label>
              <input
                className="input"
                type="email"
                placeholder="sales@vendor.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Phone</label>
              <input
                className="input"
                placeholder="+251-11-555-0101"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Status</label>
              <select
                className="input"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-ink/70 mb-1">Address</label>
              <input
                className="input"
                placeholder="City, Street, Building"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink/70 mb-1">Notes</label>
              <input
                className="input"
                placeholder="Delivery lead time, warranty..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Save Supplier'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="card p-4 grid gap-3 md:grid-cols-2">
        <input
          className="input"
          placeholder="Search supplier name, contact person, category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Suppliers Table */}
      <div className="card overflow-x-auto">
        {loading ? (
          <Spinner label="Loading suppliers..." />
        ) : !suppliers.length ? (
          <EmptyState title="No suppliers found" subtitle="Add a supplier to track procurement contacts." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Contact</th>
                <th>Category</th>
                <th>Address</th>
                <th>Status</th>
                {canManage && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-primary/5 transition-colors">
                  <td>
                    <div className="font-semibold text-ink">{s.name}</div>
                    {s.notes && <div className="text-xs text-ink/50">{s.notes}</div>}
                  </td>
                  <td>
                    <div className="text-ink/85">{s.contact_person || '—'}</div>
                    <div className="text-xs text-ink/60">
                      {[s.phone, s.email].filter(Boolean).join(' • ') || 'No contact info'}
                    </div>
                  </td>
                  <td className="text-ink/80">{s.category || '—'}</td>
                  <td className="text-ink/70 text-xs">{s.address || '—'}</td>
                  <td>
                    <span className={s.status === 'active' ? 'badge-primary capitalize' : 'badge-ink capitalize'}>
                      {s.status}
                    </span>
                  </td>
                  {canManage && (
                    <td className="text-right space-x-2 whitespace-nowrap">
                      <button type="button" className="btn-ghost py-1 px-2.5 text-xs" onClick={() => startEdit(s)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-ghost py-1 px-2.5 text-xs text-ink/80 hover:bg-ink/10"
                        onClick={() => handleDelete(s)}
                      >
                        Delete
                      </button>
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
