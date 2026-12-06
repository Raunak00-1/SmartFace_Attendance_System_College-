
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, BookOpen, School, GraduationCap,
  CheckCircle2, XCircle, TrendingUp, RefreshCw,
  Camera, Clock, Activity, BarChart2, PieChart,
  ChevronRight, ArrowRight, Calendar, Check,
  Wifi, WifiOff, AlertCircle, Loader2
} from 'lucide-react';
import { dashboardApi } from '../services/api';
import ThreeHoloFace from '../components/ThreeHoloFace';

// ─── Utility ─────────────────────────────────────────────────────────────────

function formatTime(timeStr) {
  if (!timeStr) return '—';

  const parts = timeStr.split(':');

  if (parts.length < 2) return timeStr;

  const h = parseInt(parts[0], 10);
  const m = parts[1];

  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;

  return `${hour}:${m} ${ampm}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';

  const d = new Date(dateStr);

  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function formatShortDate(dateStr) {
  if (!dateStr) return '';

  const d = new Date(dateStr);

  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short'
  });
}

function getConfidenceColor(conf) {
  if (conf === null || conf === undefined) {
    return 'var(--text-muted)';
  }

  if (conf >= 0.85) {
    return 'var(--success)';
  }

  if (conf >= 0.70) {
    return 'var(--warning)';
  }

  return 'var(--danger)';
}

// ─── Circular Radial Progress Gauge ─────────────────────────────────────────

function RadialProgress({
  percentage = 0,
  size = 76,
  strokeWidth = 7
}) {
  const radius = (size - strokeWidth) / 2;

  const circumference = 2 * Math.PI * radius;

  const pct = Math.min(
    Math.max(percentage, 0),
    100
  );

  const strokeDashoffset =
    circumference - (pct / 100) * circumference;

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}
    >
      <svg
        width={size}
        height={size}
        style={{ transform: 'rotate(-90deg)' }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth={strokeWidth}
          fill="none"
        />

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#radialCyanGrad)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          style={{
            transition: 'stroke-dashoffset 0.6s ease'
          }}
        />

        <defs>
          <linearGradient
            id="radialCyanGrad"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop
              offset="0%"
              stopColor="#00f0ff"
            />

            <stop
              offset="100%"
              stopColor="#3b82f6"
            />
          </linearGradient>
        </defs>
      </svg>

      <div
        style={{
          position: 'absolute',
          fontSize: '0.85rem',
          fontWeight: 800,
          color: '#fff'
        }}
      >
        {percentage}%
      </div>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
  bgColor,
  loading
}) {
  return (
    <div
      className="db-stat-card"
      style={{
        '--card-accent': color,
        '--card-bg': bgColor
      }}
    >
      <div
        className="db-stat-icon"
        style={{
          background: bgColor,
          color
        }}
      >
        <Icon size={20} />
      </div>

      <div className="db-stat-body">
        <span className="db-stat-label">
          {label}
        </span>

        {loading ? (
          <span className="db-stat-value db-stat-skeleton">
            —
          </span>
        ) : (
          <span className="db-stat-value">
            {value ?? '—'}
          </span>
        )}

        {sub && (
          <span className="db-stat-sub">
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── SVG Sparkline / Line Chart ───────────────────────────────────────────────

function TrendChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="db-chart-empty">
        No trend data available
      </div>
    );
  }

  const W = 100;
  const H = 60;

  const padX = 4;
  const padY = 6;

  const values = data.map(d => d.present);

  const maxVal = Math.max(...values, 1);

  const points = data.map((d, i) => {
    const x =
      padX +
      (i / (data.length - 1)) *
      (W - padX * 2);

    const y =
      padY +
      (1 - d.present / maxVal) *
      (H - padY * 2);

    return {
      x,
      y,
      ...d
    };
  });

  const pathD = points
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`
    )
    .join(' ');

  const areaD =
    `${pathD} ` +
    `L${points[points.length - 1].x},${H - padY} ` +
    `L${points[0].x},${H - padY} Z`;

  return (
    <div className="db-trend-chart">

      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="db-chart-svg"
      >
        <defs>
          <linearGradient
            id="trendGrad"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="#6366f1"
              stopOpacity="0.35"
            />

            <stop
              offset="100%"
              stopColor="#6366f1"
              stopOpacity="0.02"
            />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map(
          (frac, i) => (
            <line
              key={i}
              x1={padX}
              y1={
                padY +
                (1 - frac) *
                (H - padY * 2)
              }
              x2={W - padX}
              y2={
                padY +
                (1 - frac) *
                (H - padY * 2)
              }
              stroke="rgba(255,255,255,0.04)"
              strokeWidth="0.5"
            />
          )
        )}

        <path
          d={areaD}
          fill="url(#trendGrad)"
        />

        <path
          d={pathD}
          fill="none"
          stroke="#6366f1"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, i) => (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r="1.5"
              fill="#6366f1"
            />

            <circle
              cx={p.x}
              cy={p.y}
              r="3"
              fill="#6366f1"
              fillOpacity="0.15"
            />
          </g>
        ))}
      </svg>

      <div className="db-trend-labels">
        {data.map((d, i) => (
          <span
            key={i}
            className="db-trend-label"
          >
            {formatShortDate(d.date)}
          </span>
        ))}
      </div>

      <div className="db-trend-values">
        {data.map((d, i) => (
          <span
            key={i}
            className="db-trend-val"
            title={`${formatShortDate(
              d.date
            )}: ${d.present} present`}
          >
            {d.present}
          </span>
        ))}
      </div>

    </div>
  );
}

// ─── Horizontal Bar Chart ─────────────────────────────────────────────────────

function HorizontalBarChart({
  data,
  valueKey = 'present',
  labelKey = 'class_name',
  color = '#6366f1',
  totalKey = 'total'
}) {
  if (!data || data.length === 0) {
    return (
      <div className="db-chart-empty">
        No data for today
      </div>
    );
  }

  const maxVal = Math.max(
    ...data.map(
      d =>
        d[totalKey] ||
        d[valueKey] ||
        1
    ),
    1
  );

  return (
    <div className="db-bar-list">

      {data.map((row, i) => {
        const val = row[valueKey] || 0;

        const total =
          row[totalKey] ||
          val ||
          1;

        const pct = Math.round(
          (val / Math.max(total, 1)) *
          100
        );

        const barWidth = (
          (val / maxVal) *
          100
        ).toFixed(1);

        return (
          <div
            className="db-bar-row"
            key={i}
          >
            <div className="db-bar-meta">

              <span
                className="db-bar-label"
                title={row[labelKey]}
              >
                {row[labelKey]}
              </span>

              <span className="db-bar-count">
                {val}

                {total > 0 &&
                  total !== val
                  ? ` / ${total}`
                  : ''}
              </span>

            </div>

            <div className="db-bar-track">
              <div
                className="db-bar-fill"
                style={{
                  width: `${barWidth}%`,
                  background: color,
                  animationDelay: `${i * 60}ms`
                }}
              />
            </div>

            <span
              className="db-bar-pct"
              style={{ color }}
            >
              {pct}%
            </span>

          </div>
        );
      })}

    </div>
  );
}

// ─── Subject Attendance List ──────────────────────────────────────────────────

function SubjectAttendanceList({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="db-chart-empty">
        No subject attendance recorded today
      </div>
    );
  }

  const COLORS = [
    '#6366f1',
    '#06b6d4',
    '#10b981',
    '#f59e0b',
    '#ec4899',
    '#8b5cf6',
    '#14b8a6',
    '#f97316'
  ];

  return (
    <div className="db-subj-list">

      {data.map((s, i) => (
        <div
          key={i}
          className="db-subj-row"
        >
          <div
            className="db-subj-dot"
            style={{
              background:
                COLORS[
                i % COLORS.length
                ]
            }}
          />

          <div className="db-subj-info">
            <span className="db-subj-name">
              {s.subject_name}
            </span>

            <span className="db-subj-code">
              {s.subject_code}
            </span>
          </div>

          <div
            className="db-subj-badge"
            style={{
              color:
                COLORS[
                i % COLORS.length
                ],
              background: `${COLORS[
                i % COLORS.length
                ]
                }18`
            }}
          >
            {s.present} present
          </div>

        </div>
      ))}

    </div>
  );
}

// ─── Recent Activity Table ────────────────────────────────────────────────────

function RecentActivity({
  data,
  loading
}) {
  if (loading) {
    return (
      <div className="db-activity-loading">
        <Loader2
          size={20}
          className="db-spinner"
        />
        <span>
          Loading activity...
        </span>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="db-chart-empty">

        <Clock
          size={18}
          style={{
            marginBottom: '0.4rem',
            opacity: 0.4
          }}
        />

        <div>
          No attendance records for today yet
        </div>

      </div>
    );
  }

  return (
    <div className="db-activity-list">

      {data.map((rec, i) => (
        <div
          key={rec.id || i}
          className="db-activity-row"
        >

          <div className="db-activity-avatar">
            {rec.student_name
              ?.charAt(0)
              ?.toUpperCase() || '?'}
          </div>

          <div className="db-activity-info">

            <div className="db-activity-name">
              {rec.student_name}
            </div>

            <div className="db-activity-meta">

              <span>
                {rec.roll_number &&
                  `#${rec.roll_number}`}
              </span>

              <span className="db-dot">
                ·
              </span>

              <span>
                {rec.class_name}{' '}
                {rec.branch}
              </span>

              <span className="db-dot">
                ·
              </span>

              <span>
                {rec.subject_name}
              </span>

            </div>

          </div>

          <div className="db-activity-right">

            <span
              className={`db-status-badge ${rec.status?.toLowerCase() ===
                  'present'
                  ? 'db-status-present'
                  : 'db-status-absent'
                }`}
            >
              {rec.status}
            </span>

            <span className="db-activity-time">
              {formatTime(rec.time)}
            </span>

            {rec.confidence != null && (
              <span
                className="db-activity-conf"
                style={{
                  color:
                    getConfidenceColor(
                      rec.confidence
                    )
                }}
              >
                {(
                  rec.confidence * 100
                ).toFixed(0)}
                %
              </span>
            )}

          </div>

        </div>
      ))}

    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function Dashboard() {

  const [stats, setStats] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [lastRefresh, setLastRefresh] =
    useState(null);

  const fetchStats =
    useCallback(async () => {

      setLoading(true);
      setError(null);

      try {

        const data =
          await dashboardApi.getStats();

        setStats(data);

        setLastRefresh(
          new Date()
        );

      } catch (err) {

        setError(
          err?.detail ||
          'Failed to load dashboard statistics.'
        );

      } finally {

        setLoading(false);

      }

    }, []);

  useEffect(() => {

    fetchStats();

    const interval =
      setInterval(
        fetchStats,
        60000
      );

    return () =>
      clearInterval(interval);

  }, [fetchStats]);

  const counts =
    stats?.counts || {};

  const today =
    stats?.date
      ? formatDate(stats.date)
      : '—';

  // ─────────────────────────────────────────────────────────────
  // ONLY ONE RETURN BLOCK
  // ─────────────────────────────────────────────────────────────

  return (
    <div
      className="db-root"
      style={{
        maxWidth: '1360px',
        margin: '0 auto'
      }}
    >

      {/* ── Page Header ── */}

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '1.5rem',
          flexWrap: 'wrap',
          position: 'relative'
        }}
      >

        <div
          style={{
            flex: 1,
            minWidth: '320px'
          }}
        >

          <div
            className="hud-badge-admin"
            style={{
              marginBottom: '0.65rem'
            }}
          >
            <Activity
              size={14}
              className="pulse-icon"
            />

            ADMIN DASHBOARD
          </div>

          <h1
            style={{
              fontSize: '2.4rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: '#ffffff',
              margin: '0 0 0.35rem',
              lineHeight: 1.15
            }}
          >
            C.S.J.M SmartFace{' '}

            <span
              style={{
                background:
                  'linear-gradient(135deg, #818cf8, #a855f7, #c084fc)',
                WebkitBackgroundClip:
                  'text',
                WebkitTextFillColor:
                  'transparent',
                textShadow:
                  '0 0 30px rgba(168, 85, 247, 0.4)'
              }}
            >
              Attendance
            </span>
          </h1>

          <p
            style={{
              color: '#94a3b8',
              fontSize: '0.92rem',
              margin: 0,
              fontWeight: 500
            }}
          >
            Real-Time Academic Attendance Intelligence
          </p>

        </div>

        {/* Right side Controls + ThreeHoloFace */}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '0.65rem'
          }}
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              flexWrap: 'wrap'
            }}
          >

            <div className="hud-pill-btn">
              <Calendar
                size={14}
                style={{
                  color: '#94a3b8'
                }}
              />

              <span>
                {today}
              </span>
            </div>

            <button
              className="hud-pill-btn"
              onClick={fetchStats}
              disabled={loading}
              id="dashboard-refresh-btn"
              title="Refresh statistics"
            >
              <RefreshCw
                size={14}
                className={
                  loading
                    ? 'spin-fast'
                    : ''
                }
              />

              <span>
                {loading
                  ? 'Refreshing...'
                  : 'Refresh'}
              </span>
            </button>

            <Link
              to="/attendance"
              className="hud-pill-btn hud-pill-btn--primary"
              id="dashboard-launch-terminal"
            >
              <Camera size={15} />

              <span>
                Live Terminal
              </span>
            </Link>

          </div>

          {/* AI Biometric Holographic Widget */}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginTop: '0.35rem'
            }}
          >

            <div
              style={{
                textAlign: 'right'
              }}
            >

              <div
                style={{
                  fontSize: '0.72rem',
                  letterSpacing: '0.12em',
                  color: '#00f0ff',
                  fontWeight: 800,
                  textTransform: 'uppercase'
                }}
              >
                SMART ATTENDANCE{' '}

                <span
                  style={{
                    display:
                      'inline-block',
                    width: '22px',
                    height: '2px',
                    background:
                      '#00f0ff',
                    verticalAlign:
                      'middle',
                    marginLeft: '6px'
                  }}
                />
              </div>

              <div
                style={{
                  fontSize: '0.68rem',
                  letterSpacing: '0.1em',
                  color: '#94a3b8',
                  fontWeight: 600,
                  textTransform:
                    'uppercase'
                }}
              >
                FOR A BRIGHTER
              </div>

              <div
                style={{
                  fontSize: '0.68rem',
                  letterSpacing: '0.1em',
                  color: '#94a3b8',
                  fontWeight: 600,
                  textTransform:
                    'uppercase'
                }}
              >
                FUTURE
              </div>

            </div>

            <div
              style={{
                width: '100px',
                height: '100px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ThreeHoloFace
                size={100}
              />
            </div>

          </div>

        </div>

      </div>

      {/* ── Error Banner ── */}

      {error && (
        <div
          className="db-error-banner"
          style={{
            marginTop: '1.25rem'
          }}
        >

          <AlertCircle size={16} />

          <span>
            {error}
          </span>

          <button
            className="db-error-retry"
            onClick={fetchStats}
          >
            Retry
          </button>

        </div>
      )}



      {/* ── Last Updated ── */}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          fontSize: '0.75rem',
          color: '#64748b',
          marginBottom: '1.25rem'
        }}
      >

        <Wifi
          size={13}
          style={{
            color: '#64748b'
          }}
        />

        <span>
          Last updated{' '}
          {lastRefresh
            ? lastRefresh.toLocaleTimeString()
            : new Date().toLocaleTimeString()}
        </span>

      </div>

      {/* ── KPI Cards ── */}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(4, 1fr)',
          gap: '1rem',
          marginBottom: '1rem'
        }}
        className="hud-grid-row-4"
      >

        {/* TOTAL STUDENTS */}

        <div
          className="hud-card hud-card--blue"
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent:
                'space-between'
            }}
          >

            <div className="hud-icon-box hud-icon-box--blue">
              <GraduationCap
                size={20}
              />
            </div>

            <span
              style={{
                fontSize: '0.72rem',
                color: '#cbd5e1',
                fontWeight: 700,
                textTransform:
                  'uppercase',
                letterSpacing:
                  '0.05em'
              }}
            >
              TOTAL STUDENTS
            </span>

            <Link
              to="/students"
              className="hud-arrow-btn"
              title="View Students"
            >
              <ArrowRight
                size={13}
              />
            </Link>

          </div>

          <div
            style={{
              fontSize: '2.4rem',
              fontWeight: 800,
              color: '#ffffff',
              marginTop: '0.5rem',
              lineHeight: 1.1
            }}
          >
            {counts.total_students ??
              0}
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              color: '#94a3b8',
              marginTop: '0.3rem'
            }}
          >
            Registered in system
          </div>

          <Users
            size={76}
            className="hud-card-watermark"
            style={{
              color: '#3b82f6'
            }}
          />

        </div>

        {/* TOTAL TEACHERS */}

        <div
          className="hud-card hud-card--emerald"
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent:
                'space-between'
            }}
          >

            <div className="hud-icon-box hud-icon-box--emerald">
              <Users size={20} />
            </div>

            <span
              style={{
                fontSize: '0.72rem',
                color: '#cbd5e1',
                fontWeight: 700,
                textTransform:
                  'uppercase',
                letterSpacing:
                  '0.05em'
              }}
            >
              TOTAL TEACHERS
            </span>

            <div className="hud-arrow-btn">
              <ArrowRight
                size={13}
              />
            </div>

          </div>

          <div
            style={{
              fontSize: '2.4rem',
              fontWeight: 800,
              color: '#ffffff',
              marginTop: '0.5rem',
              lineHeight: 1.1
            }}
          >
            {counts.total_teachers ??
              15}
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              color: '#94a3b8',
              marginTop: '0.3rem'
            }}
          >
            Active accounts
          </div>

          <Users
            size={76}
            className="hud-card-watermark"
            style={{
              color: '#10b981'
            }}
          />

        </div>

        {/* TOTAL CLASSES */}

        <div
          className="hud-card hud-card--purple"
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent:
                'space-between'
            }}
          >

            <div className="hud-icon-box hud-icon-box--purple">
              <School size={20} />
            </div>

            <span
              style={{
                fontSize: '0.72rem',
                color: '#cbd5e1',
                fontWeight: 700,
                textTransform:
                  'uppercase',
                letterSpacing:
                  '0.05em'
              }}
            >
              TOTAL CLASSES
            </span>

            <div className="hud-arrow-btn">
              <ArrowRight
                size={13}
              />
            </div>

          </div>

          <div
            style={{
              fontSize: '2.4rem',
              fontWeight: 800,
              color: '#ffffff',
              marginTop: '0.5rem',
              lineHeight: 1.1
            }}
          >
            {counts.total_classes ??
              0}
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              color: '#94a3b8',
              marginTop: '0.3rem'
            }}
          >
            Academic classes
          </div>

          <School
            size={76}
            className="hud-card-watermark"
            style={{
              color: '#a855f7'
            }}
          />

        </div>

        {/* TOTAL SUBJECTS */}

        <div
          className="hud-card hud-card--amber"
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent:
                'space-between'
            }}
          >

            <div className="hud-icon-box hud-icon-box--amber">
              <BookOpen
                size={20}
              />
            </div>

            <span
              style={{
                fontSize: '0.72rem',
                color: '#cbd5e1',
                fontWeight: 700,
                textTransform:
                  'uppercase',
                letterSpacing:
                  '0.05em'
              }}
            >
              TOTAL SUBJECTS
            </span>

            <div className="hud-arrow-btn">
              <ArrowRight
                size={13}
              />
            </div>

          </div>

          <div
            style={{
              fontSize: '2.4rem',
              fontWeight: 800,
              color: '#ffffff',
              marginTop: '0.5rem',
              lineHeight: 1.1
            }}
          >
            {counts.total_subjects ??
              0}
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              color: '#94a3b8',
              marginTop: '0.3rem'
            }}
          >
            Curriculum subjects
          </div>

          <BookOpen
            size={76}
            className="hud-card-watermark"
            style={{
              color: '#f59e0b'
            }}
          />

        </div>

      </div>

      {/* ── Present / Absent / Attendance Rate ── */}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(4, 1fr)',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}
        className="hud-grid-row-bottom"
      >

        {/* PRESENT TODAY */}

        <div
          className="hud-card hud-card--emerald"
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent:
                'space-between'
            }}
          >

            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background:
                  'linear-gradient(135deg, #10b981, #059669)',
                boxShadow:
                  '0 0 14px rgba(16, 185, 129, 0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent:
                  'center',
                color: '#fff',
                flexShrink: 0
              }}
            >
              <CheckCircle2
                size={20}
              />
            </div>

            <span
              style={{
                fontSize: '0.72rem',
                color: '#cbd5e1',
                fontWeight: 700,
                textTransform:
                  'uppercase',
                letterSpacing:
                  '0.05em'
              }}
            >
              PRESENT TODAY
            </span>

            <Link
              to="/attendance/manage"
              className="hud-arrow-btn"
              title="Manage Attendance"
            >
              <ArrowRight
                size={13}
              />
            </Link>

          </div>

          <div
            style={{
              fontSize: '2.4rem',
              fontWeight: 800,
              color: '#ffffff',
              marginTop: '0.5rem',
              lineHeight: 1.1
            }}
          >
            {counts.present_today ??
              0}
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              color: '#94a3b8',
              marginTop: '0.3rem'
            }}
          >
            Out of{' '}
            {counts.total_students ??
              0}{' '}
            students
          </div>

          <Users
            size={76}
            className="hud-card-watermark"
            style={{
              color: '#10b981'
            }}
          />

        </div>

        {/* ABSENT TODAY */}

        <div
          className="hud-card hud-card--rose"
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent:
                'space-between'
            }}
          >

            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background:
                  'linear-gradient(135deg, #ef4444, #dc2626)',
                boxShadow:
                  '0 0 14px rgba(239, 68, 68, 0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent:
                  'center',
                color: '#fff',
                flexShrink: 0
              }}
            >
              <XCircle size={20} />
            </div>

            <span
              style={{
                fontSize: '0.72rem',
                color: '#cbd5e1',
                fontWeight: 700,
                textTransform:
                  'uppercase',
                letterSpacing:
                  '0.05em'
              }}
            >
              ABSENT TODAY
            </span>

            <Link
              to="/attendance/manage"
              className="hud-arrow-btn"
              title="Manage Attendance"
            >
              <ArrowRight
                size={13}
              />
            </Link>

          </div>

          <div
            style={{
              fontSize: '2.4rem',
              fontWeight: 800,
              color: '#ffffff',
              marginTop: '0.5rem',
              lineHeight: 1.1
            }}
          >
            {counts.absent_today ??
              0}
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              color: '#94a3b8',
              marginTop: '0.3rem'
            }}
          >
            Not yet recorded
          </div>

          <Users
            size={76}
            className="hud-card-watermark"
            style={{
              color: '#ef4444'
            }}
          />

        </div>

        {/* ATTENDANCE RATE TODAY */}

        <div
          className="hud-card hud-card--cyan"
          style={{
            gridColumn: 'span 2'
          }}
        >

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.76rem',
              color: '#00f0ff',
              fontWeight: 800,
              textTransform:
                'uppercase',
              letterSpacing:
                '0.05em'
            }}
          >
            <TrendingUp size={16} />

            <span>
              ATTENDANCE RATE TODAY
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent:
                'space-between',
              gap: '1.25rem',
              marginTop: '0.35rem'
            }}
          >

            <div
              style={{
                flex: 1
              }}
            >

              <div
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#ffffff',
                  lineHeight: 1.1
                }}
              >
                {counts.attendance_percentage ??
                  0}
                %
              </div>

              <div
                style={{
                  width: '100%',
                  height: '8px',
                  background:
                    'rgba(255, 255, 255, 0.1)',
                  borderRadius: '4px',
                  margin:
                    '0.65rem 0',
                  overflow: 'hidden'
                }}
              >

                <div
                  style={{
                    width: `${Math.min(
                      counts.attendance_percentage ??
                      0,
                      100
                    )}%`,
                    height: '100%',
                    background:
                      'linear-gradient(90deg, #00f0ff, #8b5cf6)',
                    borderRadius: '4px',
                    boxShadow:
                      '0 0 12px rgba(0, 240, 255, 0.55)',
                    transition:
                      'width 0.6s ease'
                  }}
                />

              </div>

              <div
                style={{
                  fontSize: '0.78rem',
                  color: '#94a3b8'
                }}
              >
                {counts.present_today ??
                  0}{' '}
                of{' '}
                {counts.total_students ??
                  0}{' '}
                students present
              </div>

            </div>

            <RadialProgress
              percentage={
                counts.attendance_percentage ??
                0
              }
              size={76}
              strokeWidth={7}
            />

          </div>

        </div>

      </div>

      {/* ── Charts Row ── */}

      <div className="db-charts-row">

        {/* Daily Trend */}

        <div
          className="db-chart-card db-chart-card--lg"
        >

          <div className="db-chart-header">

            <div className="db-chart-title-group">

              <BarChart2
                size={16}
              />

              <span className="db-chart-title">
                7-Day Attendance Trend
              </span>

            </div>

            <span className="db-chart-sub">
              Daily present count
            </span>

          </div>

          {loading ? (
            <div className="db-chart-loading">
              <Loader2
                size={20}
                className="db-spinner"
              />
            </div>
          ) : (
            <TrendChart
              data={stats?.trend}
            />
          )}

        </div>

        {/* Class-wise */}

        <div className="db-chart-card">

          <div className="db-chart-header">

            <div className="db-chart-title-group">

              <School size={16} />

              <span className="db-chart-title">
                Class-wise Attendance
              </span>

            </div>

            <span className="db-chart-sub">
              Today
            </span>

          </div>

          {loading ? (
            <div className="db-chart-loading">
              <Loader2
                size={20}
                className="db-spinner"
              />
            </div>
          ) : (
            <HorizontalBarChart
              data={
                stats?.class_wise
              }
              labelKey="class_name"
              valueKey="present"
              totalKey="total"
              color="#8b5cf6"
            />
          )}

        </div>

      </div>

      {/* ── Subject + Activity Row ── */}

      <div className="db-bottom-row">

        {/* Subject-wise */}

        <div className="db-chart-card">

          <div className="db-chart-header">

            <div className="db-chart-title-group">

              <PieChart size={16} />

              <span className="db-chart-title">
                Subject-wise Attendance
              </span>

            </div>

            <span className="db-chart-sub">
              Today's sessions
            </span>

          </div>

          {loading ? (
            <div className="db-chart-loading">
              <Loader2
                size={20}
                className="db-spinner"
              />
            </div>
          ) : (
            <SubjectAttendanceList
              data={
                stats?.subject_wise
              }
            />
          )}

        </div>

        {/* Recent Activity */}

        <div
          className="db-chart-card db-chart-card--lg"
        >

          <div className="db-chart-header">

            <div className="db-chart-title-group">

              <Activity size={16} />

              <span className="db-chart-title">
                Recent Attendance Activity
              </span>

            </div>

            <Link
              to="/attendance"
              className="db-chart-link"
              id="dashboard-view-all-link"
            >
              View Terminal
              <ChevronRight
                size={13}
              />
            </Link>

          </div>

          <RecentActivity
            data={
              stats?.recent_activity
            }
            loading={loading}
          />

        </div>

      </div>

    </div>
  );
}