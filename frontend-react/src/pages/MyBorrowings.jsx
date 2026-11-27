import React, { useEffect, useState } from 'react';
import api from '../api';

export default function MyBorrowings() {
  const [user, setUser] = useState(null);
  const [borrowings, setBorrowings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const storedUser = JSON.parse(sessionStorage.getItem('user'));
    setUser(storedUser);
    try {
      const endpoint = (storedUser.role === 'Admin' || storedUser.role === 'Storekeeper') ? '/api/borrowings/all' : '/api/borrowings/my';
      const res = await api.get(endpoint);
      setBorrowings(res.data);
    } catch (err) { console.error(err); } 
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  const handleReturn = async (id) => {
    if (!window.confirm('Mark as returned?')) return;
    try { await api.post(`/api/borrowings/${id}/return`); loadData(); } 
    catch (err) { alert('Failed to return'); }
  };

  if (loading || !user) return <p>Loading...</p>;
  const isManager = user.role === 'Admin' || user.role === 'Storekeeper';

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>{isManager ? 'Lab Borrowing History' : 'My Borrowings'}</h2>
      <div style={{ display: 'grid', gap: '15px' }}>
        {borrowings.length === 0 ? <p style={{ color: '#64748b' }}>No active borrowings found.</p> : null}
        {borrowings.map(b => {
          const itemName = b.Equipment ? b.Equipment.equip_name : (b.Component ? b.Component.comp_name : 'Unknown');
          return (
            <div key={b.borrow_id} style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: '0 0 5px 0', color: '#0f172a' }}>{itemName}</h3>
                <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Type: {b.Equipment ? 'Equipment' : 'Component'} | Qty: {b.quantity}</p>
                {isManager && <p style={{ margin: '5px 0 0 0', fontSize: '13px', color: '#2563eb', fontWeight: 'bold' }}>Borrower: {b.Borrower?.full_name}</p>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ padding: '4px 10px', backgroundColor: b.status === 'pending' ? '#fef3c7' : '#dbeafe', color: b.status === 'pending' ? '#b45309' : '#1e40af', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold' }}>
                  {b.status.toUpperCase()}
                </span>
                {b.status === 'borrowed' && (
                  <button onClick={() => handleReturn(b.borrow_id)} style={{ display: 'block', marginTop: '10px', padding: '8px 16px', backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                    Mark as Returned
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}