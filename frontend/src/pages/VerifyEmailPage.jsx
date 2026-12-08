import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }
    api
      .post('/auth/verify-email', { token })
      .then(({ data }) => {
        setStatus('success');
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification failed.');
      });
  }, [params]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="card-surface p-8 max-w-md w-full text-center">
        <h1 className="text-xl font-bold text-slate-900 mb-2">
          {status === 'success' ? 'Email Verified' : status === 'error' ? 'Verification Error' : 'Verifying...'}
        </h1>
        <p className="text-sm text-slate-600 mb-6">{message}</p>
        <Link to="/login" className="btn-primary">
          Continue to Login
        </Link>
      </div>
    </div>
  );
}
