import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginWithCredentials } from '../store/authSlice';
import { useNavigate } from 'react-router-dom';

const BASE_URL = 'http://localhost:3000';

async function apiGet(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const auth = useSelector((state) => state.auth);

const [mode, setMode] = useState('admin');

  // Admin creds
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Employee selector
  const [employees, setEmployees] = useState([]);
  const [empLoading, setEmpLoading] = useState(false);
  const [empErr, setEmpErr] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');

  useEffect(() => {
    if (auth.isAuthenticated) {
      // Send each role to its home
      if (auth.user?.role === 'employee') navigate('/employee');
      else navigate('/');
    }
  }, [auth.isAuthenticated, auth.user?.role, navigate]);

  useEffect(() => {
    if (mode === 'employee') {
      let ignore = false;
      (async () => {
        try {
          setEmpLoading(true);
          setEmpErr('');
          const list = await apiGet('/employees'); // [{id, name, destination, ...}]
          if (!ignore) setEmployees(list);
        } catch (e) {
          if (!ignore) setEmpErr(e?.message || 'Failed to load employees');
        } finally {
          if (!ignore) setEmpLoading(false);
        }
      })();
      return () => { ignore = true; };
    }
  }, [mode]);

  const submitAdmin = (e) => {
    e.preventDefault();
    dispatch(loginWithCredentials({ username, password }));
  };

  const submitEmployee = async (e) => {
    e.preventDefault();
    if (!selectedEmpId) {
      alert('Please select your name');
      return;
    }
    // Minimal “no password” login: set auth with role=employee.
    // If your authSlice doesn’t have this, add a simple reducer:
    //   loginEmployee: (state, action) => { state.isAuthenticated=true; state.user=action.payload; }
    dispatch({
      type: 'auth/loginEmployee',
      payload: {
        role: 'employee',
        employeeId: Number(selectedEmpId),
        // attach some display info to show in header if you like
        name: employees.find((e) => e.id === Number(selectedEmpId))?.name || 'Employee',
      },
    });
    // navigation is handled by the useEffect when isAuthenticated flips true
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-100 to-gray-50">
      <div className="w-full max-w-md mx-4 bg-white p-8 rounded-lg shadow-lg">
        {/* Tabs */}
        <div className="flex mb-6 rounded-lg overflow-hidden border">
          <button
            className={`flex-1 py-2 text-sm font-semibold ${mode === 'admin' ? 'bg-indigo-600 text-white' : 'bg-white'}`}
            onClick={() => setMode('admin')}
          >
            Admin
          </button>
          <button
            className={`flex-1 py-2 text-sm font-semibold ${mode === 'employee' ? 'bg-indigo-600 text-white' : 'bg-white'}`}
            onClick={() => setMode('employee')}
          >
            Employee
          </button>
        </div>

        {mode === 'admin' ? (
          <>
            <h2 className="text-2xl font-bold mb-6 text-center">Admin Login</h2>
            <form onSubmit={submitAdmin} className="flex flex-col gap-4">
              <input
                className="border p-3 rounded focus:outline-none focus:ring-2 focus:ring-indigo-400"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
              <input
                className="border p-3 rounded focus:outline-none focus:ring-2 focus:ring-indigo-400"
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="submit"
                className="bg-indigo-500 hover:bg-indigo-600 transition-colors text-white p-3 rounded"
              >
                Sign in
              </button>
              {auth.error && <div className="text-red-500 text-sm text-center">{auth.error}</div>}
              <div className="text-sm text-gray-600 text-center">
                Use username: <b>user</b> and password: <b>password</b>
              </div>
            </form>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold mb-6 text-center">Employee Login</h2>
            <form onSubmit={submitEmployee} className="flex flex-col gap-4">
              <select
                className="border p-3 rounded focus:outline-none focus:ring-2 focus:ring-indigo-400"
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
              >
                <option value="">Select your name</option>
                {empLoading && <option disabled>Loading employees…</option>}
                {empErr && <option disabled>Error loading employees</option>}
                {!empLoading && !empErr && employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} {e.destination ? `— ${e.destination}` : ''}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="bg-indigo-500 hover:bg-indigo-600 transition-colors text-white p-3 rounded"
                disabled={empLoading || !!empErr}
              >
                Continue
              </button>

              {/* No password info */}
              <div className="text-xs text-gray-500 text-center">
                No password required. This logs you into a limited employee page.
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default Login;
