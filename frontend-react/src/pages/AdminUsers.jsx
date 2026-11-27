import React, { useEffect, useState } from 'react';
import api from '../api';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState({ full_name: '', email: '', password: '', role: 'Storekeeper' });
  const [msg, setMsg] = useState('');

  const loadUsers = async () => {
    try {
      const res = await api.get('/api/users');
      setUsers(res.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/users', formData);
      setMsg('✅ Account created!');
      setFormData({ full_name: '', email: '', password: '', role: 'Storekeeper' });
      loadUsers();
    } catch (err) { setMsg('❌ ' + (err.response?.data?.error || err.message)); }
  };

  const changeRole = async (id, role) => {
    try {
      await api.put(`/api/users/${id}/role`, { role });
      loadUsers();
    } catch (err) { alert('Failed'); }
  };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>User Management</h2>
      <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '30px' }}>
        <h3 style={{ marginTop: 0 }}>Create Account</h3>
        {msg && <p style={{ color: msg.includes('✅') ? '#15803d' : '#b91c1c', fontWeight: 'bold' }}>{msg}</p>}
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <input required placeholder="Full Name" value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
          <input required type="email" placeholder="Email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
          <input required type="text" placeholder="Password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} style={{ width: '150px', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
          <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>
            <option value="Viewer">Viewer</option>
            <option value="Technician">Technician</option>
            <option value="Storekeeper">Storekeeper</option>
            <option value="Admin">Admin</option>
          </select>
          <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Create</button>
        </form>
      </div>

      <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
              <th style={{ padding: '15px' }}>Name</th>
              <th style={{ padding: '15px' }}>Email</th>
              <th style={{ padding: '15px' }}>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.user_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '15px', fontWeight: 'bold' }}>{u.full_name}</td>
                <td style={{ padding: '15px', color: '#64748b' }}>{u.email}</td>
                <td style={{ padding: '15px' }}>
                  <select value={u.role} onChange={(e) => changeRole(u.user_id, e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>
                    <option value="Viewer">Viewer</option>
                    <option value="Technician">Technician</option>
                    <option value="Storekeeper">Storekeeper</option>
                    <option value="Admin">Admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}