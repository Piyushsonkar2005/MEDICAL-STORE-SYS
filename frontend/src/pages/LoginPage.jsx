import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiLock, FiMail, FiShield } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await login(email, password);
      toast.success(`Welcome back, ${data.user.name}!`);
      if (from) navigate(from, { replace: true });
      else if (data.user.role === 'ADMIN') navigate('/admin', { replace: true });
      else navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'ADMIN') {
      setEmail('admin@medcare.in');
      setPassword('Admin@MedCare2026');
    } else {
      setEmail('priya@example.com');
      setPassword('Customer@123');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md card-surface p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F4FD] text-[#0877C9] flex items-center justify-center mx-auto mb-3 font-bold text-2xl">
            +
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Sign in to MedCare</h1>
          <p className="text-sm text-slate-500 mt-1">
            Access your pharmacy orders, prescriptions, or store admin panel
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <FiMail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-[#0877C9] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <FiLock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Quick-fill seeded test accounts */}
        <div className="mt-6 rounded-xl bg-[#F5F8FC] border border-slate-200 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-2">
            <FiShield className="w-3.5 h-3.5 text-[#0877C9]" />
            <span>Quick Fill Seeded Accounts (Testing)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('CUSTOMER')}
              className="btn-secondary py-1.5 px-2.5 text-xs"
            >
              Customer Demo
            </button>
            <button
              type="button"
              onClick={() => fillDemo('ADMIN')}
              className="btn-secondary py-1.5 px-2.5 text-xs"
            >
              Admin Demo
            </button>
          </div>
        </div>

        <p className="text-center text-sm text-slate-600 mt-6">
          New to MedCare?{' '}
          <Link to="/register" className="font-semibold text-[#0877C9] hover:underline">
            Create Customer Account
          </Link>
        </p>
      </div>
    </div>
  );
}
