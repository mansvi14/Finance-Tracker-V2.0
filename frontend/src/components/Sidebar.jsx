import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  FileText,
  Package,
  FileSpreadsheet,
  Receipt,
  LogOut,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { logoutUser } from '../utils/auth';
import './Sidebar.css';

export default function Sidebar() {
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Upload PO', path: '/upload', icon: Upload },
    { name: 'Purchase Orders', path: '/purchase-orders', icon: Package },
    { name: 'Delivery Notes', path: '/delivery-notes', icon: FileText },
    { name: 'E-Way Bills', path: '/eway-bills', icon: FileSpreadsheet },
    { name: 'Invoices', path: '/invoices', icon: Receipt },
  ];

  const isActive = (path) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      {/* Toggle Button */}
      <button
        className="sidebar-toggle"
        onClick={() => setIsCollapsed(!isCollapsed)}
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {isCollapsed ? (
          <ChevronRight className="w-5 h-5" />
        ) : (
          <ChevronLeft className="w-5 h-5" />
        )}
      </button>

      {/* Logo/Branding */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-icon">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          {!isCollapsed && (
            <div>
              <h1 className="logo-title">Finance Tracker</h1>
              <p className="logo-subtitle">
                PO to DN Automation
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${active ? 'active' : ''}`}
              title={isCollapsed ? item.name : ''}
            >
              <Icon className="w-5 h-5" />
              {!isCollapsed && <span className="nav-label">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Theme Toggle & Logout */}
      <div className="sidebar-footer">
        <div className="theme-toggle-container">
          <ThemeToggle />
        </div>
        <button
          className="logout-btn"
          onClick={logoutUser}
          title={isCollapsed ? 'Logout' : ''}
        >
          <LogOut className="w-5 h-5" />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}
