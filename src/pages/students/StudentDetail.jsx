import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Mail,
  Phone,
  Calendar,
  GraduationCap,
  Hash,
  GitBranch,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Camera,
  ScanFace,
  Clock,
  ShieldCheck,
  Check,
  X,
  Upload,
  Layers,
  History
} from 'lucide-react';
import { studentApi, faceApi, attendanceApi } from '../../services/api';

export default function StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Biometric status
  const [faceStatus, setFaceStatus] = useState(null);
  const [loadingFace, setLoadingFace] = useState(false);

  // Attendance history
  const [attendanceData, setAttendanceData] = useState(null);
  const [loadingAttendance, setLoadingAttendance] = useState(false);

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Face Registration Modal State
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [capturedSamples, setCapturedSamples] = useState([]);
  const [currentAngle, setCurrentAngle] = useState('center');
  const [isRegistering, setIsRegistering] = useState(false);
  const [regError, setRegError] = useState(null);
  const [regSuccess, setRegSuccess] = useState(null);
  const [deletingFace, setDeletingFace] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const fetchStudent = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await studentApi.getById(id);
      setStudent(data);
    } catch (err) {
      setError(err.detail || `Failed to fetch student profile #${id}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchFaceStatus = async () => {
    setLoadingFace(true);
    try {
      const data = await faceApi.getStatus(id);
      setFaceStatus(data);
    } catch (err) {
      console.warn('Face status check note:', err);
    } finally {
      setLoadingFace(false);
    }
  };

  const fetchAttendanceHistory = async () => {
    setLoadingAttendance(true);
    try {
      const data = await attendanceApi.getByStudent(id);
      setAttendanceData(data);
    } catch (err) {
      console.warn('Attendance history note:', err);
    } finally {
      setLoadingAttendance(false);
    }
  };

  useEffect(() => {
    fetchStudent();
    fetchFaceStatus();
    fetchAttendanceHistory();
  }, [id]);

  // ─── Auto-start camera when Face Modal opens ────────────────────────────────
  useEffect(() => {
    if (showFaceModal) {
      // Small timeout ensures the modal's <video> element is mounted in DOM
      const t = setTimeout(() => startCamera(), 100);
      return () => clearTimeout(t);
    } else {
      stopCamera();
    }
  }, [showFaceModal]);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await studentApi.delete(id);
      navigate('/students', { replace: true });
    } catch (err) {
      setDeleteError(err.detail || 'Failed to delete student.');
      setDeleting(false);
    }
  };

  // ─── Camera Handling for Face Registration ──────────────────────────────────
  const [facingMode, setFacingMode] = useState('user'); // 'user' = front, 'environment' = back
  const facingModeRef = useRef('user');

  const switchCamera = async () => {
    const next = facingModeRef.current === 'user' ? 'environment' : 'user';
    facingModeRef.current = next;
    setFacingMode(next);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      await startCamera(next);
    }
  };

  const startCamera = async (mode) => {
    setCameraError(null);
    const useMode = typeof mode === 'string' ? mode : facingModeRef.current;
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraError('Webcam access requires a secure (HTTPS or localhost) context in a supported browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 480 }, height: { ideal: 480 }, facingMode: useMode },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError(err.message || 'Unable to access camera. Check device permissions.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const captureSample = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 320;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const b64 = canvas.toDataURL('image/jpeg', 0.9);

    // Validate face detected
    try {
      const det = await faceApi.detect(b64);
      if (!det.face_detected) {
        setRegError(det.message || 'No face detected in capture frame. Please align face.');
        return;
      }
      setRegError(null);
      const newSamples = [...capturedSamples, { image_base64: b64, angle_label: currentAngle }];
      setCapturedSamples(newSamples);

      // Cycle next angle suggestion
      if (currentAngle === 'center') setCurrentAngle('left');
      else if (currentAngle === 'left') setCurrentAngle('right');
      else setCurrentAngle('smile');
    } catch (err) {
      setRegError(err?.detail || 'Validation failed on capture frame.');
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const b64 = ev.target?.result;
      if (typeof b64 === 'string') {
        try {
          const det = await faceApi.detect(b64);
          if (!det.face_detected) {
            setRegError(det.message || 'Uploaded image does not contain a single clear face.');
            return;
          }
          setRegError(null);
          setCapturedSamples(prev => [...prev, { image_base64: b64, angle_label: `Upload #${prev.length + 1}` }]);
        } catch (err) {
          setRegError(err?.detail || 'Validation failed on uploaded photo.');
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const submitFaceRegistration = async () => {
    if (capturedSamples.length === 0) {
      setRegError('Please capture or upload at least one face photo.');
      return;
    }
    setIsRegistering(true);
    setRegError(null);
    setRegSuccess(null);
    try {
      const res = await faceApi.register(id, {
        samples: capturedSamples,
        replace_existing: true,
      });
      setRegSuccess(res.message || 'Face biometrics registered successfully!');
      stopCamera();
      fetchFaceStatus();
      setTimeout(() => {
        setShowFaceModal(false);
        setCapturedSamples([]);
        setRegSuccess(null);
      }, 1500);
    } catch (err) {
      setRegError(err?.detail || 'Failed to register face biometrics.');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleDeleteFace = async () => {
    if (!window.confirm(`Clear registered face biometrics for ${student.name}?`)) return;
    setDeletingFace(true);
    try {
      await faceApi.deleteFace(id);
      fetchFaceStatus();
    } catch (err) {
      alert(err?.detail || 'Failed to delete face embeddings.');
    } finally {
      setDeletingFace(false);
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

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="state-box">
          <div className="spinner"></div>
          <h3>Loading Student Details</h3>
          <p>Retrieving student record #{id} from database...</p>
        </div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="card">
        <div className="state-box">
          <AlertCircle size={48} style={{ color: 'var(--danger)' }} />
          <h3>Student Not Found</h3>
          <p>{error || 'The requested student record could not be found.'}</p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <Link to="/students" className="btn btn-secondary">
              <ArrowLeft size={16} /> Back to Directory
            </Link>
            <button onClick={fetchStudent} className="btn btn-primary">
              <RefreshCw size={16} /> Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const attendanceRecords = attendanceData?.records || [];
  const presentCount = attendanceData?.present_count || 0;
  const totalClasses = attendanceData?.total_records || 0;
  const attendanceRate = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

  return (
    <div className="student-detail-container">
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-breadcrumb">
            <Link to="/">Dashboard</Link>
            <span>/</span>
            <Link to="/students">Students</Link>
            <span>/</span>
            <span>{student.name}</span>
          </div>
          <h1>Student Details</h1>
          <p>Complete academic, biometric, and attendance profile for {student.name}.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/students" className="btn btn-secondary">
            <ArrowLeft size={16} />
            <span>Back</span>
          </Link>
          <Link to={`/students/${student.id}/edit`} className="btn btn-primary" id="btn-edit-detail">
            <Edit3 size={16} />
            <span>Edit Profile</span>
          </Link>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setShowDeleteModal(true)}
            id="btn-delete-detail"
          >
            <Trash2 size={16} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Main Profile Header Card */}
      <div className="detail-header-card">
        <div className="detail-avatar">
          {getInitials(student.name)}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h2 className="detail-title">{student.name}</h2>
            <span className="badge badge-blue">{student.student_code}</span>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.08)', color: 'var(--text-secondary)' }}>
              Roll: {student.roll_number}
            </span>
          </div>
          <div className="detail-sub">
            {student.branch} &bull; Class {student.class_name} &bull; Student ID #{student.id}
          </div>
        </div>

        {/* Biometric Quick Status */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.4rem' }}>
          {faceStatus?.is_registered ? (
            <span className="badge badge-success" style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}>
              <ShieldCheck size={14} style={{ marginRight: '0.3rem' }} />
              Face Registered ({faceStatus.embedding_count} samples)
            </span>
          ) : (
            <span className="badge badge-warning" style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}>
              <AlertCircle size={14} style={{ marginRight: '0.3rem' }} />
              Face Not Registered
            </span>
          )}
          <button
            type="button"
            className="btn btn-primary"
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
            onClick={() => {
              setShowFaceModal(true);
              setCapturedSamples([]);
              setRegError(null);
              setRegSuccess(null);
            }}
            id="btn-open-face-registration"
          >
            <Camera size={14} />
            <span>{faceStatus?.is_registered ? 'Update Face' : 'Register Face'}</span>
          </button>
        </div>
      </div>

      {/* 2-Column Grid: Profile Details + Biometrics & Attendance Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>

        {/* Academic & Contact Info Card */}
        <div className="card">
          <div className="card-body">
            <div className="section-divider">Academic Information</div>
            <div className="detail-grid">
              <div className="detail-field">
                <span className="detail-label">Student Code</span>
                <span className="detail-value">{student.student_code}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Roll Number</span>
                <span className="detail-value">{student.roll_number}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Class / Section</span>
                <span className="detail-value">{student.class_name}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Branch / Department</span>
                <span className="detail-value">{student.branch}</span>
              </div>
            </div>

            <div className="section-divider" style={{ marginTop: '1.25rem' }}>Contact Information</div>
            <div className="detail-grid">
              <div className="detail-field">
                <span className="detail-label">Email Address</span>
                <span className="detail-value">
                  <a href={`mailto:${student.email}`} style={{ color: 'var(--accent)', textDecoration: 'none' }}>
                    {student.email}
                  </a>
                </span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Phone Number</span>
                <span className="detail-value">{student.phone || 'Not provided'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Biometrics & Attendance Overview Card */}
        <div className="card">
          <div className="card-body">
            <div className="section-divider">Biometric Profile</div>
            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                    {faceStatus?.is_registered ? 'Biometric Face Model Active' : 'No Biometrics Enrolled'}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    {faceStatus?.is_registered
                      ? `${faceStatus.embedding_count} multi-angle 128-d embeddings stored in database.`
                      : 'Enroll face samples to enable automated AI attendance.'}
                  </div>
                </div>
                {faceStatus?.is_registered && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', color: 'var(--danger)' }}
                    onClick={handleDeleteFace}
                    disabled={deletingFace}
                  >
                    <Trash2 size={13} /> Clear
                  </button>
                )}
              </div>
            </div>

            <div className="section-divider">Attendance Summary</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginTop: '0.5rem' }}>
              <div style={{ background: 'rgba(99,102,241,0.08)', padding: '0.85rem', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent)' }}>{totalClasses}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Sessions</div>
              </div>
              <div style={{ background: 'rgba(16,185,129,0.08)', padding: '0.85rem', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--success)' }}>{presentCount}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Present</div>
              </div>
              <div style={{ background: 'rgba(6,182,212,0.08)', padding: '0.85rem', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#06b6d4' }}>{attendanceRate}%</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Attendance Rate</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance History Table Card */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <History size={18} style={{ color: 'var(--accent)' }} />
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Attendance History Log</h3>
            <span className="badge badge-blue">{attendanceRecords.length} records</span>
          </div>
          <button onClick={fetchAttendanceHistory} className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        {loadingAttendance ? (
          <div className="state-box" style={{ padding: '2rem' }}>
            <div className="spinner"></div>
            <p>Loading attendance history...</p>
          </div>
        ) : attendanceRecords.length === 0 ? (
          <div className="state-box" style={{ padding: '2rem' }}>
            <Clock size={36} style={{ opacity: 0.3 }} />
            <h4>No Attendance Records Found</h4>
            <p>No attendance has been logged for this student yet.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Subject</th>
                  <th>Confidence</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendanceRecords.map(rec => (
                  <tr key={rec.id}>
                    <td>{formatDate(rec.date)}</td>
                    <td>{rec.time || 'N/A'}</td>
                    <td>
                      <strong>{rec.subject_name || 'Subject'}</strong>
                      {rec.subject_code && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginLeft: '0.4rem' }}>({rec.subject_code})</span>}
                    </td>
                    <td>
                      {rec.confidence ? (
                        <span className="badge badge-blue">{Math.round(rec.confidence * 100)}%</span>
                      ) : '—'}
                    </td>
                    <td>
                      <span className="badge badge-success">
                        <Check size={12} style={{ marginRight: '0.2rem' }} /> {rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Face Registration Modal */}
      {showFaceModal && (
        <div className="modal-overlay" onClick={() => !isRegistering && (stopCamera(), setShowFaceModal(false))}>
          <div className="modal-box" style={{ maxWidth: '580px' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ScanFace size={22} style={{ color: 'var(--accent)' }} />
                <h3 className="modal-title" style={{ margin: 0 }}>Enroll Face Biometrics: {student.name}</h3>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => { stopCamera(); setShowFaceModal(false); }}
                disabled={isRegistering}
              >
                <X size={18} />
              </button>
            </div>

            {/* Error / Success Alerts */}
            {regError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={16} /> <span>{regError}</span>
              </div>
            )}
            {regSuccess && (
              <div className="alert alert-success" style={{ marginBottom: '1rem' }}>
                <CheckCircle2 size={16} /> <span>{regSuccess}</span>
              </div>
            )}

            {/* Camera Viewfinder */}
            <div style={{ position: 'relative', width: '100%', height: '280px', background: '#0f172a', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <canvas ref={canvasRef} style={{ display: 'none' }} />

              {!cameraActive && (
                <div style={{ position: 'absolute', textAlign: 'center', color: 'var(--text-muted)', padding: '1rem' }}>
                  <Camera size={36} style={{ marginBottom: '0.5rem' }} />
                  <p>{cameraError || 'Camera inactive.'}</p>
                  <button type="button" className="btn btn-primary" onClick={startCamera}>
                    Enable Camera
                  </button>
                </div>
              )}
            </div>

            {/* Capture controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Angle:</span>
                <span className="badge badge-blue" style={{ textTransform: 'uppercase' }}>{currentAngle}</span>
                <button type="button" className="btn btn-secondary" onClick={switchCamera} style={{ marginLeft: '0.5rem' }}>
                  {facingMode === 'user' ? 'Front' : 'Back'} camera ↻
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={captureSample}
                  disabled={!cameraActive || isRegistering}
                  id="btn-capture-sample"
                >
                  <Camera size={15} /> Capture Sample
                </button>
                <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                  <Upload size={15} /> Upload Photo
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
                </label>
              </div>
            </div>

            {/* Captured Samples Thumbnails */}
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                Captured Samples ({capturedSamples.length} of recommended 3-5):
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', minHeight: '64px' }}>
                {capturedSamples.map((s, idx) => (
                  <div key={idx} style={{ position: 'relative', width: '60px', height: '60px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <img src={s.image_base64} alt={s.angle_label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button
                      type="button"
                      style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.7)', border: 'none', color: '#fff', borderRadius: '50%', width: 16, height: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      onClick={() => setCapturedSamples(prev => prev.filter((_, i) => i !== idx))}
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="modal-actions" style={{ marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { stopCamera(); setShowFaceModal(false); }}
                disabled={isRegistering}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={submitFaceRegistration}
                disabled={capturedSamples.length === 0 || isRegistering}
                id="btn-save-biometrics"
              >
                {isRegistering ? (
                  <>
                    <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                    <span>Processing Biometrics...</span>
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    <span>Save {capturedSamples.length} Biometric Sample(s)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => !deleting && setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon">
              <Trash2 size={24} />
            </div>
            <h3 className="modal-title">Confirm Student Deletion</h3>
            <p className="modal-desc">
              Are you sure you want to permanently delete <strong>{student.name}</strong> ({student.student_code})?
              All database records, biometric face models, and attendance logs associated with this student will be removed.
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
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                id="btn-confirm-delete-detail"
                type="button"
                className="btn btn-danger"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }}></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Student</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
