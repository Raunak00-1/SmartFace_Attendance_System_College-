import { API_URL } from '../config';
import { sleep } from './wake';
const BASE_URL = API_URL;

// ─── Auth Token Helper ────────────────────────────────────────────────────────
function getAuthHeaders() {
  const token = localStorage.getItem('smartface_token');
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

// ─── Generic request helper ───────────────────────────────────────────────────
async function request(method, path, body = null) {
  const opts = {
    method,
    headers: getAuthHeaders(),
  };
  if (body) opts.body = JSON.stringify(body);

  let res;
  // GET requests: server so raha ho to kuch baar dobara koshish karo
  const tries = method === 'GET' ? 4 : 1;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      res = await fetch(`${BASE_URL}${path}`, opts);
      if (res.status >= 502 && res.status <= 504 && attempt < tries) {
        await sleep(8000);
        continue;
      }
      break;
    } catch (netErr) {
      if (attempt < tries) {
        await sleep(8000);
        continue;
      }
      throw {
        status: 0,
        detail: `Cannot connect to the server (${BASE_URL}). Internet check karo, ya 1 minute ruk ke dobara koshish karo (server so raha ho sakta hai).`,
        isNetworkError: true,
      };
    }
  }

  // Handle 401 Unauthorized — clear stale token and redirect to login if not already there
  if (res.status === 401) {
    localStorage.removeItem('smartface_token');
    localStorage.removeItem('smartface_user');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    throw { status: 401, detail: 'Session expired. Please login again.' };
  }

  let data = null;
  const rawText = await res.text();
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    data = { detail: rawText || `Server returned status ${res.status}` };
  }

  if (!res.ok) {
    // Surface FastAPI validation/conflict error detail to caller
    const message = typeof data?.detail === 'string'
      ? data.detail
      : Array.isArray(data?.detail)
        ? data.detail.map(d => d.msg || `${d.loc?.join('.')}: ${d.msg}`).join(', ')
        : (data?.message || `Request failed with status ${res.status}`);
    throw { status: res.status, detail: message };
  }
  return data;
}

// ─── Health ───────────────────────────────────────────────────────────────────
export const checkBackendHealth = () => request('GET', '/api/health');
export const checkDbHealth = () => request('GET', '/api/health/db');

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  /** Get current user profile from backend. */
  me: () => request('GET', '/api/auth/me'),

  /** Admin: list all user accounts. */
  listUsers: () => request('GET', '/api/auth/users'),

  /** Admin: create a new user. */
  createUser: (data) => request('POST', '/api/auth/users', data),

  /** Deactivate a user account. */
  deactivateUser: (userId) => request('DELETE', `/api/auth/users/${userId}`),

  /** Change own password. */
  changePassword: (data) => request('POST', '/api/auth/change-password', data),
};

// ─── Students ─────────────────────────────────────────────────────────────────
export const studentApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.skip !== undefined) qs.set('skip', params.skip);
    if (params.limit !== undefined) qs.set('limit', params.limit);
    if (params.class_name) qs.set('class_name', params.class_name);
    if (params.branch) qs.set('branch', params.branch);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request('GET', `/api/students${query}`);
  },
  getById: (id) => request('GET', `/api/students/${id}`),
  create: (data) => request('POST', '/api/students', data),
  update: (id, data) => request('PUT', `/api/students/${id}`, data),
  delete: (id) => request('DELETE', `/api/students/${id}`),
};

// ─── Classes ──────────────────────────────────────────────────────────────────
export const classApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.skip !== undefined) qs.set('skip', params.skip);
    if (params.limit !== undefined) qs.set('limit', params.limit);
    if (params.branch) qs.set('branch', params.branch);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request('GET', `/api/classes${query}`);
  },
  getById: (id) => request('GET', `/api/classes/${id}`),
};

// ─── Subjects ─────────────────────────────────────────────────────────────────
export const subjectApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.skip !== undefined) qs.set('skip', params.skip);
    if (params.limit !== undefined) qs.set('limit', params.limit);
    if (params.class_id !== undefined && params.class_id !== null) qs.set('class_id', params.class_id);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request('GET', `/api/subjects${query}`);
  },
  getById: (id) => request('GET', `/api/subjects/${id}`),
};


// ─── Face Recognition & Biometrics ───────────────────────────────────────────
export const faceApi = {
  /** Validate single frame and detect face count. */
  detect: (image_base64) =>
    request('POST', '/api/face/detect', { image_base64 }),

  /** Detect all faces in a frame (bounding boxes). */
  detectAll: (image_base64) =>
    request('POST', '/api/face/detect-all', { image_base64 }),

  /** Single face identification. */
  recognize: (image_base64) =>
    request('POST', '/api/face/recognize', { image_base64 }),

  /** Batch face identification. */
  recognizeBatch: (faces) =>
    request('POST', '/api/face/recognize-batch', { faces }),

  /** Get face registration status for a student. */
  getStatus: (studentId) =>
    request('GET', `/api/face/status/${studentId}`),

  /** Register face biometric samples for a student. */
  register: (studentId, data) =>
    request('POST', `/api/face/register/${studentId}`, data),

  /** Delete face biometric samples for a student. */
  deleteFace: (studentId) =>
    request('DELETE', `/api/face/${studentId}`),

  /** Active recognition threshold config. */
  getConfig: () =>
    request('GET', '/api/face/recognition-config'),
};

// Backward-compatible alias
export const recognizeApi = faceApi;

// ─── Attendance Engine ────────────────────────────────────────────────────────
export const attendanceApi = {

  /**
   * Mark attendance for a recognized student.
   * Prevents duplicates and enforces recognition thresholds on backend.
   * @param {{ student_id?: number, subject_id: number, confidence?: number, date?: string, time?: string, status?: string, image_base64?: string }} data
   */
  mark: (data) => request('POST', '/api/attendance/mark', data),

  /**
   * Fetch attendance records, optionally filtered by subject, class, student, status, date, or across all dates.
   * @param {{ subject_id?: number, class_id?: number, student_id?: number, status?: string, date?: string, start_date?: string, end_date?: string, all_dates?: boolean }} params
   */
  getToday: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.subject_id !== undefined && params.subject_id !== null) qs.set('subject_id', params.subject_id);
    if (params.class_id !== undefined && params.class_id !== null) qs.set('class_id', params.class_id);
    if (params.student_id !== undefined && params.student_id !== null) qs.set('student_id', params.student_id);
    if (params.status) qs.set('status', params.status);
    if (params.all_dates) qs.set('all_dates', 'true');
    if (params.date) qs.set('date', params.date);
    if (params.start_date) qs.set('start_date', params.start_date);
    if (params.end_date) qs.set('end_date', params.end_date);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request('GET', `/api/attendance/today${query}`);
  },

  /**
   * Manually record attendance for a student.
   * @param {{ student_id: number, subject_id: number, date: string, time?: string, status?: string, confidence?: number }} data
   */
  createManual: (data) => request('POST', '/api/attendance/manual', data),

  /**
   * Update an existing attendance record (status, date, time, subject).
   * @param {number} id
   * @param {{ status?: string, date?: string, time?: string, subject_id?: number }} data
   */
  update: (id, data) => request('PUT', `/api/attendance/${id}`, data),

  /**
   * Delete an attendance record permanently.
   * @param {number} id
   */
  delete: (id) => request('DELETE', `/api/attendance/${id}`),

  /**
   * Fetch attendance history and statistics for a specific student.
   * @param {number} studentId
   * @param {{ subject_id?: number, start_date?: string, end_date?: string, limit?: number }} params
   */
  getByStudent: (studentId, params = {}) => {
    const qs = new URLSearchParams();
    if (params.subject_id !== undefined && params.subject_id !== null) qs.set('subject_id', params.subject_id);
    if (params.start_date) qs.set('start_date', params.start_date);
    if (params.end_date) qs.set('end_date', params.end_date);
    if (params.limit !== undefined) qs.set('limit', params.limit);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request('GET', `/api/attendance/student/${studentId}${query}`);
  },
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardApi = {
  /** Fetch all real-time dashboard statistics from the backend. */
  getStats: () => request('GET', '/api/dashboard/stats'),
};

