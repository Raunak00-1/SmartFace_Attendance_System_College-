import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CalendarCheck,
  Calendar,
  CalendarRange,
  Search,
  RefreshCw,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  School,
  BookOpen,
  User,
  Filter,
  AlertCircle,
  X,
  Check,
  Percent,
  Users,
  ChevronDown,
  ArrowRight,
  Sparkles,
  Download
} from 'lucide-react';
import { attendanceApi, studentApi, classApi, subjectApi } from '../services/api';

export default function AttendanceManagement() {
  const todayStr = new Date().toISOString().split('T')[0];

  // ─── Filter States ──────────────────────────────────────────────────────────
  const [dateMode, setDateMode] = useState('single'); // 'single', 'range', 'all'
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [endDate, setEndDate] = useState(todayStr);

  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);

  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all'); // 'all', 'Present', 'Absent', 'Late'
  const [searchQuery, setSearchQuery] = useState('');

  // ─── Data & Loading States ──────────────────────────────────────────────────
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    percentage: 0.0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', message: string }

  // ─── Modals State ───────────────────────────────────────────────────────────
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Form states for Add / Edit
  const [addForm, setAddForm] = useState({
    student_id: '',
    class_id: '',
    subject_id: '',
    date: todayStr,
    time: new Date().toTimeString().slice(0, 5),
    status: 'Present',
  });
  const [addFormSubjects, setAddFormSubjects] = useState([]);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [editRecord, setEditRecord] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'Present',
    date: '',
    time: '',
    subject_id: '',
  });

  const [recordToDelete, setRecordToDelete] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // ─── Toast Auto-dismiss ─────────────────────────────────────────────────────
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // ─── Fetch Reference Data (Classes & Students) ──────────────────────────────
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [clsRes, stuRes] = await Promise.all([
          classApi.getAll().catch(() => []),
          studentApi.getAll({ limit: 500 }).catch(() => []),
        ]);
        setClasses(clsRes || []);
        setStudents(Array.isArray(stuRes) ? stuRes : (stuRes.items || []));
      } catch (err) {
        console.warn('Reference load note:', err);
      }
    };
    fetchInitialData();
  }, []);

  // ─── Fetch Filter Subjects on Class Change ──────────────────────────────────
  useEffect(() => {
    const fetchSubs = async () => {
      try {
        const params = selectedClassId ? { class_id: parseInt(selectedClassId, 10) } : {};
        const res = await subjectApi.getAll(params);
        setSubjects(res || []);
        setSelectedSubjectId('');
      } catch (err) {
        console.warn('Subject load note:', err);
      }
    };
    fetchSubs();
  }, [selectedClassId]);

  // ─── Fetch Add Form Subjects on Add Form Class Change ───────────────────────
  useEffect(() => {
    if (!addForm.class_id) {
      setAddFormSubjects([]);
      return;
    }
    const fetchAddSubs = async () => {
      try {
        const res = await subjectApi.getAll({ class_id: parseInt(addForm.class_id, 10) });
        setAddFormSubjects(res || []);
      } catch (err) {
        console.warn('Add modal subjects load note:', err);
      }
    };
    fetchAddSubs();
  }, [addForm.class_id]);

  // ─── Fetch Attendance Records ───────────────────────────────────────────────
  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};

      if (dateMode === 'single') {
        params.date = selectedDate;
      } else if (dateMode === 'range') {
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
      } else if (dateMode === 'all') {
        params.all_dates = true;
      }

      if (selectedClassId) params.class_id = parseInt(selectedClassId, 10);
      if (selectedSubjectId) params.subject_id = parseInt(selectedSubjectId, 10);
      if (selectedStudentId) params.student_id = parseInt(selectedStudentId, 10);
      if (selectedStatus && selectedStatus !== 'all') params.status = selectedStatus;

      const data = await attendanceApi.getToday(params);
      const rawRecords = data.records || [];
      setRecords(rawRecords);

      // Compute statistics directly or from response
      const total = rawRecords.length;
      const present = rawRecords.filter(r => r.status?.toLowerCase() === 'present').length;
      const absent = rawRecords.filter(r => r.status?.toLowerCase() === 'absent').length;
      const late = rawRecords.filter(r => r.status?.toLowerCase() === 'late').length;
      const percentage = total > 0 ? Math.round(((present + late) / total) * 1000) / 10 : 0.0;

      setStats({
        total,
        present,
        absent,
        late,
        percentage,
      });
    } catch (err) {
      console.error('Fetch attendance error:', err);
      setError(err?.detail || 'Failed to fetch attendance records. Please ensure backend is running.');
      setRecords([]);
      setStats({ total: 0, present: 0, absent: 0, late: 0, percentage: 0.0 });
    } finally {
      setLoading(false);
    }
  }, [dateMode, selectedDate, startDate, endDate, selectedClassId, selectedSubjectId, selectedStudentId, selectedStatus]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  // ─── Client-side Search Filter ──────────────────────────────────────────────
  const filteredRecords = useMemo(() => {
    if (!searchQuery.trim()) return records;
    const q = searchQuery.toLowerCase().trim();
    return records.filter(r =>
      r.student_name?.toLowerCase().includes(q) ||
      r.roll_number?.toLowerCase().includes(q) ||
      r.student_code?.toLowerCase().includes(q) ||
      r.class_name?.toLowerCase().includes(q) ||
      r.subject_name?.toLowerCase().includes(q) ||
      r.subject_code?.toLowerCase().includes(q) ||
      r.status?.toLowerCase().includes(q)
    );
  }, [records, searchQuery]);

  // ─── Open Add Modal ─────────────────────────────────────────────────────────
  const handleOpenAddModal = () => {
    setAddForm({
      student_id: selectedStudentId || (students[0]?.id ? String(students[0].id) : ''),
      class_id: selectedClassId || (classes[0]?.id ? String(classes[0].id) : ''),
      subject_id: selectedSubjectId || '',
      date: selectedDate || todayStr,
      time: new Date().toTimeString().slice(0, 5),
      status: 'Present',
    });
    setFormError(null);
    setShowAddModal(true);
  };

  // ─── Submit Manual Attendance (ADD) ─────────────────────────────────────────
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!addForm.student_id) {
      setFormError('Please select a student.');
      return;
    }
    if (!addForm.subject_id) {
      setFormError('Please select a subject.');
      return;
    }
    if (!addForm.date) {
      setFormError('Please choose an attendance date.');
      return;
    }

    setFormSubmitting(true);
    try {
      const payload = {
        student_id: parseInt(addForm.student_id, 10),
        subject_id: parseInt(addForm.subject_id, 10),
        date: addForm.date,
        time: addForm.time ? `${addForm.time}:00` : undefined,
        status: addForm.status,
      };

      await attendanceApi.createManual(payload);
      setToast({ type: 'success', message: 'Attendance record created successfully!' });
      setShowAddModal(false);
      fetchAttendance();
    } catch (err) {
      setFormError(err?.detail || 'Failed to add attendance record. Check for duplicate session.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // ─── Open Edit Modal ────────────────────────────────────────────────────────
  const handleOpenEditModal = (record) => {
    setEditRecord(record);
    setEditForm({
      status: record.status || 'Present',
      date: record.date || '',
      time: record.time ? String(record.time).slice(0, 5) : '',
      subject_id: record.subject_id ? String(record.subject_id) : '',
    });
    setFormError(null);
    setShowEditModal(true);
  };

  // ─── Submit Edit Attendance ─────────────────────────────────────────────────
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editRecord) return;
    setFormError(null);
    setFormSubmitting(true);

    try {
      const payload = {
        status: editForm.status,
        date: editForm.date,
        time: editForm.time ? (editForm.time.length === 5 ? `${editForm.time}:00` : editForm.time) : undefined,
        subject_id: editForm.subject_id ? parseInt(editForm.subject_id, 10) : undefined,
      };

      await attendanceApi.update(editRecord.id, payload);
      setToast({ type: 'success', message: `Attendance for ${editRecord.student_name} updated successfully!` });
      setShowEditModal(false);
      fetchAttendance();
    } catch (err) {
      setFormError(err?.detail || 'Failed to update record. Check for conflicting dates or subjects.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // ─── Inline Quick Status Change ─────────────────────────────────────────────
  const handleQuickStatusChange = async (record, newStatus) => {
    if (record.status === newStatus) return;
    try {
      await attendanceApi.update(record.id, { status: newStatus });
      setToast({ type: 'success', message: `Status updated to ${newStatus} for ${record.student_name}` });
      setRecords(prev => prev.map(r => r.id === record.id ? { ...r, status: newStatus } : r));
      // Refresh stats
      fetchAttendance();
    } catch (err) {
      setToast({ type: 'error', message: err?.detail || 'Failed to update status.' });
    }
  };

  // ─── Open Delete Modal ──────────────────────────────────────────────────────
  const handleOpenDeleteModal = (record) => {
    setRecordToDelete(record);
    setShowDeleteModal(true);
  };

  // ─── Submit Delete Attendance ───────────────────────────────────────────────
  const handleDeleteConfirm = async () => {
    if (!recordToDelete) return;
    setDeleteSubmitting(true);
    try {
      await attendanceApi.delete(recordToDelete.id);
      setToast({ type: 'success', message: `Attendance record for ${recordToDelete.student_name} deleted.` });
      setShowDeleteModal(false);
      setRecordToDelete(null);
      fetchAttendance();
    } catch (err) {
      setToast({ type: 'error', message: err?.detail || 'Failed to delete attendance record.' });
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // ─── Reset All Filters ──────────────────────────────────────────────────────
  const handleResetFilters = () => {
    setDateMode('single');
    setSelectedDate(todayStr);
    setSelectedClassId('');
    setSelectedSubjectId('');
    setSelectedStudentId('');
    setSelectedStatus('all');
    setSearchQuery('');
  };

  // ─── Export Filtered Records to CSV ─────────────────────────────────────────
  const handleExportCSV = () => {
    if (filteredRecords.length === 0) return;
    const headers = ['ID', 'Student Code', 'Student Name', 'Roll Number', 'Class', 'Branch', 'Subject', 'Date', 'Time', 'Status', 'Confidence'];
    const rows = filteredRecords.map(r => [
      r.id,
      `"${r.student_code || ''}"`,
      `"${r.student_name || ''}"`,
      `"${r.roll_number || ''}"`,
      `"${r.class_name || ''}"`,
      `"${r.branch || ''}"`,
      `"${r.subject_name || ''}"`,
      r.date,
      r.time,
      r.status,
      r.confidence !== null && r.confidence !== undefined ? `${Math.round(r.confidence * 100)}%` : 'Manual',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `attendance_records_${selectedDate || 'filtered'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="attendance-mgmt-page" style={{ padding: '0 0.5rem 2rem' }}>
      {/* Toast Feedback */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.85rem 1.25rem',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            border: toast.type === 'success' ? '1px solid #10b981' : '1px solid #ef4444',
            background: toast.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            backdropFilter: 'blur(8px)',
            color: '#fff',
            fontSize: '0.88rem',
            fontWeight: 500,
            animation: 'fadeIn 0.2s ease-in-out',
          }}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={18} style={{ color: '#10b981' }} />
          ) : (
            <AlertCircle size={18} style={{ color: '#ef4444' }} />
          )}
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', marginLeft: '0.5rem' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ── Premium Header ── */}
      <div className="sl-hero" style={{ marginBottom: '0.5rem' }}>
        <div>
          <div className="page-breadcrumb">
            <span>SmartFace Attend</span>
            <ChevronDown size={12} style={{ transform: 'rotate(-90deg)' }} />
            <span>Attendance Management</span>
          </div>
          <div className="sl-hero-badge" style={{ marginBottom: '0.4rem' }}>
            <CalendarCheck size={13} />
            Attendance Engine
          </div>
          <h1 className="sl-hero-title">Attendance Management</h1>
          <p className="sl-hero-sub">
            Historical records, manual attendance logging, status adjustments, and institutional integrity controls.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCSV}
            disabled={filteredRecords.length === 0}
            title="Download CSV report"
            id="btn-export-records"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenAddModal}
            id="btn-open-add-attendance"
          >
            <Plus size={16} />
            <span>Add Attendance</span>
          </button>
        </div>
      </div>

      {/* ── Premium Metric & Stats Cards ── */}
      <div className="sl-stats-row" style={{ marginBottom: '1rem' }}>
        {/* Total Records */}
        <div className="sl-stat-card sl-stat-blue">
          <div className="sl-stat-icon"><Users size={20} /></div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{stats.total}</span>
            <span className="sl-stat-label">Total Sessions</span>
          </div>
        </div>

        {/* Present */}
        <div className="sl-stat-card sl-stat-green">
          <div className="sl-stat-icon"><CheckCircle2 size={20} /></div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{stats.present}</span>
            <span className="sl-stat-label">Present</span>
          </div>
        </div>

        {/* Absent */}
        <div className="sl-stat-card" style={{ borderColor: 'rgba(239,68,68,0.25)' }}>
          <div className="sl-stat-icon" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>
            <XCircle size={20} />
          </div>
          <div className="sl-stat-body">
            <span className="sl-stat-val" style={{ color: '#ef4444' }}>{stats.absent}</span>
            <span className="sl-stat-label">Absent</span>
          </div>
        </div>

        {/* Late */}
        <div className="sl-stat-card" style={{ borderColor: 'rgba(245,158,11,0.25)' }}>
          <div className="sl-stat-icon" style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
            <Clock size={20} />
          </div>
          <div className="sl-stat-body">
            <span className="sl-stat-val" style={{ color: '#f59e0b' }}>{stats.late}</span>
            <span className="sl-stat-label">Late</span>
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="sl-stat-card sl-stat-cyan">
          <div className="sl-stat-icon"><Percent size={20} /></div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{stats.percentage}%</span>
            <span className="sl-stat-label">Attendance Rate</span>
            <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '2px', marginTop: '0.3rem', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.min(stats.percentage, 100)}%`,
                  height: '100%',
                  background: stats.percentage >= 75 ? '#10b981' : stats.percentage >= 50 ? '#f59e0b' : '#ef4444',
                  transition: 'width 0.5s ease',
                  borderRadius: '2px',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ─── Control Bar: Date Mode & Presets ──────────────────────────────────── */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Mode Switch */}
          <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: '8px', padding: '3px', gap: '3px' }}>
            <button
              type="button"
              id="mode-btn-single"
              onClick={() => setDateMode('single')}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.42rem 0.85rem', borderRadius: '6px', border: 'none', cursor: 'pointer',
                fontSize: '0.82rem', fontWeight: 600, transition: 'all 0.2s',
                background: dateMode === 'single' ? 'var(--accent)' : 'transparent',
                color: dateMode === 'single' ? '#fff' : 'var(--text-muted)',
              }}
            >
              <Calendar size={14} /> Single Date
            </button>
            <button
              type="button"
              id="mode-btn-range"
              onClick={() => setDateMode('range')}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.42rem 0.85rem', borderRadius: '6px', border: 'none', cursor: 'pointer',
                fontSize: '0.82rem', fontWeight: 600, transition: 'all 0.2s',
                background: dateMode === 'range' ? 'var(--accent)' : 'transparent',
                color: dateMode === 'range' ? '#fff' : 'var(--text-muted)',
              }}
            >
              <CalendarRange size={14} /> Date Range
            </button>
            <button
              type="button"
              id="mode-btn-all"
              onClick={() => setDateMode('all')}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.42rem 0.85rem', borderRadius: '6px', border: 'none', cursor: 'pointer',
                fontSize: '0.82rem', fontWeight: 600, transition: 'all 0.2s',
                background: dateMode === 'all' ? 'var(--accent)' : 'transparent',
                color: dateMode === 'all' ? '#fff' : 'var(--text-muted)',
              }}
            >
              <Sparkles size={14} /> All History
            </button>
          </div>

          {/* Single Date Picker */}
          {dateMode === 'single' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Date:</label>
              <input
                id="filter-single-date"
                type="date"
                className="form-input"
                style={{ width: 'auto', padding: '0.4rem 0.75rem' }}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', padding: '0.4rem 0.65rem' }}
                onClick={() => setSelectedDate(todayStr)}
              >
                Today
              </button>
            </div>
          )}

          {/* Date Range Picker */}
          {dateMode === 'range' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>From:</label>
                <input
                  id="filter-start-date"
                  type="date"
                  className="form-input"
                  style={{ width: 'auto', padding: '0.4rem 0.75rem' }}
                  value={startDate}
                  max={endDate || todayStr}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>To:</label>
                <input
                  id="filter-end-date"
                  type="date"
                  className="form-input"
                  style={{ width: 'auto', padding: '0.4rem 0.75rem' }}
                  value={endDate}
                  min={startDate || ''}
                  max={todayStr}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Refresh & Reset */}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetFilters}
              title="Reset all filters"
              style={{ fontSize: '0.78rem', padding: '0.42rem 0.75rem' }}
            >
              Reset Filters
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchAttendance}
              title="Refresh Records"
              style={{ padding: '0.42rem 0.75rem' }}
            >
              <RefreshCw size={14} className={loading ? 'spin-fast' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* ─── Filter Toolbar: Class, Subject, Student, Status, Search ─────────── */}
      <div
        className="card"
        style={{
          padding: '0.85rem 1.15rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.85rem',
          alignItems: 'center',
          marginBottom: '1.25rem',
        }}
      >
        {/* Class Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <School size={15} style={{ color: 'var(--text-muted)' }} />
          <select
            id="filter-class"
            className="filter-select"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            style={{ minWidth: '150px' }}
          >
            <option value="">All Classes</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>
                {c.class_name} • {c.branch}{c.semester ? ` (Sem ${c.semester})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Subject Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <BookOpen size={15} style={{ color: 'var(--text-muted)' }} />
          <select
            id="filter-subject"
            className="filter-select"
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            style={{ minWidth: '150px' }}
          >
            <option value="">All Subjects</option>
            {subjects.map(s => (
              <option key={s.id} value={s.id}>
                {s.subject_name} ({s.subject_code})
              </option>
            ))}
          </select>
        </div>

        {/* Student Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <User size={15} style={{ color: 'var(--text-muted)' }} />
          <select
            id="filter-student"
            className="filter-select"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            style={{ minWidth: '160px' }}
          >
            <option value="">All Students</option>
            {students.map(st => (
              <option key={st.id} value={st.id}>
                {st.name} ({st.roll_number})
              </option>
            ))}
          </select>
        </div>

        {/* Status Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'var(--bg-secondary)', padding: '3px', borderRadius: '8px' }}>
          {['all', 'Present', 'Absent', 'Late'].map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStatus(st)}
              style={{
                padding: '0.32rem 0.65rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.78rem',
                fontWeight: 600,
                transition: 'all 0.15s ease',
                background: selectedStatus === st ? 'var(--accent)' : 'transparent',
                color: selectedStatus === st ? '#fff' : 'var(--text-muted)',
              }}
            >
              {st === 'all' ? 'All Status' : st}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="search-wrap" style={{ flex: 1, minWidth: '190px' }}>
          <Search size={15} className="search-icon" />
          <input
            id="filter-search-query"
            type="text"
            className="search-input"
            placeholder="Search student, roll no, subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ─── Main Attendance Table ───────────────────────────────────────────── */}
      <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
        {error && (
          <div className="alert alert-error" style={{ margin: '1rem' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
            <div className="spinner" style={{ width: 28, height: 28, margin: '0 auto 1rem', borderWidth: 3 }} />
            <p>Loading attendance records...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
            <CalendarCheck size={40} style={{ opacity: 0.3, margin: '0 auto 0.75rem' }} />
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.05rem', marginBottom: '0.35rem' }}>No attendance records found</h3>
            <p style={{ fontSize: '0.85rem', maxWidth: '420px', margin: '0 auto 1.25rem' }}>
              No entries match your current search and filter parameters. Try expanding your date range or add an attendance record manually.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenAddModal}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem' }}
            >
              <Plus size={15} /> Add Manual Attendance
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ width: '50px', textAlign: 'center' }}>#</th>
                  <th>Student Name</th>
                  <th>Roll No.</th>
                  <th>Class & Branch</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Source / Confidence</th>
                  <th style={{ textAlign: 'right', paddingRight: '1.25rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((r, index) => {
                  const statusNormalized = r.status?.toLowerCase() || 'present';
                  const isPresent = statusNormalized === 'present';
                  const isAbsent = statusNormalized === 'absent';
                  const isLate = statusNormalized === 'late';

                  return (
                    <tr key={r.id}>
                      <td style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {index + 1}
                      </td>

                      {/* Student Name */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, var(--accent), var(--accent-cyan))',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {r.student_name ? r.student_name.charAt(0).toUpperCase() : '?'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                              {r.student_name || `Student #${r.student_id}`}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              Code: {r.student_code || '—'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Roll Number */}
                      <td>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '0.82rem',
                            padding: '0.2rem 0.45rem',
                            borderRadius: '4px',
                            background: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          {r.roll_number || 'N/A'}
                        </span>
                      </td>

                      {/* Class */}
                      <td>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                          {r.class_name || '—'}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {r.branch || ''}
                        </div>
                      </td>

                      {/* Subject */}
                      <td>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                          {r.subject_name || `Subject #${r.subject_id}`}
                        </div>
                        {r.subject_code && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {r.subject_code}
                          </div>
                        )}
                      </td>

                      {/* Date */}
                      <td style={{ fontSize: '0.84rem', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                        {r.date}
                      </td>

                      {/* Time */}
                      <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {r.time ? String(r.time).slice(0, 5) : '—'}
                      </td>

                      {/* Status & Quick Toggle */}
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              padding: '0.25rem 0.65rem',
                              borderRadius: '20px',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              background: isPresent
                                ? 'rgba(16, 185, 129, 0.15)'
                                : isAbsent
                                ? 'rgba(239, 68, 68, 0.15)'
                                : 'rgba(245, 158, 11, 0.15)',
                              color: isPresent ? '#10b981' : isAbsent ? '#ef4444' : '#f59e0b',
                              border: isPresent
                                ? '1px solid rgba(16, 185, 129, 0.3)'
                                : isAbsent
                                ? '1px solid rgba(239, 68, 68, 0.3)'
                                : '1px solid rgba(245, 158, 11, 0.3)',
                            }}
                          >
                            {isPresent && <CheckCircle2 size={12} />}
                            {isAbsent && <XCircle size={12} />}
                            {isLate && <Clock size={12} />}
                            {r.status}
                          </span>

                          {/* Quick Status Dropdown */}
                          <select
                            title="Quickly change status"
                            value={r.status}
                            onChange={(e) => handleQuickStatusChange(r, e.target.value)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              fontSize: '0.75rem',
                              padding: '2px',
                            }}
                          >
                            <option value="Present" style={{ background: '#1e293b' }}>Present</option>
                            <option value="Absent" style={{ background: '#1e293b' }}>Absent</option>
                            <option value="Late" style={{ background: '#1e293b' }}>Late</option>
                          </select>
                        </div>
                      </td>

                      {/* Source / Confidence */}
                      <td>
                        {r.confidence !== null && r.confidence !== undefined ? (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              color: 'var(--accent-cyan)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                            }}
                          >
                            <Sparkles size={12} /> {Math.round(r.confidence * 100)}% Match
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Manual
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right', paddingRight: '1.25rem' }}>
                        <div style={{ display: 'inline-flex', gap: '0.45rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => handleOpenEditModal(r)}
                            title="Edit record details"
                            style={{ padding: '0.35rem 0.55rem', borderRadius: '6px' }}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => handleOpenDeleteModal(r)}
                            title="Delete this record"
                            style={{ padding: '0.35rem 0.55rem', borderRadius: '6px' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer info bar */}
        <div
          style={{
            padding: '0.75rem 1.25rem',
            borderTop: '1px solid var(--border-color)',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-secondary)',
          }}
        >
          <span>
            Showing <strong>{filteredRecords.length}</strong> of <strong>{records.length}</strong> total records
          </span>
          <span>
            Duplicate protection active (same student, date, and subject session)
          </span>
        </div>
      </div>

      {/* ─── MODAL 1: Manually ADD Attendance ─────────────────────────────────── */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => !formSubmitting && setShowAddModal(false)}>
          <div className="modal-box" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent)' }}>
                  <Plus size={20} />
                </div>
                <div>
                  <h3 className="modal-title" style={{ margin: 0 }}>Add Attendance Manually</h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Manually mark attendance for a student on a specific subject & date.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                disabled={formSubmitting}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem', fontSize: '0.84rem' }}>
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddSubmit}>
              {/* Student Selector */}
              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">
                  Student <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  id="add-student-select"
                  className="form-input"
                  value={addForm.student_id}
                  onChange={(e) => setAddForm({ ...addForm, student_id: e.target.value })}
                  required
                >
                  <option value="">Select Student...</option>
                  {students.map(st => (
                    <option key={st.id} value={st.id}>
                      {st.name} — Roll: {st.roll_number} ({st.class_name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Class & Subject */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Class Filter (Optional)</label>
                  <select
                    className="form-input"
                    value={addForm.class_id}
                    onChange={(e) => setAddForm({ ...addForm, class_id: e.target.value, subject_id: '' })}
                  >
                    <option value="">All Classes</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.class_name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Subject <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    id="add-subject-select"
                    className="form-input"
                    value={addForm.subject_id}
                    onChange={(e) => setAddForm({ ...addForm, subject_id: e.target.value })}
                    required
                  >
                    <option value="">Select Subject...</option>
                    {(addForm.class_id ? addFormSubjects : (subjects.length ? subjects : addFormSubjects)).map(s => (
                      <option key={s.id} value={s.id}>
                        {s.subject_name} ({s.subject_code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date & Time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">
                    Date <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    id="add-date-input"
                    type="date"
                    className="form-input"
                    value={addForm.date}
                    onChange={(e) => setAddForm({ ...addForm, date: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Time</label>
                  <input
                    id="add-time-input"
                    type="time"
                    className="form-input"
                    value={addForm.time}
                    onChange={(e) => setAddForm({ ...addForm, time: e.target.value })}
                  />
                </div>
              </div>

              {/* Status Selector */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Status</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                  {['Present', 'Absent', 'Late'].map(st => {
                    const active = addForm.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAddForm({ ...addForm, status: st })}
                        style={{
                          padding: '0.55rem',
                          borderRadius: '8px',
                          border: active
                            ? `2px solid ${st === 'Present' ? '#10b981' : st === 'Absent' ? '#ef4444' : '#f59e0b'}`
                            : '1px solid var(--border-color)',
                          background: active
                            ? st === 'Present' ? 'rgba(16, 185, 129, 0.2)' : st === 'Absent' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)'
                            : 'var(--bg-secondary)',
                          color: active ? '#fff' : 'var(--text-muted)',
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '0.84rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        {st === 'Present' && <CheckCircle2 size={15} style={{ color: '#10b981' }} />}
                        {st === 'Absent' && <XCircle size={15} style={{ color: '#ef4444' }} />}
                        {st === 'Late' && <Clock size={15} style={{ color: '#f59e0b' }} />}
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddModal(false)}
                  disabled={formSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={formSubmitting}
                  id="btn-submit-add-attendance"
                >
                  {formSubmitting ? (
                    <>
                      <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      <span>Save Attendance</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL 2: EDIT Attendance Record ─────────────────────────────────── */}
      {showEditModal && editRecord && (
        <div className="modal-overlay" onClick={() => !formSubmitting && setShowEditModal(false)}>
          <div className="modal-box" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent)' }}>
                  <Edit2 size={20} />
                </div>
                <div>
                  <h3 className="modal-title" style={{ margin: 0 }}>Edit Attendance Record</h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Updating record #{editRecord.id} for <strong>{editRecord.student_name}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                disabled={formSubmitting}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem', fontSize: '0.84rem' }}>
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit}>
              {/* Student info read-only */}
              <div
                style={{
                  background: 'var(--bg-secondary)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.82rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Student:</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{editRecord.student_name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Roll Number:</span>
                  <span style={{ fontFamily: 'monospace' }}>{editRecord.roll_number}</span>
                </div>
              </div>

              {/* Status selection */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Status</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                  {['Present', 'Absent', 'Late'].map(st => {
                    const active = editForm.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setEditForm({ ...editForm, status: st })}
                        style={{
                          padding: '0.55rem',
                          borderRadius: '8px',
                          border: active
                            ? `2px solid ${st === 'Present' ? '#10b981' : st === 'Absent' ? '#ef4444' : '#f59e0b'}`
                            : '1px solid var(--border-color)',
                          background: active
                            ? st === 'Present' ? 'rgba(16, 185, 129, 0.2)' : st === 'Absent' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)'
                            : 'var(--bg-secondary)',
                          color: active ? '#fff' : 'var(--text-muted)',
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '0.84rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        {st === 'Present' && <CheckCircle2 size={15} style={{ color: '#10b981' }} />}
                        {st === 'Absent' && <XCircle size={15} style={{ color: '#ef4444' }} />}
                        {st === 'Late' && <Clock size={15} style={{ color: '#f59e0b' }} />}
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date & Time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    id="edit-date-input"
                    type="date"
                    className="form-input"
                    value={editForm.date}
                    onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time</label>
                  <input
                    id="edit-time-input"
                    type="time"
                    className="form-input"
                    value={editForm.time}
                    onChange={(e) => setEditForm({ ...editForm, time: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                  disabled={formSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={formSubmitting}
                  id="btn-submit-edit-attendance"
                >
                  {formSubmitting ? (
                    <>
                      <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL 3: DELETE Confirmation ────────────────────────────────────── */}
      {showDeleteModal && recordToDelete && (
        <div className="modal-overlay" onClick={() => !deleteSubmitting && setShowDeleteModal(false)}>
          <div className="modal-box" style={{ maxWidth: '440px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
              <Trash2 size={24} />
            </div>
            <h3 className="modal-title">Delete Attendance Record?</h3>
            <p className="modal-desc" style={{ marginBottom: '1rem' }}>
              Are you sure you want to delete this attendance record for{' '}
              <strong>{recordToDelete.student_name}</strong> on{' '}
              <strong>{recordToDelete.date}</strong> ({recordToDelete.subject_name})? This action cannot be undone.
            </p>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleteSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteConfirm}
                disabled={deleteSubmitting}
                id="btn-confirm-delete-attendance"
              >
                {deleteSubmitting ? (
                  <>
                    <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Record</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
