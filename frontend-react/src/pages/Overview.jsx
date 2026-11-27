import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Overview() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/api/items')
      .then(res => { setItems(res.data); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); });
  }, []);

  if (loading) return <div>Loading...</div>;

  const equipmentList = items.filter(i => i.item_type === 'equipment');
  const componentList = items.filter(i => i.item_type === 'component');

  return (
    <div>
      {/* STAT CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
        <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>Total Equipment</h3>
          <p style={{ margin: '10px 0 0 0', fontSize: '32px', fontWeight: 'bold', color: '#0f172a' }}>{equipmentList.length}</p>
        </div>
        <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>Total Components</h3>
          <p style={{ margin: '10px 0 0 0', fontSize: '32px', fontWeight: 'bold', color: '#0f172a' }}>{componentList.length}</p>
        </div>
      </div>

      {/* EQUIPMENT LIST */}
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '30px' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0' }}><h2 style={{ margin: 0, fontSize: '18px' }}>📦 Equipment</h2></div>
        <div style={{ padding: '0 20px' }}>
          {equipmentList.map((item, i) => (
            <div key={item.id} onClick={() => navigate(`/dashboard/item/equipment/${item.id}`)} style={{ padding: '15px 0', borderBottom: i !== equipmentList.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ color: '#0f172a' }}>{item.name}</strong>
                <div style={{ fontSize: '13px', color: '#64748b' }}>{item.category} • {item.asset_tag}</div>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#10b981' }}>{item.status.toUpperCase()}</span>
            </div>
          ))}
        </div>
      </div>

      {/* COMPONENTS LIST */}
      <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0' }}><h2 style={{ margin: 0, fontSize: '18px' }}>🔧 Components</h2></div>
        <div style={{ padding: '0 20px' }}>
          {componentList.map((item, i) => (
            <div key={item.id} onClick={() => navigate(`/dashboard/item/component/${item.id}`)} style={{ padding: '15px 0', borderBottom: i !== componentList.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ color: '#0f172a' }}>{item.name}</strong>
                <div style={{ fontSize: '13px', color: '#64748b' }}>{item.category} • {item.qr_code}</div>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#0f172a' }}>Qty: {item.quantity}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}