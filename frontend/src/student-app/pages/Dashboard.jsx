import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Users,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Calendar,
  ArrowRight,
  UserPlus,
  X
} from 'lucide-react';
import { API_BASE_URL } from '../config';

const PRESET_DOMAINS = [
  'MERN Stack',
  'Full Stack using Python',
  'Full Stack using PHP',
  'Frontend Web Development',
  'Data Analytics',
  'Data Science',
  'AI/ML',
  'Human Resources (HR)',
  'Marketing',
  'Digital Marketing',
  'Finance'
];

const formatShortDate = (dateObj) =>
  dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

const formatHeaderDateTime = (dateObj) => {
  const datePart = dateObj.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const timePart = dateObj.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  return `${datePart} · ${timePart} IST`;
};

const toDateKey = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function Dashboard({ user }) {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [applications, setApplications] = useState([]);
  const [activeTab, setActiveTab] = useState('interns');
  const [selectedDomainModal, setSelectedDomainModal] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentRes, enquiryRes, appsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/students`, {
            headers: { Authorization: `Bearer ${user.token}` }
          }),
          axios.get(`${API_BASE_URL}/api/enquiries`, {
            headers: { Authorization: `Bearer ${user.token}` }
          }),
          axios.get(`${API_BASE_URL}/api/jobs/applications?type=Internship`)
        ]);
        setStudents(studentRes.data || []);
        setEnquiries(enquiryRes.data || []);
        setApplications(
          (appsRes.data || []).filter((a) => {
            if (a.applicationType) return a.applicationType === 'Internship';
            const titleLower = (a.jobTitle || '').toLowerCase();
            return titleLower.includes('intern');
          })
        );
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [user.token]);

  const stats = useMemo(() => {
    const totalStudents = students.length;
    const activeStudents = students.filter((s) => (s.status || 'Active') === 'Active').length;
    const completedStudents = Math.max(0, totalStudents - activeStudents);
    const onlineStudents = students.filter((s) => s.mode === 'Online').length;
    const offlineStudents = Math.max(0, totalStudents - onlineStudents);
    const activeRate = totalStudents > 0 ? Math.round((activeStudents / totalStudents) * 100) : 0;

    const pendingApps = applications.filter(
      (a) => !a.status || a.status === 'Pending' || a.status === 'Pending Review'
    ).length;
    const acceptedApps = applications.filter((a) => a.status === 'Accepted').length;
    const rejectedApps = applications.filter((a) => a.status === 'Rejected').length;

    const totalEnquiries = enquiries.length;
    const convertedEnquiries = enquiries.filter((e) => e.status === 'Converted').length;
    const openEnquiries = enquiries.filter(
      (e) => !e.status || e.status === 'New' || e.status === 'Pending' || e.status === 'Follow-up'
    ).length;
    const conversionRate =
      totalEnquiries > 0 ? Math.round((convertedEnquiries / totalEnquiries) * 100) : 0;

    return {
      totalStudents,
      activeStudents,
      completedStudents,
      onlineStudents,
      offlineStudents,
      activeRate,
      pendingApps,
      acceptedApps,
      rejectedApps,
      totalApps: applications.length,
      totalEnquiries,
      convertedEnquiries,
      openEnquiries,
      conversionRate
    };
  }, [students, enquiries, applications]);

  // 14-day trend dataset computed from real MongoDB dates
  const { trendData, todayEnrolled, peakActivity } = useMemo(() => {
    const days = [];
    const enrolledMap = {};
    const appsMap = {};
    const enquiriesMap = {};

    students.forEach((s) => {
      const key = toDateKey(s.createdAt || s.joining_date);
      if (key) enrolledMap[key] = (enrolledMap[key] || 0) + 1;
    });

    applications.forEach((a) => {
      const key = toDateKey(a.appliedAt || a.createdAt);
      if (key) appsMap[key] = (appsMap[key] || 0) + 1;
    });

    enquiries.forEach((e) => {
      const key = toDateKey(e.enquiry_date || e.createdAt);
      if (key) enquiriesMap[key] = (enquiriesMap[key] || 0) + 1;
    });

    const today = new Date();
    let peak = 0;

    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = toDateKey(d);
      const enrolled = enrolledMap[key] || 0;
      const newApps = appsMap[key] || 0;
      const enq = enquiriesMap[key] || 0;
      peak = Math.max(peak, enrolled, newApps, enq);
      days.push({
        label: formatShortDate(d),
        enrolled,
        applications: newApps,
        enquiries: enq
      });
    }

    const todayKey = toDateKey(today);
    const todayVal = (enrolledMap[todayKey] || 0) + (appsMap[todayKey] || 0);

    return { trendData: days, todayEnrolled: todayVal, peakActivity: peak };
  }, [students, applications, enquiries]);

  // Donut breakdown data
  const breakdown = useMemo(() => {
    const rows = [
      { name: 'Active Interns', value: stats.activeStudents, color: '#f97316' },
      { name: 'Pending Applications', value: stats.pendingApps, color: '#f59e0b' },
      { name: 'Completed / Past', value: stats.completedStudents, color: '#10b981' }
    ];
    const total = rows.reduce((sum, r) => sum + r.value, 0);
    const chartData =
      total > 0 ? rows : [{ name: 'No Records', value: 1, color: '#e2e8f0' }];
    return { rows, total, chartData };
  }, [stats]);

  // Domain distribution
  const domainData = useMemo(() => {
    const counts = {};
    PRESET_DOMAINS.forEach((d) => {
      counts[d] = 0;
    });

    const sourceData = activeTab === 'interns' ? students : enquiries;
    sourceData.forEach((item) => {
      if (item.domain) {
        counts[item.domain] = (counts[item.domain] || 0) + 1;
      }
    });

    return Object.keys(counts).map((domain) => ({
      name: domain,
      count: counts[domain] || 0
    }));
  }, [students, enquiries, activeTab]);

  const maxDomainCount = useMemo(() => {
    return Math.max(...domainData.map((d) => d.count), 1);
  }, [domainData]);

  const selectedDomainItems = useMemo(() => {
    if (!selectedDomainModal) return [];
    if (activeTab === 'interns') {
      return students.filter((s) => s.domain === selectedDomainModal);
    }
    return enquiries.filter((e) => e.domain === selectedDomainModal);
  }, [selectedDomainModal, activeTab, students, enquiries]);

  const isStudentAdmin = user.role === 'STUDENT_ADMIN';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Executive Control Bar */}
      <div
        className="page-header"
        style={{
          marginBottom: '0.15rem',
          paddingBottom: '0.85rem',
          borderBottom: '1px solid var(--border-color)'
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '1.35rem',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)'
            }}
          >
            {isStudentAdmin ? 'Internship Control Center' : 'Developer Control Center'}
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Signed in as {isStudentAdmin ? 'Mrs. Daljeet Paul' : 'Developer'} · Live student &amp; cohort overview
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.8rem',
              borderRadius: '8px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              fontSize: '0.76rem',
              fontWeight: 500,
              color: 'var(--text-secondary)'
            }}
          >
            <Calendar size={14} style={{ color: '#f97316' }} />
            <span>{formatHeaderDateTime(now)}</span>
          </div>

          <button
            type="button"
            onClick={() => navigate('/student/students')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.5rem 0.95rem',
              borderRadius: '8px',
              background: '#f97316',
              color: '#ffffff',
              border: 'none',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <UserPlus size={15} />
            <span>Manage Students</span>
          </button>
        </div>
      </div>

      {/* 4 Structured KPI Cards */}
      <div className="stats-grid-4" style={{ marginBottom: 0 }}>
        {/* 1. Total Interns */}
        <div
          className="stat-card-refined"
          onClick={() => navigate('/student/students')}
          style={{
            '--card-accent': '#f97316',
            cursor: 'pointer',
            padding: '1rem 1.15rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Total Interns
              </div>
              <div
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  lineHeight: 1.15,
                  marginTop: '0.45rem',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {stats.totalStudents}
              </div>
            </div>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                background: 'rgba(249, 115, 22, 0.1)',
                color: '#f97316',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Users size={18} />
            </div>
          </div>

          <div
            style={{
              marginTop: '0.9rem',
              paddingTop: '0.6rem',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.74rem',
              color: 'var(--text-secondary)'
            }}
          >
            <span>
              {stats.offlineStudents} offline · {stats.onlineStudents} online
            </span>
            <ArrowRight size={14} />
          </div>
        </div>

        {/* 2. Active Interns */}
        <div
          className="stat-card-refined"
          onClick={() => navigate('/student/students')}
          style={{
            '--card-accent': '#16a34a',
            cursor: 'pointer',
            padding: '1rem 1.15rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Active Interns
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '0.45rem',
                  marginTop: '0.45rem'
                }}
              >
                <span
                  style={{
                    fontSize: '1.85rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    lineHeight: 1.15,
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {stats.activeStudents}
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  {stats.completedStudents} Completed
                </span>
              </div>
            </div>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                background: 'rgba(22, 163, 74, 0.1)',
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <CheckCircle2 size={18} />
            </div>
          </div>

          <div
            style={{
              marginTop: '0.9rem',
              paddingTop: '0.6rem',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.74rem',
              color: 'var(--text-secondary)'
            }}
          >
            <span>{stats.activeRate}% active cohort</span>
            <ArrowRight size={14} />
          </div>
        </div>

        {/* 3. Applications Overview */}
        <div
          className="stat-card-refined"
          onClick={() => navigate('/student/applications')}
          style={{
            '--card-accent': '#d97706',
            cursor: 'pointer',
            padding: '1rem 1.15rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Applications Overview
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '0.45rem',
                  marginTop: '0.45rem'
                }}
              >
                <span
                  style={{
                    fontSize: '1.85rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    lineHeight: 1.15,
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {stats.pendingApps}
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  Pending
                </span>
              </div>
            </div>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                background: 'rgba(217, 119, 6, 0.1)',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ClipboardList size={18} />
            </div>
          </div>

          <div
            style={{
              marginTop: '0.9rem',
              paddingTop: '0.6rem',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.74rem',
              color: 'var(--text-secondary)'
            }}
          >
            <span>
              {stats.acceptedApps} approved · {stats.rejectedApps} rejected
            </span>
            <ArrowRight size={14} />
          </div>
        </div>

        {/* 4. Enquiries Overview */}
        <div
          className="stat-card-refined"
          onClick={() => navigate('/student/enquiries')}
          style={{
            '--card-accent': '#ea580c',
            cursor: 'pointer',
            padding: '1rem 1.15rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Enquiries Overview
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '0.45rem',
                  marginTop: '0.45rem'
                }}
              >
                <span
                  style={{
                    fontSize: '1.85rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    lineHeight: 1.15,
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {stats.totalEnquiries}
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  {stats.openEnquiries} Open
                </span>
              </div>
            </div>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                background: 'rgba(234, 88, 12, 0.1)',
                color: '#ea580c',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <HelpCircle size={18} />
            </div>
          </div>

          <div
            style={{
              marginTop: '0.9rem',
              paddingTop: '0.6rem',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.74rem',
              color: 'var(--text-secondary)'
            }}
          >
            <span>
              {stats.convertedEnquiries} converted · {stats.conversionRate}% rate
            </span>
            <ArrowRight size={14} />
          </div>
        </div>
      </div>

      {/* Analytics Row: 14-Day Trend AreaChart + Pipeline Donut */}
      <div className="dashboard-grid" style={{ alignItems: 'stretch' }}>
        {/* Left: Enrollment & Application Trends */}
        <div
          className="dashboard-card"
          style={{
            borderRadius: '12px',
            padding: '1.2rem 1.35rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '0.75rem',
              marginBottom: '0.85rem'
            }}
          >
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: '0.98rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)'
                }}
              >
                Enrollment &amp; Application Trends
              </h3>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                Enrolled interns, new applications &amp; enquiries per day (Last 14 Days)
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px',
                  background: 'rgba(249, 115, 22, 0.1)',
                  color: '#ea580c',
                  border: '1px solid rgba(249, 115, 22, 0.25)'
                }}
              >
                Today: {todayEnrolled} Activity
              </span>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px',
                  background: 'rgba(217, 119, 6, 0.12)',
                  color: '#b45309',
                  border: '1px solid rgba(217, 119, 6, 0.25)'
                }}
              >
                Peak: {peakActivity}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: '1rem',
              fontSize: '0.74rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              marginBottom: '0.45rem'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#f97316' }} />
              Enrolled Interns
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#334155' }} />
              New Applications
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#10b981' }} />
              Enquiries
            </span>
          </div>

          <div style={{ width: '100%', height: '235px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="enrolledFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  interval={1}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="enrolled"
                  name="Enrolled Interns"
                  stroke="#f97316"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#enrolledFill)"
                  dot={{ r: 3, fill: '#f97316', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="New Applications"
                  stroke="#334155"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="none"
                  dot={{ r: 2.5, fill: '#334155', strokeWidth: 0 }}
                />
                <Area
                  type="monotone"
                  dataKey="enquiries"
                  name="Enquiries"
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="2 3"
                  fill="none"
                  dot={{ r: 2.5, fill: '#10b981', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Internship Breakdown Donut */}
        <div
          className="dashboard-card"
          style={{
            borderRadius: '12px',
            padding: '1.2rem 1.35rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: '0.98rem',
                fontWeight: 700,
                color: 'var(--text-primary)'
              }}
            >
              Internship Breakdown
            </h3>
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              Active, pending &amp; completed pipeline
            </p>
          </div>

          <div style={{ position: 'relative', width: '100%', height: '185px', marginTop: '0.5rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdown.chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={breakdown.total > 0 ? 2 : 0}
                  strokeWidth={0}
                >
                  {breakdown.chartData.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                {breakdown.total > 0 && (
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px'
                    }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>

            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none'
              }}
            >
              <span
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {breakdown.total}
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                Total Pipeline
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginTop: '0.25rem' }}>
            {breakdown.rows.map((row) => {
              const pct = breakdown.total > 0 ? Math.round((row.value / breakdown.total) * 100) : 0;
              return (
                <div
                  key={row.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.8rem'
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: row.color }} />
                    {row.name}
                  </span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                    {row.value}{' '}
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 400, fontSize: '0.74rem' }}>
                      ({pct}%)
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Domain Distribution + Recent Activity */}
      <div className="dashboard-grid" style={{ alignItems: 'start' }}>
        {/* Left: Domain Fulfillment Overview */}
        <div className="dashboard-card" style={{ borderRadius: '12px', padding: '1.2rem 1.35rem' }}>
          <div className="domain-header-row" style={{ marginBottom: '0.9rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '0.98rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                Domain Distribution
              </h3>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '2px', display: 'block' }}>
                Click any domain row to inspect registered records
              </span>
            </div>

            <div className="domain-tab-switcher">
              <button
                type="button"
                onClick={() => setActiveTab('interns')}
                className={`domain-tab-btn ${activeTab === 'interns' ? 'active' : ''}`}
              >
                Interns
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('enquiries')}
                className={`domain-tab-btn ${activeTab === 'enquiries' ? 'active' : ''}`}
              >
                Enquiries
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '0.65rem 1.25rem'
            }}
          >
            {domainData.map((item) => {
              const pct = item.count > 0 ? Math.round((item.count / maxDomainCount) * 100) : 0;
              const barColor = activeTab === 'interns' ? '#f97316' : '#334155';

              return (
                <div
                  key={item.name}
                  onClick={() => setSelectedDomainModal(item.name)}
                  style={{
                    padding: '0.45rem 0.55rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-primary)',
                    cursor: 'pointer',
                    transition: 'border-color 0.18s ease'
                  }}
                  title="Click to inspect domain records"
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: '0.35rem',
                      fontSize: '0.78rem'
                    }}
                  >
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{item.name}</span>
                    <span
                      style={{
                        color: 'var(--text-secondary)',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums'
                      }}
                    >
                      {item.count}
                    </span>
                  </div>
                  <div
                    style={{
                      height: '5px',
                      width: '100%',
                      background: 'var(--border-color)',
                      borderRadius: '9999px',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${item.count > 0 ? pct : 0}%`,
                        background: barColor,
                        borderRadius: '9999px',
                        transition: 'width 0.5s ease'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Recent Applications & Enquiries */}
        <div className="dashboard-card" style={{ borderRadius: '12px', padding: '1.2rem 1.35rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.85rem'
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: '0.98rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                Recent Activity
              </h3>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                Latest internship applications &amp; enquiries
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/student/applications')}
              style={{
                background: 'none',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.74rem',
                fontWeight: 600,
                padding: '0.35rem 0.65rem',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              All Apps
            </button>
          </div>

          {applications.length === 0 && enquiries.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
              No applications or enquiries recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {applications.slice(0, 3).map((app) => (
                <div
                  key={`app-${app._id}`}
                  onClick={() => navigate('/student/applications')}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.8rem',
                    padding: '0.55rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-primary)',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{app.candidateName}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.72rem' }}>
                      Application · {app.domain || 'Internship'}
                    </div>
                  </div>
                  <span
                    className="badge"
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      borderRadius: '6px',
                      background:
                        app.status === 'Accepted'
                          ? 'rgba(22, 163, 74, 0.12)'
                          : app.status === 'Rejected'
                          ? 'rgba(220, 38, 38, 0.12)'
                          : 'rgba(217, 119, 6, 0.12)',
                      color:
                        app.status === 'Accepted'
                          ? '#15803d'
                          : app.status === 'Rejected'
                          ? '#b91c1c'
                          : '#b45309'
                    }}
                  >
                    {app.status || 'Pending'}
                  </span>
                </div>
              ))}

              {enquiries.slice(0, 2).map((enq) => (
                <div
                  key={`enq-${enq._id || enq.id}`}
                  onClick={() => navigate('/student/enquiries')}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.8rem',
                    padding: '0.55rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-primary)',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{enq.name}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.72rem' }}>
                      Enquiry · {enq.domain || 'General'}
                    </div>
                  </div>
                  <span
                    className="badge"
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      borderRadius: '6px',
                      background:
                        enq.status === 'Converted'
                          ? 'rgba(22, 163, 74, 0.12)'
                          : 'rgba(249, 115, 22, 0.12)',
                      color: enq.status === 'Converted' ? '#15803d' : '#ea580c'
                    }}
                  >
                    {enq.status || 'New'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Domain Drill-Down Modal */}
      {selectedDomainModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem'
          }}
          onClick={() => setSelectedDomainModal(null)}
        >
          <div
            className="glass-panel p-6"
            style={{
              width: '100%',
              maxWidth: '520px',
              maxHeight: '85vh',
              overflowY: 'auto',
              borderRadius: '14px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
                paddingBottom: '0.75rem',
                borderBottom: '1px solid var(--border-color)'
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {selectedDomainModal}
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {activeTab === 'interns' ? 'Enrolled Interns' : 'Student Enquiries'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDomainModal(null)}
                className="icon-action-btn"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ maxHeight: '340px', overflowY: 'auto' }}>
              {selectedDomainItems.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '2.25rem 1rem',
                    color: 'var(--text-secondary)',
                    fontSize: '0.84rem'
                  }}
                >
                  No records found under {selectedDomainModal}.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {selectedDomainItems.map((item) => (
                    <div
                      key={item._id || item.id}
                      style={{
                        padding: '0.75rem 0.9rem',
                        background: 'var(--bg-primary)',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                          {item.name}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {item.email || item.phone || 'No contact'}
                          {item.college && (
                            <span style={{ marginLeft: '6px', color: '#ea580c', fontWeight: 500 }}>
                              · {item.college}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="badge badge-active" style={{ fontSize: '0.7rem', borderRadius: '6px' }}>
                        {item.status || 'Enrolled'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
