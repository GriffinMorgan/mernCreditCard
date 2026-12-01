import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { verifyEmail } from '../services/api';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  // 'verifying' | 'success' | 'error'
  const [status, setStatus] = useState(token ? 'verifying' : 'error');
  const [message, setMessage] = useState(token ? '' : 'This page needs the link from your verification email.');

  // The token works once, and React StrictMode runs effects twice in development,
  // so remember that the request was already sent.
  const sent = useRef(false);

  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    verifyEmail({ token })
      .then(({ data }) => {
        setMessage(data?.message || 'Email verified. You can now sign in.');
        setStatus('success');
      })
      .catch((err) => {
        setMessage(err.message || 'Could not verify your email.');
        setStatus('error');
      });
  }, [token]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-12 sm:py-14 flex justify-center">
      <div className="w-full max-w-md panel p-6 sm:p-8 space-y-6">
        <h1 className="text-2xl font-bold text-white">Email verification</h1>

        {status === 'verifying' && (
          <p role="status" className="text-sm text-slate-300">Verifying your email address...</p>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <div role="status" className="p-3.5 rounded bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-300">
              {message}
            </div>
            <Link to="/login" className="btn-primary block w-full py-2.5 text-center">
              Sign in
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div role="alert" className="p-3.5 rounded bg-[#F85C70]/10 border border-[#F85C70]/40 text-xs text-slate-200">
              {message}
            </div>
            <p className="text-xs text-slate-400">
              Already verified?{' '}
              <Link to="/login" className="text-[#7E8EF7] hover:underline">Sign in</Link>. If you
              signed in and were told to verify, you can request a new link from the sign-in page.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
