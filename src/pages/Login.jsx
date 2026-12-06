import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScanFace, Eye, EyeOff, LogIn, AlertCircle, Loader2, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, isAuthenticated, loading, authError, clearError } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, navigate]);

  // Sync backend error into local error state
  useEffect(() => {
    if (authError) setLocalError(authError);
  }, [authError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    clearError();

    if (!email.trim()) return setLocalError('Please enter your email address.');
    if (!password) return setLocalError('Please enter your password.');

    const result = await login(email.trim(), password);
    if (result.success) {
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="login-page">
      {/* Animated background grid */}
      <div className="login-bg-grid" aria-hidden="true" />

      <div className="login-container">
        {/* Brand Header */}
        <div className="login-brand">
          <div className="login-brand-icon">
            <ScanFace size={36} />
          </div>
          <h1 className="login-brand-title">SmartFace Attend</h1>
          <p className="login-brand-sub">AI-Powered Attendance System</p>
        </div>

        {/* Card */}
        <div className="login-card">
          <div className="login-card-header">
            <ShieldCheck size={20} className="login-shield-icon" />
            <h2 className="login-card-title">Secure Login</h2>
          </div>

          {/* Error Banner */}
          {localError && (
            <div className="login-error-banner" role="alert">
              <AlertCircle size={16} />
              <span>{localError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            {/* Email */}
            <div className="login-field">
              <label htmlFor="login-email" className="login-label">
                Email Address
              </label>
              <div className="login-input-wrap">
                <User size={16} className="login-input-icon" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="your-email@example.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setLocalError(''); }}
                  className="login-input"
                  disabled={loading}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="login-field">
              <label htmlFor="login-password" className="login-label">
                Password
              </label>
              <div className="login-input-wrap">
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setLocalError(''); }}
                  className="login-input login-input--password"
                  disabled={loading}
                  required
                />
              </div>
            </div>

            {/* Submit */}
            <button
              id="login-submit-btn"
              type="submit"
              className="login-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="spin" />
                  Authenticating…
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  Login
                </>
              )}
            </button>
          </form>

        </div>

        {/* Roles Info */}
        <div className="login-roles">
          <div className="login-role-badge login-role-badge--admin">
            <ShieldCheck size={13} /> Admin
          </div>
          <div className="login-role-badge login-role-badge--teacher">
            <User size={13} /> Teacher
          </div>
        </div>
      </div>
    </div>
  );
}
