import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { 
  Edit3, 
  ArrowLeft, 
  AlertCircle, 
  CheckCircle2, 
  Save, 
  RefreshCw,
  Hash,
  User,
  Mail,
  Phone,
  School,
  GitBranch,
  GraduationCap,
  Sparkles,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { studentApi, classApi } from '../../services/api';

function FormField({ label, required, optional, error, children }) {
  return (
    <div className="sf-field">
      <label className="sf-label">
        {label}
        {required && <span className="sf-req">*</span>}
        {optional && <span className="sf-opt">(Optional)</span>}
      </label>
      {children}
      {error && (
        <div className="sf-field-error">
          <AlertCircle size={12} /> {error}
        </div>
      )}
    </div>
  );
}

export default function EditStudent() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    student_code: '',
    name: '',
    roll_number: '',
    class_name: '',
    branch: '',
    email: '',
    phone: '',
  });

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      setServerError(null);
      try {
        const [student, classList] = await Promise.all([
          studentApi.getById(id),
          classApi.getAll().catch(() => [])
        ]);
        setFormData({
          student_code: student.student_code || '',
          name: student.name || '',
          roll_number: student.roll_number || '',
          class_name: student.class_name || '',
          branch: student.branch || '',
          email: student.email || '',
          phone: student.phone || '',
        });
        setClasses(classList);
      } catch (err) {
        setServerError(err.detail || `Failed to fetch student with ID #${id}`);
      } finally {
        setLoading(false);
      }
    };
    loadInitialData();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
    if (serverError) setServerError(null);
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.student_code.trim()) newErrors.student_code = 'Student code is required';
    else if (formData.student_code.trim().length < 2) newErrors.student_code = 'At least 2 characters';
    if (!formData.name.trim()) newErrors.name = 'Full name is required';
    else if (formData.name.trim().length < 2) newErrors.name = 'At least 2 characters';
    if (!formData.roll_number.trim()) newErrors.roll_number = 'Roll number is required';
    if (!formData.class_name.trim()) newErrors.class_name = 'Class is required';
    if (!formData.branch.trim()) newErrors.branch = 'Branch is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) newErrors.email = 'Email address is required';
    else if (!emailRegex.test(formData.email.trim())) newErrors.email = 'Enter a valid email address';
    if (formData.phone && formData.phone.trim().length > 20) newErrors.phone = 'Phone number cannot exceed 20 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setServerError(null);
    setSuccessMsg(null);
    const payload = {
      student_code: formData.student_code.trim(),
      name: formData.name.trim(),
      roll_number: formData.roll_number.trim(),
      class_name: formData.class_name.trim(),
      branch: formData.branch.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim() || null,
    };
    try {
      const updated = await studentApi.update(id, payload);
      setSuccessMsg(`Student ${updated.name} updated successfully!`);
      setTimeout(() => navigate(`/students/${updated.id}`), 1200);
    } catch (err) {
      setServerError(err.detail || 'Failed to update student profile.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="state-box">
          <div className="sl-loading-anim">
            <div className="sl-loading-ring" />
            <Edit3 size={22} style={{ opacity: 0.5 }} />
          </div>
          <h3>Loading Student Profile</h3>
          <p>Retrieving student #{id} from MySQL database...</p>
        </div>
      </div>
    );
  }

  if (serverError && !formData.name) {
    return (
      <div className="card">
        <div className="state-box">
          <AlertCircle size={48} style={{ color: 'var(--danger)' }} />
          <h3>Error Loading Student</h3>
          <p>{serverError}</p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <Link to="/students" className="btn btn-secondary">
              <ArrowLeft size={16} /> Back to Directory
            </Link>
            <button onClick={() => window.location.reload()} className="btn btn-primary">
              <RefreshCw size={16} /> Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sf-page">
      {/* ── Premium Page Header ── */}
      <div className="sf-hero">
        <div>
          <div className="page-breadcrumb">
            <Link to="/">Dashboard</Link>
            <ChevronRight size={12} />
            <Link to="/students">Students</Link>
            <ChevronRight size={12} />
            <Link to={`/students/${id}`}>Student #{id}</Link>
            <ChevronRight size={12} />
            <span>Edit</span>
          </div>
          <div className="sf-hero-badge sf-hero-badge--edit">
            <Edit3 size={12} />
            Edit Mode
          </div>
          <h1 className="sf-hero-title">Edit Student Profile</h1>
          <p className="sf-hero-sub">
            Updating record for <strong style={{ color: 'var(--accent-cyan)' }}>{formData.name}</strong>
            {formData.student_code && <span style={{ color: 'var(--text-muted)' }}> · {formData.student_code}</span>}
          </p>
        </div>
        <Link to={`/students/${id}`} className="btn btn-secondary">
          <ArrowLeft size={16} />
          Cancel & Back
        </Link>
      </div>

      {/* ── Alerts ── */}
      {serverError && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{serverError}</span>
        </div>
      )}
      {successMsg && (
        <div className="alert alert-success" role="alert">
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* ── Form Card ── */}
      <div className="sf-form-card">
        <div className="sf-form-glow sf-glow-1" aria-hidden="true" />
        <div className="sf-form-glow sf-glow-2" aria-hidden="true" />

        <form onSubmit={handleSubmit} noValidate className="sf-form">
          {/* ── Section: Basic Info ── */}
          <div className="sf-section-header">
            <div className="sf-section-icon">
              <User size={16} />
            </div>
            <span>Basic Identification</span>
          </div>

          <div className="sf-grid">
            <FormField label="Student Code" required error={errors.student_code}>
              <div className="sf-input-wrap">
                <Hash size={15} className="sf-input-icon" />
                <input
                  id="student_code"
                  name="student_code"
                  type="text"
                  className={`sf-input ${errors.student_code ? 'sf-input--error' : ''}`}
                  value={formData.student_code}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </FormField>

            <FormField label="Full Name" required error={errors.name}>
              <div className="sf-input-wrap">
                <User size={15} className="sf-input-icon" />
                <input
                  id="name"
                  name="name"
                  type="text"
                  className={`sf-input ${errors.name ? 'sf-input--error' : ''}`}
                  value={formData.name}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </FormField>

            <FormField label="Roll Number" required error={errors.roll_number}>
              <div className="sf-input-wrap">
                <Hash size={15} className="sf-input-icon" />
                <input
                  id="roll_number"
                  name="roll_number"
                  type="text"
                  className={`sf-input ${errors.roll_number ? 'sf-input--error' : ''}`}
                  value={formData.roll_number}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </FormField>
          </div>

          {/* ── Section: Academic Info ── */}
          <div className="sf-section-header" style={{ marginTop: '1.75rem' }}>
            <div className="sf-section-icon sf-section-icon--purple">
              <GraduationCap size={16} />
            </div>
            <span>Academic Information</span>
          </div>

          <div className="sf-grid">
            <FormField label="Class / Section" required error={errors.class_name}>
              <div className="sf-input-wrap">
                <School size={15} className="sf-input-icon" />
                <input
                  id="class_name"
                  name="class_name"
                  type="text"
                  list="classes-datalist"
                  className={`sf-input ${errors.class_name ? 'sf-input--error' : ''}`}
                  value={formData.class_name}
                  onChange={handleChange}
                  disabled={submitting}
                />
                <datalist id="classes-datalist">
                  {classes.map(c => (
                    <option key={c.id} value={c.class_name}>{c.branch} - Sem {c.semester}</option>
                  ))}
                </datalist>
              </div>
            </FormField>

            <FormField label="Branch / Department" required error={errors.branch}>
              <div className="sf-input-wrap">
                <GitBranch size={15} className="sf-input-icon" />
                <input
                  id="branch"
                  name="branch"
                  type="text"
                  className={`sf-input ${errors.branch ? 'sf-input--error' : ''}`}
                  value={formData.branch}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </FormField>
          </div>

          {/* ── Section: Contact ── */}
          <div className="sf-section-header" style={{ marginTop: '1.75rem' }}>
            <div className="sf-section-icon sf-section-icon--cyan">
              <Mail size={16} />
            </div>
            <span>Contact Details</span>
          </div>

          <div className="sf-grid">
            <FormField label="Email Address" required error={errors.email}>
              <div className="sf-input-wrap">
                <Mail size={15} className="sf-input-icon" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  className={`sf-input ${errors.email ? 'sf-input--error' : ''}`}
                  value={formData.email}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </FormField>

            <FormField label="Phone Number" optional error={errors.phone}>
              <div className="sf-input-wrap">
                <Phone size={15} className="sf-input-icon" />
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  className={`sf-input ${errors.phone ? 'sf-input--error' : ''}`}
                  value={formData.phone}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </FormField>
          </div>

          {/* ── Actions ── */}
          <div className="sf-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate(`/students/${id}`)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              id="btn-update-student"
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Updating Changes...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
