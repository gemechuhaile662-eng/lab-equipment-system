import React, { useState } from 'react';
import api from '../api';
import { useAuth } from '../auth/AuthContext';

export default function RegisterItem() {
  const { user } = useAuth();
  const [type, setType] = useState('equipment');
  const [form, setForm] = useState({ name: '', category: '', asset_tag: '', serial_no: '', quantity: 0, min_threshold: 0, unit_price: 0, lab_id: 1 });
  const [msg, setMsg] = useState({ text: '', type: '' });

  // Only Storekeeper has permission to register equipment and components
  // Admin role explicitly does NOT have equipment:create or components:create permissions
  const isAdmin = user?.role === 'Admin';
  const isStorekeeper = user?.role === 'Storekeeper';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isAdmin || !isStorekeeper) {
      setMsg({ text: '❌ Forbidden: Only Storekeepers are permitted to register items.', type: 'error' });
      return;
    }

    setMsg({ text: 'Saving...', type: 'info' });
    
    try {
      if (type === 'equipment') {
        await api.post('/api/items/equipment', {
          equip_name: form.name, category: form.category, asset_tag: form.asset_tag,
          serial_no: form.serial_no, unit_price: form.unit_price, lab_id: form.lab_id
        });
      } else {
        await api.post('/api/items/component', {
          comp_name: form.name, category: form.category, quantity: form.quantity,
          min_threshold: form.min_threshold, unit_price: form.unit_price, lab_id: form.lab_id
        });
      }
      setMsg({ text: '✅ Item registered successfully!', type: 'success' });
      setForm({ name: '', category: '', asset_tag: '', serial_no: '', quantity: 0, min_threshold: 0, unit_price: 0, lab_id: 1 });
    } catch (err) {
      setMsg({ text: '❌ Error: ' + (err.response?.data?.error || err.message), type: 'error' });
    }
  };

  // If user is Admin, hide the registration form completely
  if (isAdmin) {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2 style={{ marginTop: 0 }}>Register New Item</h2>
        <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: '16px' }}>🚫</div>
          <h3 style={{ margin: '0 0 10px 0', color: '#b91c1c' }}>Access Restricted</h3>
          <p style={{ color: '#64748b', fontSize: '15px', lineHeight: '1.6', margin: 0 }}>
            The <strong>Admin</strong> role does not have <code>equipment:create</code> or <code>components:create</code> permissions in the system.
            <br />
            Only the <strong>Storekeeper</strong> role has permission to register equipment and components.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ marginTop: 0 }}>Register New Item</h2>
      
      <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <button onClick={() => setType('equipment')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer', backgroundColor: type === 'equipment' ? '#2563eb' : '#f1f5f9', color: type === 'equipment' ? '#fff' : '#64748b' }}>📦 Equipment</button>
          <button onClick={() => setType('component')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer', backgroundColor: type === 'component' ? '#2563eb' : '#f1f5f9', color: type === 'component' ? '#fff' : '#64748b' }}>🔧 Component</button>
        </div>

        {msg.text && <div style={{ padding: '10px', marginBottom: '15px', borderRadius: '6px', backgroundColor: msg.type === 'error' ? '#fee2e2' : msg.type === 'success' ? '#dcfce7' : '#f1f5f9', color: msg.type === 'error' ? '#b91c1c' : msg.type === 'success' ? '#15803d' : '#0f172a' }}>{msg.text}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input required placeholder={type === 'equipment' ? "Equipment Name" : "Component Name"} value={form.name} onChange={e => setForm({...form, name: e.target.value})} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
          <input placeholder="Category (e.g. Test Instrument, Passive)" value={form.category} onChange={e => setForm({...form, category: e.target.value})} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
          
          {type === 'equipment' ? (
            <>
              <input required placeholder="Asset Tag (e.g. EQ-0021)" value={form.asset_tag} onChange={e => setForm({...form, asset_tag: e.target.value})} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Serial Number" value={form.serial_no} onChange={e => setForm({...form, serial_no: e.target.value})} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </>
          ) : (
            <>
              <input required type="number" placeholder="Initial Quantity" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input required type="number" placeholder="Min. Threshold Alert" value={form.min_threshold} onChange={e => setForm({...form, min_threshold: e.target.value})} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </>
          )}

          <input required type="number" placeholder="Unit Price (ETB)" value={form.unit_price} onChange={e => setForm({...form, unit_price: e.target.value})} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
          
          <button type="submit" style={{ padding: '14px', backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' }}>Save Item to Database</button>
        </form>
      </div>
    </div>
  );
}
