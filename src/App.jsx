// App.jsx
import { Route, Routes, Navigate } from 'react-router-dom';
import './index.css';
import AddTask from './components/AddTask';
import Sidebar from './components/Sidebar';
import AllTasks from './components/AllTasks';
import CompleteTask from './components/CompleteTask';
import InProgressTask from './components/InProgressTask';
import Dashboard from './components/Dashboard';
import PendingTask from './components/PendingTask';
import Deployed from './components/Deployed';
import Deferred from './components/Deferred';
import EmployeeDashboard from './components/employeedashbord';
import Employee from './components/Employee';
import './App.css';
import Login from './components/Login';
import { useSelector } from 'react-redux';

// --- Customer screens (create these if you haven't) ---
import CustomerLogin from './components/CustomerLogin';
import CustomerSignup from './components/CustomerSignup';
import CustomerDashboard from './components/CustomerDashboard';
import Splash from './components/Splash';
import { useState, useEffect } from 'react';

const App = () => {
  const [showSplash, setShowSplash] = useState(true);
  useEffect(() => {
    // show splash for 1200ms, then fade
    const id = setTimeout(() => setShowSplash(false), 1200);
    return () => clearTimeout(id);
  }, []);

  const auth = useSelector(state => state.auth);
  const isAuthenticated = !!auth?.isAuthenticated;
  const role = auth?.user?.role || 'guest'; // 'admin' | 'employee' | 'customer' | 'guest'
  const employeeId = auth?.user?.employeeId || null;

  // ---- Guards ----
  const AdminOnly = ({ children }) => {
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    if (role === 'employee') return <Navigate to="/employeedashboard" replace />;
    if (role === 'customer') return <Navigate to="/customer" replace />;
    return children; // admin
  };

  const EmployeeOnly = ({ children }) => {
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    if (role !== 'employee') return <Navigate to="/" replace />;
    if (!employeeId) return <Navigate to="/login" replace />; // must have employee id
    return children;
  };

  const CustomerOnly = ({ children }) => {
    if (!isAuthenticated) return <Navigate to="/customer/login" replace />;
    if (role !== 'customer') return <Navigate to="/" replace />;
    return children;
  };

  return (
    <div className="flex min-h-screen">

      {/* Sidebar only for admins */}
      {isAuthenticated && role === 'admin' && <Sidebar />}

      {/* Main content area (take remaining width) */}
      <div className="flex-1 relative">

        {/* Splash sits above everything while visible */}
        <Splash visible={showSplash} text="Welcome — loading..." />

        {/* App content is rendered underneath; while splash visible it is faded and non-interactive */}
        <div className={`${showSplash ? 'pointer-events-none opacity-0' : 'opacity-100'} transition-opacity duration-300`}>
          <Routes>
            {/* Public (admin login) */}
            <Route path="/login" element={<Login />} />

            {/* Customer auth */}
            <Route path="/customer/login" element={<CustomerLogin />} />
            <Route path="/customer/signup" element={<CustomerSignup />} />
            <Route path="/customer" element={<CustomerOnly><CustomerDashboard /></CustomerOnly>} />

            {/* Admin routes */}
            <Route path="/" element={<AdminOnly><Dashboard /></AdminOnly>} />
            <Route path="/statsTask" element={<AdminOnly><Dashboard /></AdminOnly>} />
            <Route path="/addTask" element={<AdminOnly><AddTask /></AdminOnly>} />
            <Route path="/completeTask" element={<AdminOnly><CompleteTask /></AdminOnly>} />
            <Route path="/pendingTask" element={<AdminOnly><PendingTask /></AdminOnly>} />
            <Route path="/deployedTask" element={<AdminOnly><Deployed /></AdminOnly>} />
            <Route path="/deferredTask" element={<AdminOnly><Deferred /></AdminOnly>} />
            <Route path="/inProgressTask" element={<AdminOnly><InProgressTask /></AdminOnly>} />
            <Route path="/allTask" element={<AdminOnly><AllTasks /></AdminOnly>} />
            <Route path="/Employee" element={<AdminOnly><Employee /></AdminOnly>} />

            {/* Employee: single limited page */}
            <Route
              path="/employeedashboard"
              element={
                <EmployeeOnly>
                  <EmployeeDashboard />
                </EmployeeOnly>
              }
            />

            {/* Fallback */}
            <Route
              path="*"
              element={
                isAuthenticated
                  ? role === 'employee'
                    ? <Navigate to="/employeedashboard" replace />
                    : role === 'customer'
                      ? <Navigate to="/customer" replace />
                      : <Navigate to="/" replace />
                  : <Navigate to="/login" replace />
              }
            />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default App;
