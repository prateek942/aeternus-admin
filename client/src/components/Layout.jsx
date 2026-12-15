// Shared app shell with sidebar navigation, top bar, and footer
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import Icon from './Icons.jsx';
import { clearAuth, getUser } from '../auth.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/performance', label: 'Performance', icon: 'performance' },
  { to: '/plants', label: 'Solar Plant List', icon: 'plants' },
  { to: '/energy', label: 'Energy Consumption', icon: 'energy' },
  { to: '/assets', label: 'Asset Management', icon: 'assets' },
  { to: '/sites', label: 'Sites & Projects', icon: 'sites' },
  { to: '/users', label: 'Users & Roles', icon: 'users' },
  { to: '/reports', label: 'Reports', icon: 'reports' },
  { to: '/alerts', label: 'Alerts & Notifications', icon: 'alerts' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
  { to: '/support', label: 'Support & Help', icon: 'support' },
];

export default function Layout() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const user = getUser();
  const initials = (user?.name || 'User')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  function handleLogout() {
    clearAuth();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen flex bg-white text-slate-900">
      <aside className="w-60 shrink-0 border-r border-slate-200 bg-slate-50/60 px-3 py-5">
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon name={item.icon} className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-slate-200 px-8 flex items-center justify-between bg-white">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
            <Icon name="energy" className="w-5 h-5" />
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              aria-label="Notifications"
              className="text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <Icon name="bell" className="w-5 h-5" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Account menu"
                className="relative w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center justify-center cursor-pointer"
              >
                {initials}
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-md py-2 z-40">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {user?.name || 'User'}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{user?.email || ''}</p>
                    <p className="text-xs font-medium text-indigo-600 capitalize mt-0.5">
                      {user?.role || 'viewer'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-8 py-7 bg-white">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-500">
          © 2026 Aeternus Admin. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
