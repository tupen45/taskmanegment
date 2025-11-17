import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { signupCustomer } from '../store/authSlice';
import { useNavigate, Link } from 'react-router-dom';

export default function CustomerSignup() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const auth = useSelector(s => s.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (auth.isAuthenticated && auth.user?.role === 'customer') {
      navigate('/customer'); // go to customer dashboard
    }
  }, [auth.isAuthenticated, auth.user?.role, navigate]);

  const submit = (e) => {
    e.preventDefault();
    dispatch(signupCustomer({ name, email, password }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md mx-4 bg-white p-8 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-6 text-center">Customer Sign Up</h2>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <input className="border p-3 rounded" placeholder="Full name" value={name} onChange={e=>setName(e.target.value)} />
          <input className="border p-3 rounded" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} />
          <input className="border p-3 rounded" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
          <button className="bg-indigo-500 hover:bg-indigo-600 text-white p-3 rounded">Create account</button>
          {auth.error && <div className="text-red-500 text-sm text-center">{auth.error}</div>}
          <p className="text-center text-sm">Already have an account? <Link to="/customer/login" className="text-indigo-600">Login</Link></p>
        </form>
      </div>
    </div>
  );
}
