import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileText, 
  Calendar, 
  Download, 
  Search, 
  RefreshCw, 
  Clock, 
  BookOpen, 
  School, 
  Check,
  ArrowRight,
  X,
  CalendarRange,
  ChevronRight,
  Users
} from 'lucide-react';
import { attendanceApi, classApi, subjectApi } from '../services/api';

export default function AttendanceReports() {
  const today = new Date().toISOString().split('T')[0];

  // Date mode: 'single' or 'range'
  const [dateMode, setDateMode] = useState('single');
  const [selectedDate, setSelectedDate] = useState(today);
  const [startDate, setStartDate] = useState(() => {
    // Default to first day of current month
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [endDate, setEndDate] = useState(today);

  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [records, setRecords] = useState([]);
  const [presentCount, setPresentCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load Classes
  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const cls = await classApi.getAll();
        setClasses(cls);
      } catch (err) {
        console.warn('Failed to load classes:', err);
      }
    };
    fetchClasses();
  }, []);

  // Load Subjects when class changes
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const params = selectedClassId ? { class_id: parseInt(selectedClassId, 10) } : {};
        const subs = await subjectApi.getAll(params);
        setSubjects(subs);
        setSelectedSubjectId('');
      } catch (err) {
        console.warn('Failed to load subjects:', err);
      }
    };
    fetchSubjects();
  }, [selectedClassId]);

  // Fetch Attendance Records
  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (selectedSubjectId) params.subject_id = parseInt(selectedSubjectId, 10);
      if (selectedClassId) params.class_id = parseInt(selectedClassId, 10);

      if (dateMode === 'single') {
        params.date = selectedDate;
      } else {
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
      }

      const data = await attendanceApi.getToday(params);
      setRecords(data.records || []);
      setPresentCount(data.present_count || (data.records || []).length);
    } catch (err) {
      setError(err?.detail || 'Failed to fetch attendance report.');
      setRecords([]);
      setPresentCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [selectedDate, startDate, endDate, dateMode, selectedClassId, selectedSubjectId]);

  // Search filter
  const filteredRecords = useMemo(() => {
    if (!searchQuery.trim()) return records;
    const q = searchQuery.toLowerCase();
    return records.filter(r =>
      r.student_name?.toLowerCase().includes(q) ||
      r.roll_number?.toLowerCase().includes(q) ||
      r.student_code?.toLowerCase().includes(q) ||
      r.class_name?.toLowerCase().includes(q) ||
      r.subject_name?.toLowerCase().includes(q)
    );
  }, [records, searchQuery]);

  // Unique students count
  const uniqueStudents = useMemo(() => {
    const ids = new Set(filteredRecords.map(r => r.student_id));
    return ids.size;
  }, [filteredRecords]);

  // Label for date range
  const dateRangeLabel = useMemo(() => {
    if (dateMode === 'single') return selectedDate;
    if (startDate && endDate) return `${startDate} → ${endDate}`;
    if (startDate) return `From ${startDate}`;
    if (endDate) return `Until ${endDate}`;
    return 'All dates';
  }, [dateMode, selectedDate, startDate, endDate]);

  // Export CSV
  const exportToCSV = () => {
    if (filteredRecords.length === 0) return;
    const headers = ['ID', 'Student Code', 'Student Name', 'Roll Number', 'Class', 'Subject', 'Date', 'Time', 'Confidence', 'Status'];
    const rows = filteredRecords.map(r => [
      r.id,
      r.student_code || '',
      `"${r.student_name || ''}"`,
      r.roll_number || '',
      r.class_name || '',
      `"${r.subject_name || ''}"`,
      r.date,
      r.time,
      r.confidence ? `${Math.round(r.confidence * 100)}%` : '',
      r.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `attendance_report_${dateRangeLabel.replace(/[→ ]/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="attendance-reports-page">
      {/* ── Premium Page Header ── */}
      <div className="sl-hero" style={{ marginBottom: '0.5rem' }}>
        <div>
          <div className="page-breadcrumb">
            <span>SmartFace</span>
            <ChevronRight size={12} />
            <span>Reports</span>
          </div>
          <div className="sl-hero-badge" style={{ marginBottom: '0.4rem' }}>
            <FileText size={13} />
            Analytics
          </div>
          <h1 className="sl-hero-title">Attendance Reports</h1>
          <p className="sl-hero-sub">Analyze attendance logs by date or custom range, filter by curriculum, and export records.</p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={exportToCSV}
          disabled={filteredRecords.length === 0}
          id="btn-export-csv"
        >
          <Download size={15} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Date Mode Toggle */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>

          {/* Mode Switch */}
          <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: '8px', padding: '3px', gap: '2px' }}>
            <button
              type="button"
              id="mode-single-date"
              onClick={() => setDateMode('single')}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.4rem 0.85rem', borderRadius: '6px', border: 'none', cursor: 'pointer',
                fontSize: '0.82rem', fontWeight: 600, transition: 'all 0.2s',
                background: dateMode === 'single' ? 'var(--accent)' : 'transparent',
                color: dateMode === 'single' ? '#fff' : 'var(--text-muted)',
              }}
            >
              <Calendar size={14} /> Single Date
            </button>
            <button
              type="button"
              id="mode-date-range"
              onClick={() => setDateMode('range')}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.4rem 0.85rem', borderRadius: '6px', border: 'none', cursor: 'pointer',
                fontSize: '0.82rem', fontWeight: 600, transition: 'all 0.2s',
                background: dateMode === 'range' ? 'var(--accent)' : 'transparent',
                color: dateMode === 'range' ? '#fff' : 'var(--text-muted)',
              }}
            >
              <CalendarRange size={14} /> Date Range
            </button>
          </div>

          {/* Single Date Picker */}
          {dateMode === 'single' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={15} style={{ color: 'var(--text-muted)' }} />
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Date:</label>
              <input
                id="report-date-picker"
                type="date"
                className="form-input"
                style={{ width: 'auto', padding: '0.4rem 0.7rem' }}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
          )}

          {/* Date Range Pickers */}
          {dateMode === 'range' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>From:</label>
                <input
                  id="report-start-date"
                  type="date"
                  className="form-input"
                  style={{ width: 'auto', padding: '0.4rem 0.7rem' }}
                  value={startDate}
                  max={endDate || today}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>To:</label>
                <input
                  id="report-end-date"
                  type="date"
                  className="form-input"
                  style={{ width: 'auto', padding: '0.4rem 0.7rem' }}
                  value={endDate}
                  min={startDate || ''}
                  max={today}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              {/* Quick Presets */}
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {[
                  { label: 'This Week', days: 6 },
                  { label: 'This Month', month: true },
                  { label: 'Last Month', lastMonth: true },
                  { label: '2 Months', months2: true },
                ].map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      if (preset.month) {
                        setStartDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`);
                        setEndDate(today);
                      } else if (preset.lastMonth) {
                        const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                        const lme = new Date(now.getFullYear(), now.getMonth(), 0);
                        setStartDate(lm.toISOString().split('T')[0]);
                        setEndDate(lme.toISOString().split('T')[0]);
                      } else if (preset.months2) {
                        const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                        setStartDate(twoMonthsAgo.toISOString().split('T')[0]);
                        setEndDate(today);
                      } else if (preset.days !== undefined) {
                        const from = new Date();
                        from.setDate(from.getDate() - preset.days);
                        setStartDate(from.toISOString().split('T')[0]);
                        setEndDate(today);
                      }
                    }}
                    style={{
                      padding: '0.3rem 0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)',
                      background: 'transparent', color: 'var(--text-secondary)', fontSize: '0.75rem',
                      cursor: 'pointer', whiteSpace: 'nowrap',
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginLeft: 'auto' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchReport}
              title="Refresh"
              style={{ padding: '0.45rem 0.85rem' }}
            >
              <RefreshCw size={14} className={loading ? 'spin-fast' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="card toolbar" style={{ padding: '0.85rem 1rem', display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center', marginBottom: '1.25rem' }}>
        {/* Class Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <School size={15} style={{ color: 'var(--text-muted)' }} />
          <select
            id="report-filter-class"
            className="filter-select"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            <option value="">All Classes</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.class_name} • {c.branch}{c.semester ? ` (Sem ${c.semester})` : ''}</option>
            ))}
          </select>
        </div>

        {/* Subject Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <BookOpen size={15} style={{ color: 'var(--text-muted)' }} />
          <select
            id="report-filter-subject"
            className="filter-select"
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
          >
            <option value="">All Subjects</option>
            {subjects.map(s => (
              <option key={s.id} value={s.id}>{s.subject_name} ({s.subject_code})</option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="search-wrap" style={{ flex: 1, minWidth: '200px' }}>
          <Search size={15} className="search-icon" />
          <input
            id="report-search-input"
            type="text"
            className="search-input"
            placeholder="Search by name, roll number, code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          <span>{error}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="sl-stats-row" style={{ marginBottom: '1.25rem' }}>
        <div className="sl-stat-card sl-stat-green">
          <div className="sl-stat-icon"><Check size={20} /></div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{presentCount}</span>
            <span className="sl-stat-label">Total Present</span>
          </div>
        </div>
        <div className="sl-stat-card sl-stat-blue">
          <div className="sl-stat-icon"><Users size={20} /></div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{uniqueStudents}</span>
            <span className="sl-stat-label">Unique Students</span>
          </div>
        </div>
        <div className="sl-stat-card sl-stat-purple">
          <div className="sl-stat-icon"><FileText size={20} /></div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{filteredRecords.length}</span>
            <span className="sl-stat-label">Records</span>
          </div>
        </div>
        <div className="sl-stat-card sl-stat-cyan">
          <div className="sl-stat-icon"><Calendar size={20} /></div>
          <div className="sl-stat-body">
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{dateRangeLabel}</span>
            <span className="sl-stat-label">{dateMode === 'single' ? 'Report Date' : 'Date Range'}</span>
          </div>
        </div>
      </div>

      {/* Report Table Card */}
      <div className="card">
        {loading ? (
          <div className="state-box" style={{ padding: '3rem' }}>
            <div className="spinner" />
            <p>Loading attendance records...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="state-box" style={{ padding: '3rem' }}>
            <FileText size={42} style={{ opacity: 0.3 }} />
            <h3>No Attendance Records Found</h3>
            <p>No records match the selected {dateMode === 'single' ? 'date' : 'date range'} and filters.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student Code</th>
                  <th>Roll Number</th>
                  <th>Class</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Confidence</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map(item => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div className="avatar" style={{ width: 30, height: 30, fontSize: '0.7rem', flexShrink: 0 }}>
                          {item.student_name ? item.student_name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() : 'ST'}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.student_name || 'Student'}</div>
                      </div>
                    </td>
                    <td><span className="badge badge-blue">{item.student_code || '—'}</span></td>
                    <td style={{ fontWeight: 600 }}>{item.roll_number || '—'}</td>
                    <td>
                      <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)' }}>
                        {item.class_name || '—'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{item.subject_name || '—'}</td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Calendar size={12} style={{ color: 'var(--text-muted)' }} />
                        {item.date || '—'}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem' }}>
                        <Clock size={12} style={{ color: 'var(--text-muted)' }} />
                        {item.time || '—'}
                      </span>
                    </td>
                    <td>
                      {item.confidence ? (
                        <span className="badge badge-blue">{Math.round(item.confidence * 100)}%</span>
                      ) : '—'}
                    </td>
                    <td>
                      <span className="badge badge-success">
                        <Check size={12} style={{ marginRight: '0.2rem' }} /> {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
