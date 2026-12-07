import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Camera, 
  CameraOff, 
  Play, 
  Square, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Users, 
  UserX, 
  Clock, 
  Calendar, 
  RefreshCw, 
  BookOpen, 
  Layers, 
  Sparkles, 
  Activity,
  Scan,
  ShieldCheck,
  Search,
  Check,
  Mic,
  MicOff
} from 'lucide-react';
import { classApi, subjectApi, recognizeApi, attendanceApi } from '../services/api';
import RecognitionPopup from '../components/RecognitionPopup';
import voiceAssistant from '../services/speechService';

export default function LiveAttendance() {
  // ─── Academic Selection State ──────────────────────────────────────────────
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [loadingAcademic, setLoadingAcademic] = useState(true);

  // ─── Session & Camera State ────────────────────────────────────────────────
  const [isAttendanceActive, setIsAttendanceActive] = useState(false);
  const [cameraPermission, setCameraPermission] = useState('idle'); // 'idle' | 'granted' | 'denied'
  const [cameraError, setCameraError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);

  // ─── Real-Time Clock & Date ────────────────────────────────────────────────
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');

  // ─── Live Recognition Feedback HUD ─────────────────────────────────────────
  const [detectedFacesCount, setDetectedFacesCount] = useState(0);
  const [recognitionStatus, setRecognitionStatus] = useState({
    type: 'idle', // 'idle' | 'searching' | 'recognized' | 'already_marked' | 'unknown' | 'multiple'
    name: '',
    status: '',
    message: 'Attendance session stopped. Select Class & Subject, then click Start Attendance.',
    confidence: null,
  });

  // ─── Session Metrics ───────────────────────────────────────────────────────
  const [presentCount, setPresentCount] = useState(0);
  const [unknownCount, setUnknownCount] = useState(0);
  const [alreadyMarkedCount, setAlreadyMarkedCount] = useState(0);

  // ─── Real-Time Database Attendance Records ─────────────────────────────────
  const [todayRecords, setTodayRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [eventLogs, setEventLogs] = useState([]);

  // ─── Premium Recognition Popup & Voice Assistant ──────────────────────────
  // popupData: null | { type, name, rollNumber, confidence, statusLabel, key }
  const [popupData, setPopupData] = useState(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // Dedup: track student name, type, and timestamp of the last popup shown.
  // Suppresses duplicate/conflicting popups for the same student (e.g., 'already_marked' right after 'recognized')
  // and protects ongoing speech announcements.
  const lastPopupRef = useRef({ name: '', type: '', shownAt: 0 });
  const POPUP_COOLDOWN_MS = 5000; // 5 seconds display & speech safety window

  const toggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceAssistant.setEnabled(next);
  };

  const showPopup = (data) => {
    const now = Date.now();
    const last = lastPopupRef.current;
    const timeSinceLast = now - last.shownAt;

    // 1. If within cooldown:
    if (timeSinceLast < POPUP_COOLDOWN_MS) {
      // Same student (e.g. recognized followed by already_marked 1.2s later): suppress!
      if (data.name && last.name && data.name === last.name) {
        return;
      }
      // Repeated unknown face detection in front of camera: suppress!
      if (data.type === 'unknown' && last.type === 'unknown') {
        return;
      }
    }

    // 2. If voice assistant is currently speaking a sentence, protect it from being cut off
    if (data.type === 'unknown' && voiceAssistant.isSpeaking && voiceAssistant.isSpeaking()) {
  return;
}

    // Update tracking
    lastPopupRef.current = { name: data.name, type: data.type, shownAt: now };
    // Set new popup (key forces remount of the component)
    setPopupData({ key: now, ...data });

    // Voice Assistant announcement (synchronized with popup)
    if (voiceEnabled) {
      if (data.type === 'recognized') {
        voiceAssistant.announceFaceDetected(data.name);
      } else if (data.type === 'already_marked') {
        voiceAssistant.announceAlreadyMarked(data.name);
      } else if (data.type === 'unknown') {
        voiceAssistant.announceUnknownFace();
      }
    }
  };

  const dismissPopup = () => {
    setPopupData(null);
  };


  // ─── Refs ──────────────────────────────────────────────────────────────────
  const videoRef = useRef(null);
  const [facingMode, setFacingMode] = useState('user'); // 'user' = front, 'environment' = back
  const facingModeRef = useRef('user');
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionIntervalRef = useRef(null);
  const isProcessingFrameRef = useRef(false);

  // ─── Ticking Clock ─────────────────────────────────────────────────────────
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setCurrentDate(now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }));
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // ─── Load Academic Classes on Mount ────────────────────────────────────────
  useEffect(() => {
    const fetchClasses = async () => {
      setLoadingAcademic(true);
      try {
        const clsList = await classApi.getAll();
        setClasses(clsList);
        if (clsList.length > 0) {
          setSelectedClassId(clsList[0].id.toString());
        }
      } catch (err) {
        console.error('Failed to load classes:', err);
      } finally {
        setLoadingAcademic(false);
      }
    };
    fetchClasses();
  }, []);

  // ─── Load Subjects when Class Changes ──────────────────────────────────────
  useEffect(() => {
    const fetchSubjects = async () => {
      if (!selectedClassId) {
        setSubjects([]);
        setSelectedSubjectId('');
        return;
      }
      try {
        const subList = await subjectApi.getAll({ class_id: parseInt(selectedClassId, 10) });
        setSubjects(subList);
        if (subList.length > 0) {
          setSelectedSubjectId(subList[0].id.toString());
        } else {
          setSelectedSubjectId('');
        }
      } catch (err) {
        console.error('Failed to load subjects:', err);
        setSubjects([]);
      }
    };
    fetchSubjects();
  }, [selectedClassId]);

  // ─── Load Today's Attendance from Database ─────────────────────────────────
  const fetchTodayAttendance = useCallback(async () => {
    if (!selectedSubjectId) {
      setTodayRecords([]);
      setPresentCount(0);
      return;
    }
    setLoadingRecords(true);
    try {
      const data = await attendanceApi.getToday({ subject_id: parseInt(selectedSubjectId, 10) });
      if (data && Array.isArray(data.records)) {
        setTodayRecords(data.records);
        setPresentCount(data.present_count || data.records.length);
      }
    } catch (err) {
      console.error('Failed to load today attendance from DB:', err);
    } finally {
      setLoadingRecords(false);
    }
  }, [selectedSubjectId]);

  useEffect(() => {
    fetchTodayAttendance();
  }, [fetchTodayAttendance]);

  // ─── Helper: Append Activity Log Event ─────────────────────────────────────
  const addLogEvent = (text, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setEventLogs(prev => [
      { id: Date.now() + Math.random(), time: timestamp, text, type },
      ...prev.slice(0, 49) // Keep last 50 events
    ]);
  };

  // ─── Start Camera ──────────────────────────────────────────────────────────
  const startCamera = async (mode) => {
    setCameraError(null);
    const useMode = typeof mode === 'string' ? mode : facingModeRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: useMode,
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraPermission('granted');
      return true;
    } catch (err) {
      console.error('Camera initialization failed:', err);
      setCameraPermission('denied');
      setCameraError(err.message || 'Unable to access webcam. Please check browser permissions.');
      return false;
    }
  };

  // ─── Switch Front / Back Camera ───────────────────────────────────────────
  const switchCamera = async () => {
    const next = facingModeRef.current === 'user' ? 'environment' : 'user';
    facingModeRef.current = next;
    setFacingMode(next);
    // Agar camera chal raha hai to naye camera se dobara shuru karo
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      await startCamera(next);
    }
  };

  // ─── Stop Camera ───────────────────────────────────────────────────────────
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraPermission('idle');
  };

  // ─── Frame Capture & Recognition Loop ──────────────────────────────────────
  const processFrame = async () => {
    if (!videoRef.current || !canvasRef.current || isProcessingFrameRef.current) return;
    const video = videoRef.current;
    if (video.readyState !== video.HAVE_ENOUGH_DATA) return;

    isProcessingFrameRef.current = true;
    setIsScanning(true);

    try {
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageBase64 = canvas.toDataURL('image/jpeg', 0.85);

      // 1. Identify face against registered gallery
      const recResult = await recognizeApi.recognize(imageBase64);

      if (recResult.recognized && recResult.student_id) {
        setDetectedFacesCount(1);

        // 2. Automatically mark attendance via backend Attendance Engine
        const markResponse = await attendanceApi.mark({
          student_id: recResult.student_id,
          subject_id: parseInt(selectedSubjectId, 10),
          confidence: recResult.confidence,
        });

        const confPct = Math.round(recResult.confidence * 100);
        // Pull roll_number from the attendance record returned by the API
        const rollNumber = markResponse?.attendance?.roll_number || null;

        if (markResponse.already_marked) {
          setAlreadyMarkedCount(prev => prev + 1);
          setRecognitionStatus({
            type: 'already_marked',
            name: recResult.student_name,
            status: 'ALREADY MARKED',
            message: `${recResult.student_name} — ALREADY MARKED`,
            confidence: recResult.confidence,
          });
          // Trigger premium popup (guarded – won't interrupt an active popup)
          showPopup({
            type: 'already_marked',
            name: recResult.student_name,
            rollNumber,
            confidence: recResult.confidence,
            statusLabel: 'Already Marked',
          });
          addLogEvent(`${recResult.student_name} — ALREADY MARKED (Duplicate ignored)`, 'already_marked');
        } else {
          // Newly marked Present!
          setRecognitionStatus({
            type: 'recognized',
            name: recResult.student_name,
            status: 'PRESENT',
            message: `${recResult.student_name} — PRESENT (${confPct}%)`,
            confidence: recResult.confidence,
          });
          // Trigger premium popup (guarded)
          showPopup({
            type: 'recognized',
            name: recResult.student_name,
            rollNumber,
            confidence: recResult.confidence,
            statusLabel: 'Present',
          });
          addLogEvent(`${recResult.student_name} — PRESENT (${confPct}%)`, 'present');
          // Fetch updated attendance list from database
          fetchTodayAttendance();
        }
      } else {
        // Face was detected, but unknown / unregistered
        setDetectedFacesCount(1);
        setUnknownCount(prev => prev + 1);
        setRecognitionStatus({
          type: 'unknown',
          name: 'Unknown',
          status: 'NOT MARKED',
          message: 'Unknown — NOT MARKED',
          confidence: 0,
        });
        // Trigger premium popup for unknown (guarded)
        showPopup({
          type: 'unknown',
          name: 'Unknown Person',
          rollNumber: null,
          confidence: 0,
          statusLabel: 'Not Marked',
        });
        addLogEvent('Unknown face detected — NOT MARKED', 'unknown');
      }
    } catch (err) {
      if (err?.status === 422) {
        const detail = err.detail || '';
        if (detail.includes('Multiple faces')) {
          setDetectedFacesCount(2);
          setRecognitionStatus({
            type: 'multiple',
            name: 'Multiple Faces',
            status: 'NOT MARKED',
            message: 'Multiple faces in view — please face camera individually',
            confidence: null,
          });
        } else {
          setDetectedFacesCount(0);
          setRecognitionStatus({
            type: 'searching',
            name: '',
            status: '',
            message: 'Align face within camera viewfinder...',
            confidence: null,
          });
        }
      } else {
        console.warn('Frame recognition error:', err);
      }
    } finally {
      isProcessingFrameRef.current = false;
      setIsScanning(false);
    }
  };

  // ─── Start Attendance Workflow ─────────────────────────────────────────────
  const handleStartAttendance = async () => {
    if (!selectedClassId || !selectedSubjectId) {
      alert('Please select both Class and Subject before starting attendance.');
      return;
    }

    const camOk = await startCamera();
    if (!camOk) return;

    setIsAttendanceActive(true);
    setRecognitionStatus({
      type: 'searching',
      name: '',
      status: '',
      message: 'Looking for registered faces...',
      confidence: null,
    });

    const activeClassName = classes.find(c => c.id.toString() === selectedClassId)?.class_name || '';
    const activeSubjectName = subjects.find(s => s.id.toString() === selectedSubjectId)?.subject_name || '';
    addLogEvent(`Started Attendance Session for ${activeClassName} (${activeSubjectName})`, 'info');

    // Run recognition loop periodically (every 1200ms)
    recognitionIntervalRef.current = setInterval(processFrame, 1200);
  };

  // ─── Stop Attendance Workflow ──────────────────────────────────────────────
  const handleStopAttendance = () => {
    if (recognitionIntervalRef.current) {
      clearInterval(recognitionIntervalRef.current);
      recognitionIntervalRef.current = null;
    }
    stopCamera();
    setIsAttendanceActive(false);
    setIsScanning(false);
    setDetectedFacesCount(0);
    setRecognitionStatus({
      type: 'idle',
      name: '',
      status: '',
      message: 'Attendance session stopped.',
      confidence: null,
    });
    addLogEvent('Attendance session stopped', 'info');
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionIntervalRef.current) clearInterval(recognitionIntervalRef.current);
      stopCamera();
      voiceAssistant.cancel();
    };
  }, []);

  // Filtered attendance records based on search query
  const filteredRecords = todayRecords.filter(r => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.student_name?.toLowerCase().includes(q) ||
      r.roll_number?.toLowerCase().includes(q) ||
      r.student_code?.toLowerCase().includes(q)
    );
  });

  const selectedClass = classes.find(c => c.id.toString() === selectedClassId);
  const selectedSubject = subjects.find(s => s.id.toString() === selectedSubjectId);

  return (
    <div className="live-attendance-page">
      {/* ── Page Header & Real-Time Clock ── */}
      <div className="live-header">
        <div className="live-header-info">
          <div className="live-header-badge">
            <span className={`pulse-dot-indicator ${isAttendanceActive ? 'pulse-live' : 'pulse-idle'}`} />
            <span>{isAttendanceActive ? 'LIVE SESSION ACTIVE' : 'TERMINAL READY'}</span>
          </div>
          <h1 className="live-title">Live Attendance Dashboard</h1>
          <p className="live-subtitle">
            AI-driven biometric facial recognition and automated attendance recording
          </p>
        </div>

        {/* Header Right: Small Mic Toggle + Clock Card */}
        <div className="live-header-right">
          <button
            type="button"
            className={`live-mic-btn-small ${voiceEnabled ? 'mic-on' : 'mic-off'}`}
            onClick={toggleVoice}
            title={voiceEnabled ? "Voice Assistant: Active (Click to Mute Mic)" : "Voice Assistant: Muted (Click to Unmute)"}
            aria-label="Toggle Voice Assistant Mic"
          >
            {voiceEnabled ? (
              <>
                <Mic size={15} className="mic-icon-active" />
                <span className="mic-label">Voice ON</span>
              </>
            ) : (
              <>
                <MicOff size={15} className="mic-icon-muted" />
                <span className="mic-label">Muted</span>
              </>
            )}
          </button>

          {/* Live Date & Clock Widgets */}
          <div className="live-clock-card">
            <div className="clock-item">
              <Calendar size={18} className="clock-icon" />
              <span className="clock-date">{currentDate || 'Loading date...'}</span>
            </div>
            <div className="clock-divider" />
            <div className="clock-item">
              <Clock size={18} className="clock-icon" />
              <span className="clock-time">{currentTime || '--:--:--'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Step 1 & 2: Class & Subject Selector & Session Controls ── */}
      <div className="card session-config-card">
        <div className="config-grid">
          {/* Class Selector */}
          <div className="form-group">
            <label className="form-label" htmlFor="select-class">
              <Layers size={16} /> Academic Class
            </label>
            <select
              id="select-class"
              className="form-control"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              disabled={isAttendanceActive || loadingAcademic}
            >
              {classes.length === 0 ? (
                <option value="">No classes found</option>
              ) : (
                classes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.class_name} • {c.branch}{c.semester ? ` (Sem ${c.semester})` : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Subject Selector */}
          <div className="form-group">
            <label className="form-label" htmlFor="select-subject">
              <BookOpen size={16} /> Subject Curriculum
            </label>
            <select
              id="select-subject"
              className="form-control"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              disabled={isAttendanceActive || subjects.length === 0}
            >
              {subjects.length === 0 ? (
                <option value="">No subjects mapped to this class</option>
              ) : (
                subjects.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.subject_name} ({s.subject_code})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Action Buttons: Start / Stop Attendance */}
          <div className="form-group action-buttons-group">
            <label className="form-label">&nbsp;</label>
            {!isAttendanceActive ? (
              <button
                type="button"
                id="btn-start-attendance"
                className="btn btn-primary btn-start-attendance"
                onClick={handleStartAttendance}
                disabled={!selectedClassId || !selectedSubjectId}
              >
                <Play size={18} />
                <span>Start Attendance</span>
              </button>
            ) : (
              <button
                type="button"
                id="btn-stop-attendance"
                className="btn btn-danger btn-stop-attendance"
                onClick={handleStopAttendance}
              >
                <Square size={18} />
                <span>Stop Attendance</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Class & Subject Confirmation Bar */}
        {selectedClass && selectedSubject && (
          <div className="session-active-bar">
            <span className="session-pill">
              <span className="pill-dot" /> Class: <strong>{selectedClass.class_name}</strong> ({selectedClass.branch})
            </span>
            <span className="session-pill">
              <BookOpen size={14} /> Subject: <strong>{selectedSubject.subject_name}</strong> [{selectedSubject.subject_code}]
            </span>
            {isAttendanceActive && (
              <span className="session-pill pill-active">
                <Activity size={14} className="spin-slow" /> Face Recognition Engine Active
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Key Metrics Cards ── */}
      <div className="metrics-row">
        <div className="metric-card metric-present">
          <div className="metric-header">
            <span className="metric-title">Present Count</span>
            <div className="metric-icon-wrap icon-present">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="metric-value">{presentCount}</div>
          <div className="metric-hint">Marked in database for today</div>
        </div>

        <div className="metric-card metric-detected">
          <div className="metric-header">
            <span className="metric-title">Detected Faces</span>
            <div className="metric-icon-wrap icon-detected">
              <Scan size={20} />
            </div>
          </div>
          <div className="metric-value">{detectedFacesCount}</div>
          <div className="metric-hint">In current webcam frame</div>
        </div>

        <div className="metric-card metric-unknown">
          <div className="metric-header">
            <span className="metric-title">Unknown Faces</span>
            <div className="metric-icon-wrap icon-unknown">
              <UserX size={20} />
            </div>
          </div>
          <div className="metric-value">{unknownCount}</div>
          <div className="metric-hint">Not marked / Unregistered</div>
        </div>

        <div className="metric-card metric-marked">
          <div className="metric-header">
            <span className="metric-title">Already Marked</span>
            <div className="metric-icon-wrap icon-marked">
              <ShieldCheck size={20} />
            </div>
          </div>
          <div className="metric-value">{alreadyMarkedCount}</div>
          <div className="metric-hint">Duplicate attempts ignored</div>
        </div>
      </div>

      {/* ── Main Workspace: Camera Feed & Real-time Live Attendance List ── */}
      <div className="live-workspace-grid">
        {/* Left: Camera Viewfinder & HUD */}
        <div className="card camera-card">
          <div className="camera-card-header">
            <div className="camera-header-left">
              <Camera size={18} className="accent-icon" />
              <h3>Live Camera Feed</h3>
            </div>
            {isAttendanceActive && (
              <div className="camera-live-pill">
                <span className="live-blink" /> LIVE RECOGNITION
              </div>
            )}
          </div>

          <div className={`camera-viewport ${recognitionStatus.type}`}>
            {/* Native Video Feed */}
            <video
              ref={videoRef}
              id="attendance-webcam"
              className="webcam-video"
              style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
              autoPlay
              playsInline
              muted
            />

            {/* Front / Back camera switch */}
            <button
              type="button"
              id="btn-switch-camera"
              onClick={switchCamera}
              title="Front / Back camera badlo"
              style={{
                position: 'absolute', top: 10, right: 10, zIndex: 20,
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 12px', borderRadius: 999, border: 'none',
                background: 'rgba(0,0,0,0.6)', color: '#fff',
                fontSize: 13, cursor: 'pointer',
              }}
            >
              <RefreshCw size={15} />
              {facingMode === 'user' ? 'Front' : 'Back'}
            </button>

            {/* Hidden Canvas for JPEG frame capture */}
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Viewfinder Target Reticle / Corner Brackets */}
            {isAttendanceActive && (
              <div className="hud-overlay">
                <div className="corner-bracket bracket-tl" />
                <div className="corner-bracket bracket-tr" />
                <div className="corner-bracket bracket-bl" />
                <div className="corner-bracket bracket-br" />
                {isScanning && <div className="scanning-laser-line" />}
              </div>
            )}

            {/* Standby / Inactive Screen */}
            {!isAttendanceActive && (
              <div className="camera-standby-overlay">
                <div className="standby-icon">
                  <CameraOff size={42} />
                </div>
                <h4>Camera Inactive</h4>
                <p>
                  Select your Class and Subject above, then click{' '}
                  <strong>Start Attendance</strong> to begin live recognition.
                </p>
                {cameraError && (
                  <div className="alert-box alert-danger" style={{ marginTop: '1rem', maxWidth: '380px' }}>
                    <AlertCircle size={16} />
                    <span>{cameraError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Minimal animated face status indicator — only shows scan state */}
            {isAttendanceActive && (
              <div className={`face-status-indicator fsi-${recognitionStatus.type}`}>
                {recognitionStatus.type === 'searching' && (
                  <span className="fsi-dot fsi-dot--pulse" />
                )}
                {recognitionStatus.type === 'recognized' && (
                  <span className="fsi-check"><CheckCircle2 size={16} /></span>
                )}
                {recognitionStatus.type === 'already_marked' && (
                  <span className="fsi-check fsi-check--cyan"><ShieldCheck size={16} /></span>
                )}
                {recognitionStatus.type === 'unknown' && (
                  <span className="fsi-check fsi-check--danger"><AlertTriangle size={16} /></span>
                )}
                {recognitionStatus.type === 'multiple' && (
                  <span className="fsi-check fsi-check--warning"><Users size={16} /></span>
                )}
              </div>
            )}
          </div>

          {/* Quick HUD Guide Bar */}
          <div className="camera-footer-info">
            <div className="legend-item">
              <span className="dot dot-success" />
              <span>Recognized &rarr; Auto Present</span>
            </div>
            <div className="legend-item">
              <span className="dot dot-cyan" />
              <span>Duplicate &rarr; Ignored</span>
            </div>
            <div className="legend-item">
              <span className="dot dot-danger" />
              <span>Unknown &rarr; Not Marked</span>
            </div>
          </div>
        </div>

        {/* ── Premium Recognition Popup (outside camera area) ── */}
        {popupData && (
          <RecognitionPopup
            key={popupData.key}
            popup={popupData}
            onDismiss={dismissPopup}
          />
        )}


        {/* Right: Live Attendance List & Activity Log */}
        <div className="card attendance-list-card">
          <div className="list-card-header">
            <div className="list-header-title">
              <Users size={18} className="accent-icon" />
              <h3>Today's Attendance Register</h3>
              <span className="badge badge-count">{todayRecords.length} Present</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-icon-only"
              onClick={fetchTodayAttendance}
              title="Refresh Attendance List"
            >
              <RefreshCw size={15} className={loadingRecords ? 'spin-fast' : ''} />
            </button>
          </div>

          {/* Search / Filter Filter Input */}
          <div className="search-filter-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search by student name or roll number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="clear-search"
                onClick={() => setSearchQuery('')}
              >
                &times;
              </button>
            )}
          </div>

          {/* Real-time Records Table */}
          <div className="table-responsive attendance-table-container">
            {loadingRecords && todayRecords.length === 0 ? (
              <div className="table-loading-state">
                <div className="spinner" />
                <span>Loading today's attendance records...</span>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="empty-attendance-state">
                <Users size={40} className="empty-icon" />
                <h4>No Attendance Recorded Yet</h4>
                <p>
                  {searchQuery 
                    ? `No students matching "${searchQuery}"`
                    : 'Start attendance session and look into the camera to automatically record attendance.'}
                </p>
              </div>
            ) : (
              <table className="table attendance-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll Number</th>
                    <th>Time</th>
                    <th>Confidence</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((item) => (
                    <tr key={item.id} className="attendance-row">
                      <td className="student-cell">
                        <div className="student-avatar-small">
                          {item.student_name ? item.student_name.slice(0, 2).toUpperCase() : 'ST'}
                        </div>
                        <div className="student-names-wrap">
                          <span className="student-full-name">{item.student_name || 'Student'}</span>
                          <span className="student-code-sub">{item.student_code}</span>
                        </div>
                      </td>
                      <td className="roll-cell">{item.roll_number || 'N/A'}</td>
                      <td className="time-cell">
                        <Clock size={13} />
                        <span>{item.time || 'N/A'}</span>
                      </td>
                      <td className="confidence-cell">
                        {item.confidence ? (
                          <span className="conf-badge">
                            {Math.round(item.confidence * 100)}%
                          </span>
                        ) : (
                          <span className="text-muted">&mdash;</span>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-success status-present-pill">
                          <Check size={12} /> PRESENT
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Live Activity Feed Log */}
          <div className="live-activity-feed">
            <div className="feed-header">
              <Activity size={14} className="accent-icon" />
              <span>Real-Time Recognition Feed</span>
            </div>
            <div className="feed-list">
              {eventLogs.length === 0 ? (
                <div className="feed-empty">Live detection and marking events will appear here.</div>
              ) : (
                eventLogs.map((log) => (
                  <div key={log.id} className={`feed-item feed-${log.type}`}>
                    <span className="feed-time">{log.time}</span>
                    <span className="feed-text">{log.text}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
