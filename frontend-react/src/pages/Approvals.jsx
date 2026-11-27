import React, { useEffect, useState } from 'react';
import api from '../api';


export default function Approvals() {
    const user = JSON.parse(sessionStorage.getItem('user'));
  const navigate = useNavigate();

  if (!user || user.role !== 'Admin') {
    return (
      <div style={{ textAlign: 'center', padding: '50px', color: '#b91c1c' }}>
        <h2>Access Denied</h2>
        <p>Only the Lab Administrator has permission to view this page.</p>
      </div>
    );
  }
  const [data, setData] = useState({ borrows: [], compRequests: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/approvals');
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load approvals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const approveBorrow = async (id) => {
    if (!window.confirm('Approve this borrow request?')) return;
    try {
      await api.put(`/api/approvals/borrow/${id}`);
      loadData();
    } catch (err) {
      alert('❌ Failed to approve: ' + (err.response?.data?.error || err.message));
    }
  };

  const approveComp = async (id) => {
    if (!window.confirm('Approve this component request?')) return;
    try {
      await api.put(`/api/approvals/component/${id}`);
      loadData();
    } catch (err) {
      alert('❌ Failed to approve: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) return <p>Loading pending requests...</p>;

  return (
    <div>
      {error && <div style={{ padding: '15px', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '8px', marginBottom: '20px' }}>{error}</div>}

      <div style={{ display: 'grid', gap: '30px' }}>
        
        {/* 1. USER BORROW REQUESTS */}
        <div>
          <h3 style={{ borderBottom: '2px solid #e2e8f0', paddingBottom: '10px' }}>👤 User Borrow Requests</h3>
          <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
            {!data.borrows || data.borrows.length === 0 ? <p style={{ color: '#64748b' }}>No pending borrow requests.</p> : null}
            
            {data.borrows?.map(b => (
              <div key={b.borrow_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '15px 0', borderBottom: '1px solid #f1f5f9', alignItems: 'center' }}>
                <div>
                  <strong>{b.Equipment ? b.Equipment.equip_name : (b.Component ? b.Component.comp_name : 'Unknown Item')}</strong> 
                  <span style={{ color: '#64748b', marginLeft: '10px' }}>(Qty: {b.quantity})</span>
                  <div style={{ fontSize: '13px', color: '#2563eb', marginTop: '4px' }}>
                    Requested by: {b.Borrower?.full_name || 'Unknown User'}
                  </div>
                </div>
                <button onClick={() => approveBorrow(b.borrow_id)} style={{ padding: '8px 16px', backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Approve
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* 2. TECHNICIAN COMPONENT REQUESTS */}
        <div>
          <h3 style={{ borderBottom: '2px solid #e2e8f0', paddingBottom: '10px' }}>🔧 Technician Part Requests</h3>
          <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
            {!data.compRequests || data.compRequests.length === 0 ? <p style={{ color: '#64748b' }}>No pending component requests.</p> : null}
            
            {data.compRequests?.map(r => (
              <div key={r.request_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '15px 0', borderBottom: '1px solid #f1f5f9', alignItems: 'center' }}>
                <div>
                  <strong>{r.Component?.comp_name || 'Unknown Component'}</strong> (Qty: {r.quantity})
                  <div style={{ fontSize: '13px', color: '#2563eb', marginTop: '4px' }}>
                    By: {r.Technician?.full_name || 'Unknown'} | Reason: {r.reason}
                  </div>
                </div>
                <button onClick={() => approveComp(r.request_id)} style={{ padding: '8px 16px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Approve
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}