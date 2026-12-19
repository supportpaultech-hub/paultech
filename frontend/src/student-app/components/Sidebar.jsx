import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  HelpCircle,
  FileSpreadsheet,
  LogOut,
  X,
  Sun,
  Moon,
  GraduationCap
} from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { exportToExcel } from '../utils/exportToExcel';

export default function Sidebar({ user, onLogout, isOpen, onClose, darkMode, onToggleDarkMode }) {
  const location = useLocation();
  const [pendingAppsCount, setPendingAppsCount] = useState(0);

  const isActive = (path) => location.pathname === path;
  const isDashboardActive =
    isActive('/student/dashboard') || isActive('/student') || isActive('/student/');

  useEffect(() => {
    const fetchPending = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/jobs/applications?type=Internship`);
        const pending = (res.data || []).filter((a) => {
          const isPending = !a.status || a.status === 'Pending' || a.status === 'Pending Review';
          const isIntern =
            a.applicationType === 'Internship' ||
            (!a.applicationType &&
              ((a.jobTitle || '').toLowerCase().includes('intern') ||
                (a.experience || '').toLowerCase().includes('student') ||
                (a.experience || '').toLowerCase().includes('college')));
          return isPending && isIntern;
        }).length;
        setPendingAppsCount(pending);
      } catch (e) {
        // Non-blocking badge fetch
      }
    };
    fetchPending();
  }, [location.pathname]);

  const handleExportAll = async () => {
    try {
      const [studentsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/students`, {
          headers: { Authorization: `Bearer ${user.token}` }
        })
      ]);

      const studentCols = [
        { label: 'Name', key: 'name' },
        { label: 'Email', key: 'email' },
        { label: 'Phone', key: 'phone' },
        { label: 'Domain', key: 'domain' },
        { label: 'Joining Date', key: 'joining_date' },
        { label: 'Duration (Months)', key: 'duration' },
        { label: 'Status', key: 'status' }
      ];

      exportToExcel(studentsRes.data, studentCols, 'Students_Record');
    } catch (err) {
      alert('Error exporting data');
    }
  };

  const navLinkStyle = (active) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.65rem',
    padding: '0.58rem 0.75rem',
    borderRadius: '8px',
    background: active ? 'rgba(20, 184, 166, 0.14)' : 'transparent',
    border: active ? '1px solid rgba(217, 119, 6, 0.45)' : '1px solid transparent',
    color: active ? '#ffffff' : '#cbd5e1',
    fontWeight: active ? 600 : 500,
    fontSize: '0.84rem',
    textDecoration: 'none',
    transition: 'all 0.18s ease'
  });

  const sectionLabelStyle = {
    fontSize: '0.65rem',
    fontWeight: 700,
    letterSpacing: '0.09em',
    textTransform: 'uppercase',
    color: 'rgba(148, 163, 184, 0.7)',
    padding: '0.2rem 0.75rem 0.35rem'
  };

  const isStudentAdmin = user.role === 'STUDENT_ADMIN';

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <button
        type="button"
        className="sidebar-close-btn"
        onClick={onClose}
        title="Close navigation menu"
      >
        <X size={16} />
      </button>

      {/* Compact Brand Header matching Executive Control Desk */}
      <div
        className="sidebar-header"
        style={{
          marginBottom: '1rem',
          paddingBottom: '0.9rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: '#ffffff',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <img
              src="/logo.png"
              alt="PaulTech"
              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '0.88rem',
                fontWeight: 700,
                color: '#f8fafc',
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              PaulTech Desk
            </div>
            <div
              style={{
                fontSize: '0.64rem',
                fontWeight: 600,
                letterSpacing: '0.08em',
                color: '#94a3b8',
                textTransform: 'uppercase',
                marginTop: '2px'
              }}
            >
              INTERNSHIP ERP
            </div>
          </div>
        </div>
      </div>

      {/* Grouped Navigation Sections */}
      <nav
        className="sidebar-nav"
        style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
      >
        <div>
          <div style={sectionLabelStyle}>Overview</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <Link to="/student/dashboard" onClick={onClose} style={navLinkStyle(isDashboardActive)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <LayoutDashboard
                  size={17}
                  style={{ color: isDashboardActive ? '#f59e0b' : '#94a3b8' }}
                />
                <span>Dashboard</span>
              </div>
            </Link>
          </div>
        </div>

        <div>
          <div style={sectionLabelStyle}>Internship Operations</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <Link
              to="/student/applications"
              onClick={onClose}
              style={navLinkStyle(isActive('/student/applications'))}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <GraduationCap
                  size={17}
                  style={{ color: isActive('/student/applications') ? '#f59e0b' : '#94a3b8' }}
                />
                <span>Applications</span>
              </div>
              {pendingAppsCount > 0 && (
                <span
                  style={{
                    background: '#ea580c',
                    color: '#ffffff',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '0.1rem 0.45rem',
                    borderRadius: '9999px',
                    minWidth: '20px',
                    textAlign: 'center'
                  }}
                >
                  {pendingAppsCount}
                </span>
              )}
            </Link>

            <Link
              to="/student/students"
              onClick={onClose}
              style={navLinkStyle(isActive('/student/students'))}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <Users
                  size={17}
                  style={{ color: isActive('/student/students') ? '#f59e0b' : '#94a3b8' }}
                />
                <span>Students Directory</span>
              </div>
            </Link>

            <Link
              to="/student/enquiries"
              onClick={onClose}
              style={navLinkStyle(isActive('/student/enquiries'))}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <HelpCircle
                  size={17}
                  style={{ color: isActive('/student/enquiries') ? '#f59e0b' : '#94a3b8' }}
                />
                <span>Enquiries</span>
              </div>
            </Link>
          </div>
        </div>

        <div>
          <div style={sectionLabelStyle}>Reports &amp; Tools</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <button
              type="button"
              onClick={() => {
                handleExportAll();
                onClose();
              }}
              style={{
                ...navLinkStyle(false),
                width: '100%',
                cursor: 'pointer',
                textAlign: 'left',
                color: '#34d399'
              }}
              title="Export student records to Excel"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <FileSpreadsheet size={17} style={{ color: '#34d399' }} />
                <span>Export Excel</span>
              </div>
            </button>
          </div>
        </div>
      </nav>

      {/* Bottom Account + Sign Out Block */}
      <div
        className="sidebar-footer"
        style={{
          marginTop: 'auto',
          paddingTop: '0.85rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            padding: '0.45rem 0.5rem',
            borderRadius: '8px',
            background: 'rgba(255, 255, 255, 0.04)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#0f766e',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {isStudentAdmin ? 'DP' : 'DV'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#f8fafc',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {isStudentAdmin ? 'Mrs. Daljeet Paul' : 'Developer'}
              </div>
              <div style={{ fontSize: '0.67rem', color: '#94a3b8' }}>
                {isStudentAdmin ? 'hr@gmail.com' : 'developer@gmail.com'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#e2e8f0',
              borderRadius: '6px',
              width: '28px',
              height: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            {darkMode ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>

        <button
          type="button"
          onClick={onLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            width: '100%',
            padding: '0.55rem 0.75rem',
            borderRadius: '8px',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            color: '#f87171',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'background 0.18s ease'
          }}
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
