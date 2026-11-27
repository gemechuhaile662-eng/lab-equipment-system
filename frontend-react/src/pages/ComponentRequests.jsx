import React, { useEffect, useState } from 'react';
import api from '../api';

export default function ComponentRequests() {
  const [user, setUser] = useState(null);
  const [components, setComponents] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({ component_id: '', quantity: 1, reason: '' });

  const loadData = async () => {
    const storedUser = JSON.parse(sessionStorage.getItem('user'));
    setUser(storedUser);
    try {
      const items = await api.get('/api/items');
      setComponents(items.data.filter(i => i.item_type === 'component'));
      const reqs = await api.get('/api/requests');
      setRequests(reqs.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { loadData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/requests', form);
      alert('Request submitted!');
      setForm({ component_id: '', quantity: 1, reason: '' });
      loadData();
    } catch (err) { alert('Failed'); }
  };

  if (!user) return null;
  const isManager = user.role === 'Admin' || user.role === 'Storekeeper';

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Component Requests</h2>
      {!isManager && (
        <div style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '30px' }}>
          <h3 style={{ marginTop: 0 }}>Request Parts for Repair</h3>
          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>Component</label>
              <select value={form.component_id} onChange={e => setForm({...form, component_id: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                <option value="">Select...</option>
                {components.map(c => <option key={c.id} value={c.id}>{c.name} (Avail: {c.quantity})</option>)}
              </select>
            </div>
            <div style={{ width: '100px' }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>Qty</label>
              <input type="number" min="1" value={form.quantity} onChange={e => setForm({...form, quantity: parseInt(e.target.value)})} required style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
            </div>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>Reason</label>
              <input type="text" value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} placeholder="e.g. Fixing PLC Trainer" required style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
            </div>
            <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Submit Request</button>
          </form>
        </div>
      )}

      <h3>Request History</h3>
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
        {requests.map(r => (
          <div key={r.request_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '15px 0', borderBottom: '1px solid #f1f5f9' }}>
            <div>
              <strong>{r.Component?.comp_name}</strong> (Qty: {r.quantity})
              <div style={{ fontSize: '13px', color: '#64748b' }}>By {r.Technician?.full_name} • Reason: {r.reason}</div>
            </div>
            <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', backgroundColor: r.status === 'approved' ? '#dcfce7' : '#fef3c7', color: r.status === 'approved' ? '#15803d' : '#b45309' }}>
              {r.status.toUpperCase()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}