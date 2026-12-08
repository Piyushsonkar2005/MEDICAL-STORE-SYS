import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [previewToken, setPreviewToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.resetTokenPreview) setPreviewToken(data.resetTokenPreview);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md card-surface p-8">
        <h1 className="text-2xl font-bold text-slate-900">Forgot Password</h1>
        <p className="text-sm text-slate-500 mt-1 mb-6">
          Enter your registered email to receive a password reset link.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="input-field"
          />
          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        {previewToken && (
          <div className="mt-4 rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-slate-700">
            <p className="font-semibold text-[#0877C9] mb-1">Dev Mode Reset Link:</p>
            <Link to={`/reset-password?token=${previewToken}`} className="underline break-all">
              Click here to reset password now
            </Link>
          </div>
        )}

        <div className="mt-6 text-center text-sm">
          <Link to="/login" className="text-[#0877C9] font-medium hover:underline">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
