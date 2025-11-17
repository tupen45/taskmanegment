// authSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// ======= Config =======
const BASE_URL = 'http://localhost:3000';

// ======= Tiny helpers (optional persistence) =======
const persistKey = 'auth_state_v1';
function saveAuth(state) {
  try { localStorage.setItem(persistKey, JSON.stringify({
    isAuthenticated: state.isAuthenticated,
    user: state.user,
    token: state.token || null,
  })); } catch {}
}
function loadAuth() {
  try {
    const raw = localStorage.getItem(persistKey);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return null;
    return {
      isAuthenticated: !!p.isAuthenticated,
      user: p.user || null,
      token: p.token || null,
      error: null,
    };
  } catch { return null; }
}
function clearAuth() { try { localStorage.removeItem(persistKey); } catch {} }

// ======= Admin login (existing) =======
export const loginWithCredentials = createAsyncThunk(
  'auth/loginWithCredentials',
  async ({ username, password }) => {
    // your current admin auth logic (demo)
    if (username === 'user' && password === 'password') {
      return { role: 'admin', name: 'Admin', username: 'user' };
    }
    throw new Error('Invalid credentials');
  }
);

// ======= Customer auth (API-backed) =======
export const signupCustomer = createAsyncThunk(
  'auth/signupCustomer',
  async ({ name, email, password }) => {
    const r = await fetch(`${BASE_URL}/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error || 'Signup failed');
    // { user: {id,name,email,created_at}, token }
    return data;
  }
);

export const loginCustomer = createAsyncThunk(
  'auth/loginCustomer',
  async ({ email, password }) => {
    const r = await fetch(`${BASE_URL}/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error || 'Login failed');
    return data;
  }
);

// ======= Slice =======
const initial = loadAuth() || {
  isAuthenticated: false,
  user: null,      // { role: 'admin'|'employee'|'customer', ... }
  token: null,     // string | null (for customer JWT)
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initial,
  reducers: {
    // Employee login (no password)
    loginEmployee: (state, action) => {
      state.isAuthenticated = true;
      state.user = {
        role: 'employee',
        employeeId: action.payload.employeeId,
        name: action.payload.name,
      };
      state.token = null;
      state.error = null;
      saveAuth(state);
    },
    // Optional: set admin directly (if you need)
    loginAdminDirect: (state, action) => {
      state.isAuthenticated = true;
      state.user = { role: 'admin', ...action.payload }; // {name, username}
      state.token = null;
      state.error = null;
      saveAuth(state);
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
      state.error = null;
      clearAuth();
    },
  },
  extraReducers: (builder) => {
    builder
      // Admin (existing)
      .addCase(loginWithCredentials.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.user = { role: 'admin', ...action.payload };
        state.token = null;
        state.error = null;
        saveAuth(state);
      })
      .addCase(loginWithCredentials.rejected, (state, action) => {
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.error = action.error.message || 'Login failed';
        clearAuth();
      })

      // Customer signup
      .addCase(signupCustomer.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.user = { role: 'customer', ...action.payload.user };
        state.token = action.payload.token || null;
        state.error = null;
        saveAuth(state);
      })
      .addCase(signupCustomer.rejected, (state, action) => {
        state.error = action.error.message || 'Signup failed';
      })

      // Customer login
      .addCase(loginCustomer.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.user = { role: 'customer', ...action.payload.user };
        state.token = action.payload.token || null;
        state.error = null;
        saveAuth(state);
      })
      .addCase(loginCustomer.rejected, (state, action) => {
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.error = action.error.message || 'Login failed';
        clearAuth();
      });
  },
});

export const { loginEmployee, loginAdminDirect, logout } = authSlice.actions;
export default authSlice.reducer;
