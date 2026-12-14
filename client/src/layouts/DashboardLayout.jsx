import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, WalletCards, CircleAlert, Users, FileChartColumn, Settings, LogOut, Menu, X, Bell, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const links = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/contributions', label: 'Contributions', icon: WalletCards },
  { to: '/fines', label: 'Fine Management', icon: CircleAlert },
  { to: '/members', label: 'Team Members', icon: Users },
  { to: '/reports', label: 'Reports', icon: FileChartColumn }
];

export default function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate('/login'); };

  return (
    <div className="app-shell">
      {open && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">N</div>
          <div><strong>Noborsho</strong><span>Financial Desk</span></div>
          <button className="icon-button sidebar-close" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        <nav className="nav-list">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
              <Icon size={19} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><Settings size={19} /><span>Settings</span></NavLink>
          <button className="nav-item logout" onClick={handleLogout}><LogOut size={19} /><span>Log out</span></button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setOpen(true)}><Menu size={22} /></button>
          <div className="topbar-search"><span>Monday, 15 December</span></div>
          <div className="topbar-actions">
            <button className="icon-button notification"><Bell size={19} /><i /></button>
            <div className="avatar">{user?.name?.slice(0, 1) || 'A'}</div>
            <div className="profile-copy"><strong>{user?.name || 'Administrator'}</strong><span>{user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Administrator'}</span></div>
            <ChevronDown size={16} />
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}
