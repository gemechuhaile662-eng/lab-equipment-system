import React, { useEffect, useState } from 'react';
import api from '../api';

export default function StockManagement() {
  const [components, setComponents] = useState([]);
  const [history, setHistory] = useState([]);
  const [form, setForm] = useState({ component_id: '', type: 'IN', quantity: 1, notes: '' });

  const loadData = async () => {
    try {
      const items = await api.get('/api/items');
      setComponents(items.data.filter(i => i.item_type === 'component'));
      const hist = await api.get('/api/stock/history');
      setHistory(hist.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { loadData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/stock/adjust', form);
      alert('Stock updated!');
      setForm({ ...form, quantity: 1, notes: '' });
      loadData();
    } catch (err) { alert('Failed'); }
  };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Stock Management</h2>
      <form onSubmit={handleSubmit} style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '30px', display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>Component</label>
          <select value={form.component_id} onChange={e => setForm({...form, component_id: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
            <option value="">Select...</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name} (Qty: {c.quantity})</option>)}
          </select>
        </div>
        <div style={{ width: '120px' }}>
          <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>Action</label>
          <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
            <option value="IN">Stock IN</option>
            <option value="OUT">Stock OUT</option>
          </select>
        </div>
        <div style={{ width: '100px' }}>
          <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>Qty</label>
          <input type="number" min="1" value={form.quantity} onChange={e => setForm({...form, quantity: parseInt(e.target.value)})} required style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
        </div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>Notes</label>
          <input type="text" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="e.g. Purchased" style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
        </div>
        <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Submit</button>
      </form>

      <h3>Recent Movements</h3>
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
        {history.map(h => (
          <div key={h.txn_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
            <div>
              <strong>{h.Component?.comp_name}</strong> 
              <span style={{ color: '#64748b', fontSize: '13px', marginLeft: '10px' }}>{h.notes} by {h.User?.full_name}</span>
            </div>
            <div style={{ fontWeight: 'bold', color: h.txn_type === 'IN' ? '#15803d' : '#b91c1c' }}>
              {h.txn_type === 'IN' ? '+' : '-'}{h.quantity}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}