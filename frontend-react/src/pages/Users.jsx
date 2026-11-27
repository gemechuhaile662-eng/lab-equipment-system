import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, Spinner, ToastBanner } from '../components/UiFeedback';

const EMPTY_FORM = {
  full_name: '',
  email: '',
  password: '',
  role: 'Technician',
  lab_id: '',
  status: 'active',
};

export default function Users() {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState('users'); // 'users' | 'permissions'
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState(['Admin', 'Storekeeper', 'Technician', 'Viewer']);
  const [labs, setLabs] = useState([]);
  const [permMatrix, setPermMatrix] = useState({ roles: [], permissions: [] });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, lRes, rRes, pRes] = await Promise.all([
        api.get('/users'),
        api.get('/labs').catch(() => ({ data: [] })),
        api.get('/users/roles').catch(() => ({ data: [] })),
        api.get('/users/permissions').catch(() => ({ data: { roles: [], permissions: [] } })),
      ]);
      setUsers(uRes.data || []);
      setLabs(lRes.data || []);
      if (Array.isArray(rRes.data) && rRes.data.length > 0) {
        setRoles(rRes.data.map((r) => r.name));
      }
      setPermMatrix(pRes.data || { roles: [], permissions: [] });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load users' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setForm({
      full_name: u.full_name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'Viewer',
      lab_id: u.lab_id ? String(u.lab_id) : '',
      status: u.status || 'active',
    });
    setModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });

    const payload = {
      ...form,
      lab_id: form.lab_id ? Number(form.lab_id) : null,
    };

    try {
      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        setFeedback({ type: 'success', text: 'User updated successfully.' });
      } else {
        await api.post('/users', payload);
        setFeedback({ type: 'success', text: 'User registered successfully.' });
      }
      setModalOpen(false);
      setEditingUser(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to save user' });
    } finally {
      setBusy(false);
    }
  };

  const updateAssignment = async (id, patch) => {
    try {
      await api.patch(`/users/${id}/role`, patch);
      setFeedback({ type: 'success', text: 'User updated.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Update failed' });
    }
  };

  const toggleStatus = async (u) => {
    const nextStatus = u.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/users/${u.id}/status`, { status: nextStatus });
      setFeedback({
        type: 'success',
        text: `${u.full_name} is now ${nextStatus}.`,
      });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Status update failed' });
    }
  };

  const toggleRolePermission = async (roleObj, code) => {
    if (roleObj.name === 'Admin') return;
    const has = roleObj.permissions.includes(code);
    const nextPerms = has
      ? roleObj.permissions.filter((p) => p !== code)
      : [...roleObj.permissions, code];

    try {
      await api.put(`/users/roles/${roleObj.id}/permissions`, { permissions: nextPerms });
      setFeedback({ type: 'success', text: `Updated ${roleObj.name} permission "${code}".` });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to update permission' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Users & Permissions</h1>
          <p className="text-sm text-ink/60 mt-0.5">
            Register laboratory staff, assign labs/roles, activate or deactivate accounts, and configure RBAC permissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className={tab === 'users' ? 'btn-primary' : 'btn-ghost'}
            onClick={() => setTab('users')}
          >
            Users ({users.length})
          </button>
          <button
            type="button"
            className={tab === 'permissions' ? 'btn-primary' : 'btn-ghost'}
            onClick={() => setTab('permissions')}
          >
            Permissions Matrix
          </button>
          {tab === 'users' && (
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              + New User
            </button>
          )}
        </div>
      </div>

      <ToastBanner feedback={feedback} onClose={() => setFeedback({ type: '', text: '' })} />

      {loading ? (
        <div className="card">
          <Spinner label="Loading users and permissions..." />
        </div>
      ) : tab === 'users' ? (
        <div className="card overflow-x-auto">
          {!users.length ? (
            <EmptyState title="No users found" />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Assigned Lab</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-primary/5 transition-colors">
                      <td className="font-semibold text-ink">{u.full_name}</td>
                      <td className="text-ink/70">{u.email}</td>
                      <td>
                        <select
                          className="input w-36 py-1.5 text-xs font-semibold"
                          value={u.role}
                          onChange={(e) => updateAssignment(u.id, { role: e.target.value })}
                        >
                          {roles.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="input w-56 py-1.5 text-xs"
                          value={u.lab_id ? String(u.lab_id) : ''}
                          onChange={(e) =>
                            updateAssignment(u.id, { lab_id: e.target.value ? Number(e.target.value) : null })
                          }
                        >
                          <option value="">Unassigned</option>
                          {labs.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={u.status === 'active' ? 'badge-primary capitalize' : 'badge-ink capitalize'}>
                          {u.status}
                        </span>
                      </td>
                      <td className="text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          className="btn-ghost py-1 px-2.5 text-xs"
                          onClick={() => openEditModal(u)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          className="btn-ghost py-1 px-2.5 text-xs"
                          onClick={() => toggleStatus(u)}
                        >
                          {u.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="card overflow-x-auto space-y-3">
          <p className="text-xs text-ink/60">
            Click any checkbox to grant or revoke permissions for Storekeeper, Technician, or Viewer roles. Admin always retains full access.
          </p>
          <table className="table">
            <thead>
              <tr>
                <th>Permission Code</th>
                {permMatrix.roles.map((r) => (
                  <th key={r.id} className="text-center">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permMatrix.permissions.map((code) => (
                <tr key={code} className="hover:bg-primary/5 transition-colors">
                  <td className="font-mono text-xs font-semibold text-ink">{code}</td>
                  {permMatrix.roles.map((r) => {
                    const checked = r.permissions.includes(code);
                    const locked = r.name === 'Admin';
                    return (
                      <td key={`${r.id}-${code}`} className="text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={locked}
                          onChange={() => toggleRolePermission(r, code)}
                          className="h-4 w-4 accent-primary cursor-pointer disabled:opacity-60"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <form onSubmit={handleSaveUser} className="card max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">
                {editingUser ? `Edit ${editingUser.full_name}` : 'Register New User'}
              </h2>
              <button
                type="button"
                className="btn-ghost py-1 px-2 text-xs"
                onClick={() => setModalOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink/70 mb-1">Full Name *</label>
                <input
                  className="input"
                  required
                  placeholder="Abebe Kebede"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink/70 mb-1">Email Address *</label>
                <input
                  className="input"
                  type="email"
                  required
                  placeholder="user@lab.edu"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink/70 mb-1">
                  {editingUser ? 'New Password (leave blank to keep current)' : 'Temporary Password *'}
                </label>
                <input
                  className="input"
                  type="password"
                  required={!editingUser}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink/70 mb-1">Role</label>
                <select
                  className="input"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink/70 mb-1">Assigned Lab</label>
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
              {editingUser && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink/70 mb-1">Status</label>
                  <select
                    className="input"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="btn-primary" disabled={busy}>
                {busy ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
