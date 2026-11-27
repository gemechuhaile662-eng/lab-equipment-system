import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', perm: 'dashboard:view' },
  { to: '/equipment', label: 'Equipment', perm: 'equipment:view' },
  { to: '/components', label: 'Components', perm: 'components:view' },
  { to: '/scan', label: 'Scan QR', perm: null },
  { to: '/ai-scan', label: 'AI Image Scanner', perm: null },
  { to: '/laboratories', label: 'Laboratories', perm: 'labs:view' },
  { to: '/stock', label: 'Stock', perm: 'stock:view' },
  { to: '/borrowing', label: 'Borrowing', perm: 'borrowing:view' },
  { to: '/maintenance', label: 'Maintenance', perm: 'maintenance:view' },
  { to: '/suppliers', label: 'Suppliers', perm: 'suppliers:view' },
  { to: '/reports', label: 'Reports', perm: 'reports:view' },
  { to: '/settings', label: 'Settings', perm: 'settings:manage' },
  { to: '/users', label: 'Users', perm: 'users:view' },
  { to: '/activity', label: 'Activity Logs', perm: 'activity:view' },
];

export default function Sidebar() {
  const { can, user, logout } = useAuth();
  const nav = useNavigate();

  const visibleNav = NAV.filter((item) => !item.perm || user?.role === 'Admin' || can(item.perm));

  return (
    <aside className="hidden md:flex flex-col w-60 border-r border-ink/10 bg-surface shrink-0">
      <div className="px-5 py-5 border-b border-ink/10">
        <div className="text-lg font-bold text-primary">LabInventory</div>
        <div className="text-xs text-ink/60 mt-1 capitalize">{user?.role}</div>
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {visibleNav.map((i) => (
          <NavLink
            key={i.to}
            to={i.to}
            className={({ isActive }) =>
              'block rounded-lg px-3 py-2 text-sm font-medium transition-all ' +
              (isActive ? 'bg-primary text-surface shadow-sm' : 'text-ink hover:bg-primary/5 hover:text-primary')
            }
          >
            {i.label}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-ink/10 space-y-2">
        <div className="text-xs text-ink/60 truncate">{user?.email}</div>
        <button
          className="btn-ghost w-full"
          onClick={() => {
            logout();
            nav('/', { replace: true });
          }}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
