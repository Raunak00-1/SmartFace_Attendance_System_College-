import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import {
  ScanFace, Users, LayoutDashboard, Camera,
  LogOut, ChevronDown, ShieldCheck, User,
  FileText, Menu, X, CalendarCheck
} from 'lucide-react';

// Context
import { AuthProvider, useAuth } from './context/AuthContext';

// Route Guards
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import Unauthorized from './pages/Unauthorized';
import Dashboard from './pages/Dashboard';
import LiveAttendance from './pages/LiveAttendance';
import AttendanceManagement from './pages/AttendanceManagement';
import AttendanceReports from './pages/AttendanceReports';
import StudentList from './pages/students/StudentList';
import AddStudent from './pages/students/AddStudent';
import EditStudent from './pages/students/EditStudent';
import StudentDetail from './pages/students/StudentDetail';

import './index.css';
import ThreeTechBackground from './components/ThreeTechBackground';

// ─── Mobile-aware Sidebar ────────────────────────────────────────────────────
function Sidebar({ mobileOpen, onClose }) {
  const { user, isAdmin, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const location = useLocation();
  const userMenuRef = useRef(null);

  // Close user menu when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    onClose?.();
  }, [location.pathname]); // eslint-disable-line

  const handleLogout = () => {
    setShowUserMenu(false);
    logout();
  };

  const navLinkClass = ({ isActive }) =>
    `nav-item ${isActive ? 'nav-item--active' : ''}`;

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? 'sidebar--mobile-open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="brand-icon">
            <ScanFace size={22} />
          </div>
          <div className="brand-text">
            <span className="brand-title">C.S.J.M Smart </span>
            <span className="brand-sub">Face Attendance System </span>
          </div>
          {/* Mobile close button */}
          <button
            className="sidebar-mobile-close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation label */}
        <div className="sidebar-section-label">Navigation</div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/attendance" className={navLinkClass}>
            <Camera size={17} />
            <span>Live Attendance</span>
          </NavLink>

          <NavLink to="/attendance/manage" className={navLinkClass}>
            <CalendarCheck size={17} />
            <span>Attendance Mgmt</span>
          </NavLink>

          <NavLink to="/reports" className={navLinkClass}>
            <FileText size={17} />
            <span>Reports</span>
          </NavLink>

          {/* Admin-only */}
          {isAdmin && (
            <>
              <div className="sidebar-section-label" style={{ marginTop: '0.5rem' }}>Admin</div>
              <NavLink to="/students" className={navLinkClass}>
                <Users size={17} />
                <span>Students</span>
              </NavLink>
            </>
          )}
        </nav>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Role badge */}
        <div className="sidebar-role-badge">
          {isAdmin ? (
            <span className="role-chip role-chip--admin">
              <ShieldCheck size={11} /> Administrator
            </span>
          ) : (
            <span className="role-chip role-chip--teacher">
              <User size={11} /> Teacher
            </span>
          )}
        </div>

        {/* User profile */}
        <div className="sidebar-user" ref={userMenuRef}>
          <button
            className="sidebar-user-btn"
            onClick={() => setShowUserMenu(v => !v)}
            aria-expanded={showUserMenu}
            aria-haspopup="true"
            id="sidebar-user-menu-btn"
          >
            <div className="sidebar-user-avatar" aria-hidden="true">
              {user?.name?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'User'}</span>
              <span className="sidebar-user-email">{user?.email || ''}</span>
            </div>
            <ChevronDown
              size={14}
              className={`sidebar-user-chevron ${showUserMenu ? 'sidebar-user-chevron--open' : ''}`}
            />
          </button>

          {showUserMenu && (
            <div className="sidebar-user-menu" role="menu">
              <div className="sidebar-user-menu-header">
                <span>{user?.name}</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{user?.role}</span>
              </div>
              <button
                className="sidebar-user-menu-item sidebar-user-menu-item--danger"
                onClick={handleLogout}
                id="sidebar-logout-btn"
                role="menuitem"
              >
                <LogOut size={14} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

// ─── Top Bar (mobile header) ─────────────────────────────────────────────────
function TopBar({ onMenuOpen }) {
  return (
    <header className="topbar">
      <button
        className="topbar-menu-btn"
        onClick={onMenuOpen}
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>
      <div className="topbar-brand">
        <div className="topbar-brand-icon">
          <ScanFace size={16} />
        </div>
        <span>SmartFace Attend</span>
      </div>
    </header>
  );
}

// ─── Authenticated App Shell ─────────────────────────────────────────────────
function AuthenticatedShell() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="app-body">
        <TopBar onMenuOpen={() => setMobileOpen(true)} />

        <main className="app-main" id="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/attendance" element={<LiveAttendance />} />
            <Route path="/attendance/manage" element={<AttendanceManagement />} />
            <Route path="/reports" element={<AttendanceReports />} />

            {/* Admin-only routes */}
            <Route path="/students" element={<AdminRoute><StudentList /></AdminRoute>} />
            <Route path="/students/add" element={<AdminRoute><AddStudent /></AdminRoute>} />
            <Route path="/students/:id/edit" element={<AdminRoute><EditStudent /></AdminRoute>} />
            <Route path="/students/:id" element={<AdminRoute><StudentDetail /></AdminRoute>} />

            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <footer className="footer">
          <span>SmartFace Attend</span>
          <span className="footer-dot">·</span>
          <span>AI-Powered College Attendance System</span>
          <span className="footer-dot">·</span>
          <span>© {new Date().getFullYear()}</span>
        </footer>
      </div>
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────
function AppRoutes() {
  const { isAuthenticated } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AuthenticatedShell />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThreeTechBackground />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
