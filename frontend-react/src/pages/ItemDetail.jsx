import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';

export default function ItemDetail() {
  const { type, id } = useParams();
  const [item, setItem] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = JSON.parse(sessionStorage.getItem('user'));
    setUser(storedUser);

    api.get(`/api/items/${type}/${id}`)
      .then(res => { setItem(res.data); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); });
  }, [type, id]);

  const handleRequestBorrow = async () => {
    let qty = 1;
    if (type === 'component') {
      const input = window.prompt(`How many do you need to borrow?`, "1");
      if (!input || isNaN(input) || parseInt(input) < 1) return;
      qty = parseInt(input);
    } else {
      if (!window.confirm(`Request to borrow this equipment?`)) return;
    }

    try {
      await api.post('/api/borrowings', { 
        equip_id: type === 'equipment' ? item.equip_id : null, 
        comp_id: type === 'component' ? item.comp_id : null,
        quantity: qty
      });
      setMessage('✅ Borrow request sent to Admin for approval!');
    } catch (err) {
      setMessage('❌ Error: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleRequestMaintenance = async () => {
    const qty = window.prompt(`How many components needed for maintenance?`, "1");
    if (!qty || isNaN(qty) || parseInt(qty) < 1) return;
    
    const reason = window.prompt(`Reason for maintenance request:`, "Fixing equipment");
    if (!reason) return;

    try {
      await api.post('/api/requests', { 
        component_id: item.comp_id, 
        quantity: parseInt(qty),
        reason: reason
      });
      setMessage('✅ Maintenance/Component request sent to Admin!');
    } catch (err) {
      setMessage('❌ Error: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) return <div style={{ padding: '40px' }}>Loading...</div>;
  if (!item) return <div style={{ padding: '40px', color: '#b91c1c' }}>Item not found.</div>;

  const isEq = type === 'equipment';
  const canBorrow = user.role === 'Viewer' || user.role === 'Technician' || user.role === 'Admin';
  const canMaintain = user.role === 'Technician' || user.role === 'Admin';

  return (
    <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '12px', border: '1px solid #e2e8f0', maxWidth: '700px', margin: '0 auto' }}>
      <button onClick={() => navigate(-1)} style={{ marginBottom: '20px', padding: '8px 16px', cursor: 'pointer', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 'bold' }}>
        ← Back to Dashboard
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '20px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ margin: '0 0 10px 0', color: '#0f172a' }}>
            {isEq ? item.equip_name : item.comp_name}
          </h1>
          <span style={{ padding: '4px 10px', backgroundColor: isEq ? '#dbeafe' : '#dcfce7', color: isEq ? '#1e40af' : '#15803d', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold' }}>
            {type.toUpperCase()}
          </span>
        </div>
        <div style={{ fontSize: '48px' }}>{isEq ? '📦' : '🔧'}</div>
      </div>

      {message && (
        <div style={{ padding: '15px', backgroundColor: message.includes('✅') ? '#dcfce7' : '#fee2e2', color: message.includes('✅') ? '#15803d' : '#b91c1c', borderRadius: '8px', marginBottom: '20px', fontWeight: 'bold' }}>
          {message}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
        <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>QR CODE</div>
          <div style={{ fontSize: '16px', color: '#0f172a', fontWeight: 'bold', marginTop: '5px' }}>{item.qr_code || 'N/A'}</div>
        </div>
        <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>CATEGORY</div>
          <div style={{ fontSize: '16px', color: '#0f172a', fontWeight: 'bold', marginTop: '5px' }}>{item.category || 'N/A'}</div>
        </div>
        
        {isEq ? (
          <>
            <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>STATUS</div>
              <div style={{ fontSize: '16px', color: '#0f172a', fontWeight: 'bold', marginTop: '5px' }}>{item.status.toUpperCase()}</div>
            </div>
            <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>ASSET TAG</div>
              <div style={{ fontSize: '16px', color: '#0f172a', fontWeight: 'bold', marginTop: '5px' }}>{item.asset_tag || 'N/A'}</div>
            </div>
          </>
        ) : (
          <>
            <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>QUANTITY</div>
              <div style={{ fontSize: '16px', color: '#0f172a', fontWeight: 'bold', marginTop: '5px' }}>{item.quantity}</div>
            </div>
            <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>MIN THRESHOLD</div>
              <div style={{ fontSize: '16px', color: '#0f172a', fontWeight: 'bold', marginTop: '5px' }}>{item.min_threshold}</div>
            </div>
          </>
        )}
      </div>

      {/* ACTION BUTTONS */}
      <div style={{ display: 'flex', gap: '15px' }}>
        
        {/* VIEWER & TECHNICIAN: Borrow Request */}
        {canBorrow && (
          <button onClick={handleRequestBorrow} style={{ flex: 1, padding: '15px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer' }}>
            {isEq ? '📦 Request to Borrow' : '🛒 Request Components'}
          </button>
        )}

        {/* TECHNICIAN ONLY: Maintenance Request */}
        {canMaintain && !isEq && (
          <button onClick={handleRequestMaintenance} style={{ flex: 1, padding: '15px', backgroundColor: '#0f172a', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer' }}>
            🔧 Request for Maintenance
          </button>
        )}
      </div>

    </div>
  );
}