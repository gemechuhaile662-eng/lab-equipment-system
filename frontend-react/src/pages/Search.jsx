import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Search() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/api/items')
      .then(res => {
        setItems(res.data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.response?.data?.error || 'Failed to fetch items. Check backend.');
        setLoading(false);
      });
  }, []);

  const safe = (val) => (val ? String(val).toLowerCase() : '');

  const filtered = items.filter(item => {
    const query = safe(search).trim();
    const matchesSearch = !query ||
      safe(item.name).includes(query) ||
      safe(item.category).includes(query) ||
      safe(item.qr_code).includes(query) ||
      safe(item.asset_tag).includes(query);

    const matchesType = filterType === 'all' || item.item_type === filterType;

    return matchesSearch && matchesType;
  });

  return (
    <div>
      <h2 style={{ marginTop: 0, marginBottom: '20px', color: '#0f172a' }}>Search Inventory</h2>

      <div style={{ position: 'relative', marginBottom: '15px' }}>
        <span style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', fontSize: '18px', color: '#94a3b8' }}>🔍</span>
        <input
          type="text"
          placeholder="Search by name, category, QR code..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: '100%', padding: '15px 15px 15px 45px', fontSize: '16px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }}
        />
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <FilterTab label="All Items" active={filterType === 'all'} onClick={() => setFilterType('all')} />
        <FilterTab label="📦 Equipment" active={filterType === 'equipment'} onClick={() => setFilterType('equipment')} />
        <FilterTab label="🔧 Components" active={filterType === 'component'} onClick={() => setFilterType('component')} />
      </div>

      {error && <div style={{ color: '#b91c1c', backgroundColor: '#fee2e2', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>{error}</div>}

      {loading ? <p>Loading items...</p> : (
        <div style={{ display: 'grid', gap: '10px' }}>
          {filtered.length === 0 && !error && <p>No items found matching "{search}".</p>}

          {filtered.map(item => (
            <div
              key={`${item.item_type}-${item.id}`}
              onClick={() => navigate(`/dashboard/item/${item.item_type}/${item.id}`)}
              style={{
                padding: '15px 20px', backgroundColor: '#ffffff', borderRadius: '10px',
                border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', cursor: 'pointer', transition: 'border 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#2563eb'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#e2e8f0'}
            >
              <div>
                <div style={{ fontWeight: 'bold', color: '#0f172a', fontSize: '15px' }}>
                  {item.name || 'Unnamed Item'}
                </div>
                <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>
                  {item.category || 'No category'} {item.asset_tag && `· ${item.asset_tag}`} {item.qr_code && `· ${item.qr_code}`}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                {item.item_type === 'component' && (
                  <span style={{ fontSize: '13px', color: '#15803d', fontWeight: 'bold' }}>
                    Qty: {item.quantity}
                  </span>
                )}
                <span style={{
                  padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold',
                  backgroundColor: item.item_type === 'equipment' ? '#dbeafe' : '#dcfce7',
                  color: item.item_type === 'equipment' ? '#1e40af' : '#15803d'
                }}>
                  {item.item_type.toUpperCase()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterTab({ label, active, onClick }) {
  return (
    <button onClick={onClick} style={{ padding: '8px 16px', borderRadius: '20px', border: active ? '1px solid #2563eb' : '1px solid #cbd5e1', backgroundColor: active ? '#2563eb' : '#ffffff', color: active ? '#ffffff' : '#0f172a', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
      {label}
    </button>
  );
}