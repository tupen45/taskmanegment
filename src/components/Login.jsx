import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginWithCredentials, loginEmployee } from '../store/authSlice';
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
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [employees, setEmployees] = useState([]);
  const [empLoading, setEmpLoading] = useState(false);
  const [empErr, setEmpErr] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');

  useEffect(() => {
    if (auth.isAuthenticated) {
      const role = auth.user?.role;
      if (role === 'employee') navigate('/employeedashboard');
      else if (role === 'customer') navigate('/customer');
      else navigate('/');
    }
  }, [auth.isAuthenticated, auth.user?.role, navigate]);

  useEffect(() => {
    if (mode !== 'employee') return;
    let ignore = false;

    (async () => {
      try {
        setEmpLoading(true);
        setEmpErr('');
        const list = await apiGet('/employees');
        if (!ignore) setEmployees(list);
      } catch (e) {
        if (!ignore) setEmpErr(e?.message || 'Failed to load employees');
      } finally {
        if (!ignore) setEmpLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [mode]);

  const submitAdmin = (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    dispatch(loginWithCredentials({ username, password }));
  };

  const submitEmployee = (e) => {
    e.preventDefault();
    if (!selectedEmpId) {
      alert('Please select your name');
      return;
    }
    const emp = employees.find((x) => x.id === Number(selectedEmpId));
    dispatch(
      loginEmployee({
        employeeId: Number(selectedEmpId),
        name: emp?.name || 'Employee',
      })
    );
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-indigo-200 via-white to-indigo-100 overflow-hidden">

      {/* --- Beautiful SVG Background Shapes --- */}
      <svg className="absolute top-0 left-0 w-full opacity-40" height="100%" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20%" cy="10%" r="200" fill="#c7d2fe" />
        <circle cx="80%" cy="20%" r="250" fill="#e0e7ff" />
        <circle cx="90%" cy="80%" r="220" fill="#c4b5fd" />
        <circle cx="10%" cy="70%" r="180" fill="#ddd6fe" />
      </svg>

      {/* --- Glassmorphism Card --- */}
      <div className="relative w-full max-w-xl mx-4 p-8 rounded-2xl backdrop-blur-xl bg-white/60 shadow-2xl border border-white/40">

        {/* Tabs */}
        <div className="flex mb-6 rounded-lg overflow-hidden border border-indigo-200">
          <button
            className={`flex-1 py-3 text-sm font-semibold transition ${
              mode === 'admin'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-indigo-700'
            }`}
            onClick={() => setMode('admin')}
            type="button"
          >
            Admin
          </button>

          <button
            className={`flex-1 py-3 text-sm font-semibold transition ${
              mode === 'employee'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-indigo-700'
            }`}
            onClick={() => setMode('employee')}
            type="button"
          >
            Employee
          </button>
        </div>

        {/* Admin Login */}
        {mode === 'admin' ? (
          <>
            <h2 className="text-3xl font-bold mb-6 text-center text-indigo-700">Admin Login</h2>

            <form onSubmit={submitAdmin} className="flex flex-col gap-4 w-full">
              <input
                className="border p-4 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-indigo-400"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />

              <input
                className="border p-4 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-indigo-400"
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />

              <button
                type="submit"
                className="w-full py-4 bg-indigo-500 hover:bg-indigo-700 transition text-white rounded-lg text-lg font-semibold shadow"
              >
                Sign In
              </button>

              {auth.error && (
                <div className="text-red-500 text-sm text-center">{auth.error}</div>
              )}

              <div className="text-sm text-gray-600 text-center mt-1">
                Username: <b>user</b> &nbsp; Password: <b>password</b>
              </div>
            </form>
          </>
        ) : (
          <>
            {/* Employee Login */}
            <h2 className="text-3xl font-bold mb-6 text-center text-indigo-700">Employee Login</h2>

            <form onSubmit={submitEmployee} className="flex flex-col gap-4 w-full">

              <select
                className="border p-4 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-indigo-400"
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
              >
                <option value="">Select your name</option>
                {empLoading && <option>Loading employees…</option>}
                {empErr && <option>Error loading employees</option>}
                {!empLoading &&
                  !empErr &&
                  employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} {e.destination ? `— ${e.destination}` : ''}
                    </option>
                  ))}
              </select>

              <button
                type="submit"
                className="w-full py-4 bg-indigo-500 hover:bg-indigo-700 transition text-white rounded-lg text-lg font-semibold shadow"
                disabled={empLoading || !!empErr || !selectedEmpId}
              >
                Continue
              </button>

              <p className="text-xs text-gray-500 text-center">No password required.</p>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default Login;
