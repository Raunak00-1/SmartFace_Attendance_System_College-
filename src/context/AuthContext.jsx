/**
 * SmartFace Attend - Authentication Context
 * Provides global auth state: user profile, token, login/logout.
 * Token stored in localStorage for persistence across refreshes.
 */
import { API_URL } from '../config';
import { sleep } from '../services/wake';
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const AuthContext = createContext(null);

const TOKEN_KEY = 'smartface_token';
const USER_KEY = 'smartface_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem(USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  const isAuthenticated = !!token && !!user;
  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setAuthError(null);
    try {
      // Server so raha ho to kuch baar dobara koshish karo (Render free plan)
      let res;
      let data;
      const MAX_TRIES = 6;
      for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
        try {
          res = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          });
          const text = await res.text();
          try {
            data = JSON.parse(text);
          } catch {
            throw new Error('Server abhi jaag raha hai');
          }
          if (res.status >= 502 && res.status <= 504) throw new Error('Server abhi jaag raha hai');
          break;
        } catch (e) {
          if (attempt === MAX_TRIES) throw e;
          setAuthError(`Server jaag raha hai, 1 minute tak lag sakta hai... (koshish ${attempt}/${MAX_TRIES - 1})`);
          await sleep(10000);
        }
      }
      setAuthError(null);

      if (!res.ok) {
        const msg = typeof data?.detail === 'string'
          ? data.detail
          : 'Login failed. Check your credentials.';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      localStorage.setItem(TOKEN_KEY, data.access_token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      setToken(data.access_token);
      setUser(data.user);
      return { success: true, user: data.user };
    } catch (err) {
      const msg = 'Cannot connect to server. Is the backend running?';
      setAuthError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    // Notify backend (best-effort)
    if (token) {
      try {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network errors on logout
      }
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, [token]);

  const clearError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated,
        isAdmin,
        isTeacher,
        loading,
        authError,
        login,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
