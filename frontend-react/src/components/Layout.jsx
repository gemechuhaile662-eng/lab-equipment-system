import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import api from '../api';

export default function Layout() {
  const [user, setUser] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = JSON.parse(sessionStorage.getItem('user'));
    if (!storedUser) {
      navigate('/');
      return;
    }
    setUser(storedUser);
  }, [navigate]);

  // Notification Polling for Admin
  useEffect(() => {
    if (user && user.role === 'Admin') {
      const fetchCount = async () => {
        try {
          const res = await api.get('/api/approvals/count');
          setPendingCount(res.data.total);
        } catch (err) { console.error(err); }
      };
      fetchCount();
      const interval = setInterval(fetchCount, 10000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    sessionStorage.clear();
    navigate('/');
  };

  if (!user) return null;

  const isAdmin = user.role === 'Admin';
  const isStorekeeper = user.role === 'Storekeeper';
  const isTechnician = user.role === 'Technician';

  const canManageStock = isAdmin || isStorekeeper;
  const canRequestParts = isTechnician || isAdmin;
  const canViewReports = isAdmin || isStorekeeper;

  const linkStyle = ({ isActive }) => ({
    display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 15px',
    borderRadius: '8px', textDecoration: 'none', marginBottom: '2px',
    backgroundColor: isActive ? '#2563eb' : 'transparent',
    color: isActive ? '#ffffff' : '#94a3b8',
    fontWeight: isActive ? '600' : '500',
    fontSize: '14px',
    transition: 'all 0.2s'
  });

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f1f5f9' }}>

      {/* SIDEBAR */}
      <aside style={{ width: '260px', backgroundColor: '#0f172a', display: 'flex', flexDirection: 'column', position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 100 }}>

        <div style={{ padding: '24px 20px', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid #1e293b' }}>
          <span style={{ fontSize: '24px' }}>⚡</span> JU-IIC Lab
        </div>

        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '20px 12px', overflowY: 'auto' }}>
          <div style={{ margin: '0 15px 8px', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>MAIN</div>
          <NavLink to="/dashboard" end style={linkStyle}><span>📊</span> Dashboard</NavLink>
          <NavLink to="/dashboard/overview" style={linkStyle}><span>📦</span> All Items</NavLink>

          <div style={{ margin: '20px 15px 8px', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>ACTIONS</div>
          <NavLink to="/dashboard/qr" style={linkStyle}><span>🔳</span> Scan QR</NavLink>
          <NavLink to="/dashboard/search" style={linkStyle}><span>🔍</span> Search Items</NavLink>
          <NavLink to="/dashboard/equipment" style={linkStyle}><span>⚙️</span> Equipment</NavLink>
          <NavLink to="/dashboard/borrowings" style={linkStyle}><span>📦</span> {canManageStock ? 'Borrowing History' : 'My Borrowings'}</NavLink>

          {canManageStock && (
            <>
              <div style={{ margin: '20px 15px 8px', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>STORE MANAGEMENT</div>
              {isStorekeeper && <NavLink to="/dashboard/register-item" style={linkStyle}><span>➕</span> Register Item</NavLink>}
              <NavLink to="/dashboard/stock" style={linkStyle}><span>📊</span> Stock Management</NavLink>
              <NavLink to="/dashboard/requests" style={linkStyle}><span>📋</span> Component Requests</NavLink>
            </>
          )}

          {isAdmin && (
            <NavLink to="/dashboard/approvals" style={linkStyle}>
              <span>✅</span> Approvals
              {pendingCount > 0 && (
                <span style={{ marginLeft: 'auto', backgroundColor: '#ef4444', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>
                  {pendingCount}
                </span>
              )}
            </NavLink>
          )}

          {canRequestParts && (
            <>
              <div style={{ margin: '20px 15px 8px', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>MAINTENANCE</div>
              <NavLink to="/dashboard/requests" style={linkStyle}><span>🔧</span> Request Components</NavLink>
            </>
          )}

          {canViewReports && (
            <>
              <div style={{ margin: '20px 15px 8px', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>REPORTS</div>
              <NavLink to="/dashboard/reports" style={linkStyle}><span>📈</span> Reports & Export</NavLink>
            </>
          )}

          {isAdmin && (
            <>
              <div style={{ margin: '20px 15px 8px', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>ADMIN PANEL</div>
              <NavLink to="/dashboard/admin" style={linkStyle}><span>👑</span> User Management</NavLink>
              <NavLink to="/dashboard/settings" style={linkStyle}><span>⚙️</span> System Settings</NavLink>
            </>
          )}
        </nav>

        <div style={{ padding: '20px', borderTop: '1px solid #1e293b', display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#0f172a' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#2563eb', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#fff', fontWeight: 'bold' }}>
            {user.full_name ? user.full_name.charAt(0).toUpperCase() : '?'}
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontSize: '14px', fontWeight: '600', color: '#ffffff', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.full_name}</div>
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>{user.role}</div>
          </div>
          <button onClick={handleLogout} title="Logout" style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '18px', padding: 0 }}>🚪</button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main style={{ flex: 1, marginLeft: '260px', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <header style={{ backgroundColor: '#ffffff', padding: '20px 40px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 50 }}>
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#0f172a' }}>Dashboard</h1>
          <div style={{ fontSize: '14px', fontWeight: '600', color: '#2563eb' }}>{user.full_name}</div>
        </header>

        <div style={{ padding: '40px', flex: 1 }}>
          <Outlet context={{ user }} />
        </div>
      </main>
    </div>
  );
}
