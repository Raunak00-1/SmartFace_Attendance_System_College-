import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  UserPlus, 
  ArrowLeft, 
  AlertCircle, 
  CheckCircle2, 
  Hash, 
  User, 
  BookOpen, 
  GitBranch, 
  Mail, 
  Phone,
  Sparkles,
  ChevronRight,
  School,
  GraduationCap,
  Loader2
} from 'lucide-react';
import { studentApi, classApi } from '../../services/api';

// Field component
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

export default function AddStudent() {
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
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    const loadClasses = async () => {
      try {
        const data = await classApi.getAll();
        setClasses(data);
      } catch (err) {
        // non-blocking
      }
    };
    loadClasses();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
    if (serverError) setServerError(null);
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.student_code.trim()) newErrors.student_code = 'Student code is required';
    else if (formData.student_code.trim().length < 2) newErrors.student_code = 'Student code must be at least 2 characters';
    if (!formData.name.trim()) newErrors.name = 'Full name is required';
    else if (formData.name.trim().length < 2) newErrors.name = 'Full name must be at least 2 characters';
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
      const created = await studentApi.create(payload);
      setSuccessMsg(`Student ${created.name} registered successfully!`);
      setTimeout(() => navigate(`/students/${created.id}`), 1400);
    } catch (err) {
      setServerError(err.detail || 'Failed to register student. Please check input values.');
    } finally {
      setSubmitting(false);
    }
  };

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
            <span>Add Student</span>
          </div>
          <div className="sf-hero-badge">
            <Sparkles size={13} />
            New Registration
          </div>
          <h1 className="sf-hero-title">Add New Student</h1>
          <p className="sf-hero-sub">Register a new student profile into the biometric attendance system.</p>
        </div>
        <Link to="/students" className="btn btn-secondary">
          <ArrowLeft size={16} />
          Back to Students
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
        {/* Card glow accents */}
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
                  placeholder="e.g. STU101"
                  value={formData.student_code}
                  onChange={handleChange}
                  disabled={submitting}
                  autoFocus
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
                  placeholder="e.g. Alex Johnson"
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
                  placeholder="e.g. CS2024-001"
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
                  placeholder="e.g. CS-A or select"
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
                  placeholder="e.g. Computer Science"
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
                  placeholder="e.g. alex.j@university.edu"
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
                  placeholder="e.g. +1 555-0199"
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
              onClick={() => navigate('/students')}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              id="btn-submit-student"
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Saving Student...</span>
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  <span>Save Student Record</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
