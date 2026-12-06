import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  Eye, 
  Edit3, 
  Trash2, 
  AlertCircle, 
  RefreshCw, 
  GraduationCap,
  X,
  Phone,
  Mail,
  Sparkles,
  School,
  ShieldCheck,
  ChevronRight,
  User
} from 'lucide-react';
import { studentApi, classApi } from '../../services/api';

export default function StudentList() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');

  // Delete modal state
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await studentApi.getAll({ limit: 500 });
      setStudents(data);
    } catch (err) {
      setError(err.detail || 'Failed to load students. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const data = await classApi.getAll();
      setClasses(data);
    } catch (e) {
      // Non-critical
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchClasses();
  }, []);

  const classOptions = useMemo(() => {
    const set = new Set();
    classes.forEach(c => { if (c.class_name) set.add(c.class_name); });
    students.forEach(s => { if (s.class_name) set.add(s.class_name); });
    return Array.from(set).sort();
  }, [classes, students]);

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesClass = selectedClass === 'ALL' || student.class_name === selectedClass;
      const term = searchTerm.trim().toLowerCase();
      if (!term) return matchesClass;

      const matchesSearch = 
        (student.name && student.name.toLowerCase().includes(term)) ||
        (student.student_code && student.student_code.toLowerCase().includes(term)) ||
        (student.roll_number && student.roll_number.toLowerCase().includes(term)) ||
        (student.email && student.email.toLowerCase().includes(term)) ||
        (student.branch && student.branch.toLowerCase().includes(term));

      return matchesClass && matchesSearch;
    });
  }, [students, searchTerm, selectedClass]);

  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await studentApi.delete(studentToDelete.id);
      setStudents(prev => prev.filter(s => s.id !== studentToDelete.id));
      setStudentToDelete(null);
    } catch (err) {
      setDeleteError(err.detail || 'Failed to delete student.');
    } finally {
      setDeleting(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'S';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('');
  };

  // Stats
  const uniqueClasses = useMemo(() => new Set(students.map(s => s.class_name).filter(Boolean)).size, [students]);
  const uniqueBranches = useMemo(() => new Set(students.map(s => s.branch).filter(Boolean)).size, [students]);

  return (
    <div className="sl-page">
      {/* ── Premium Page Header ── */}
      <div className="sl-hero">
        <div className="sl-hero-left">
          <div className="page-breadcrumb">
            <Link to="/">Dashboard</Link>
            <ChevronRight size={12} />
            <span>Students</span>
          </div>

          <div className="sl-hero-badge">
            <Sparkles size={13} />
            Admin Panel
          </div>

          <h1 className="sl-hero-title">
            Student Directory
            <span className="sl-count-pill">{students.length}</span>
          </h1>
          <p className="sl-hero-sub">
            Manage enrolled students, academic branches, biometric enrollment and profile details.
          </p>
        </div>

        <Link to="/students/add" className="btn btn-primary sl-add-btn" id="btn-add-student">
          <UserPlus size={17} />
          <span>Add New Student</span>
        </Link>
      </div>

      {/* ── Quick Stats ── */}
      <div className="sl-stats-row">
        <div className="sl-stat-card sl-stat-blue">
          <div className="sl-stat-icon">
            <Users size={20} />
          </div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{students.length}</span>
            <span className="sl-stat-label">Total Students</span>
          </div>
        </div>
        <div className="sl-stat-card sl-stat-purple">
          <div className="sl-stat-icon">
            <School size={20} />
          </div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{uniqueClasses}</span>
            <span className="sl-stat-label">Active Classes</span>
          </div>
        </div>
        <div className="sl-stat-card sl-stat-cyan">
          <div className="sl-stat-icon">
            <GraduationCap size={20} />
          </div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{uniqueBranches}</span>
            <span className="sl-stat-label">Departments</span>
          </div>
        </div>
        <div className="sl-stat-card sl-stat-green">
          <div className="sl-stat-icon">
            <ShieldCheck size={20} />
          </div>
          <div className="sl-stat-body">
            <span className="sl-stat-val">{filteredStudents.length}</span>
            <span className="sl-stat-label">Showing</span>
          </div>
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <div style={{ flex: 1 }}>{error}</div>
          <button onClick={fetchStudents} className="retry-btn" style={{ margin: 0, padding: '0.2rem 0.6rem' }}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* ── Search & Filter Toolbar ── */}
      <div className="sl-toolbar card" style={{ padding: '0.9rem 1.1rem' }}>
        <div className="search-wrap">
          <Search size={15} className="search-icon" />
          <input
            id="search-students"
            type="text"
            className="search-input"
            placeholder="Search by name, roll no, student code, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={15} style={{ color: 'var(--text-muted)' }} />
          <select
            id="filter-class"
            className="filter-select"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
          >
            <option value="ALL">All Classes</option>
            {classOptions.map(cls => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>
        </div>

        {(searchTerm || selectedClass !== 'ALL') && (
          <button 
            className="btn btn-secondary"
            style={{ padding: '0.55rem 0.85rem', fontSize: '0.8rem' }}
            onClick={() => { setSearchTerm(''); setSelectedClass('ALL'); }}
          >
            <X size={14} /> Reset
          </button>
        )}

        <button 
          className="btn btn-secondary"
          style={{ padding: '0.55rem 0.85rem', fontSize: '0.8rem', marginLeft: 'auto' }}
          onClick={fetchStudents}
          title="Refresh student list"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* ── Content Area ── */}
      {loading ? (
        <div className="card">
          <div className="state-box">
            <div className="sl-loading-anim">
              <div className="sl-loading-ring" />
              <Users size={22} style={{ opacity: 0.5 }} />
            </div>
            <h3>Loading Student Records</h3>
            <p>Fetching real-time data from FastAPI and MySQL...</p>
          </div>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="card">
          <div className="state-box">
            <div className="sl-empty-icon">
              <Users size={36} />
            </div>
            {students.length === 0 ? (
              <>
                <h3>No Students Registered Yet</h3>
                <p>Get started by adding your first student profile to the database.</p>
                <Link to="/students/add" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
                  <UserPlus size={16} /> Add First Student
                </Link>
              </>
            ) : (
              <>
                <h3>No Matching Students Found</h3>
                <p>Try adjusting your search query or class filter.</p>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => { setSearchTerm(''); setSelectedClass('ALL'); }}
                  style={{ marginTop: '0.75rem' }}
                >
                  <X size={14} /> Clear Filters
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="sl-table-card card">
          <div className="sl-table-header">
            <span className="sl-table-title">
              <Users size={16} />
              All Students
            </span>
            <span className="sl-table-count">
              {filteredStudents.length} of {students.length} total
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student Code</th>
                  <th>Roll Number</th>
                  <th>Class</th>
                  <th>Branch</th>
                  <th>Contact</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(student => (
                  <tr key={student.id} id={`student-row-${student.id}`} className="sl-table-row">
                    <td>
                      <div className="td-student-info">
                        <div className="sl-avatar">
                          {getInitials(student.name)}
                        </div>
                        <div>
                          <div className="td-primary">{student.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            ID: #{student.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-blue">{student.student_code}</span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{student.roll_number}</td>
                    <td>
                      <span className="sl-class-badge">
                        {student.class_name}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{student.branch}</td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', fontSize: '0.8rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)' }}>
                          <Mail size={12} style={{ color: 'var(--text-muted)' }} /> {student.email}
                        </span>
                        {student.phone && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)' }}>
                            <Phone size={12} /> {student.phone}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="td-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          className="sl-action-btn sl-action-view"
                          title="View Student Details"
                          aria-label="View Details"
                          onClick={() => navigate(`/students/${student.id}`)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="sl-action-btn sl-action-edit"
                          title="Edit Student"
                          aria-label="Edit Student"
                          onClick={() => navigate(`/students/${student.id}/edit`)}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          className="sl-action-btn sl-action-delete"
                          title="Delete Student"
                          aria-label="Delete Student"
                          onClick={() => {
                            setStudentToDelete(student);
                            setDeleteError(null);
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {studentToDelete && (
        <div className="modal-overlay" onClick={() => !deleting && setStudentToDelete(null)}>
          <div className="modal-box sl-delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sl-modal-danger-icon">
              <Trash2 size={26} />
            </div>
            <h3 className="modal-title">Delete Student?</h3>
            <p className="modal-desc">
              This will permanently remove <strong style={{ color: 'var(--text-primary)' }}>{studentToDelete.name}</strong> ({studentToDelete.student_code}) and all their attendance records from the database.
            </p>

            {deleteError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={16} />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="modal-actions">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setStudentToDelete(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn btn-danger" 
                onClick={handleDeleteConfirm}
                disabled={deleting}
                id="btn-confirm-delete"
              >
                {deleting ? (
                  <>
                    <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }}></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <><Trash2 size={14} /><span>Delete Student</span></>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
