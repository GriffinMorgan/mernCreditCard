import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword, validatePasswordRules } from '../services/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  const check = validatePasswordRules(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!check.valid) {
      setError(check.error);
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await resetPassword({ token, password });
      setDone(true);
    } catch (err) {
      setError(err.message || 'Could not reset your password.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-12 sm:py-14 flex justify-center">
        <div className="w-full max-w-md panel p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-bold text-white">Reset link missing</h1>
          <p className="text-sm text-slate-300">
            This page needs the link from your reset email.{' '}
            <Link to="/forgot-password" className="text-[#7E8EF7] hover:underline">
              Request a new link
            </Link>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-12 sm:py-14 flex justify-center">
      <div className="w-full max-w-md panel p-6 sm:p-8 space-y-6">
        <div className="border-b border-[#1E2B48] pb-5">
          <h1 className="text-2xl font-bold text-white">Choose a new password</h1>
          <p className="text-xs text-slate-400 mt-1">Reset links work once and expire after a short time.</p>
        </div>

        {done ? (
          <div className="space-y-4">
            <div role="status" className="p-3.5 rounded bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-300">
              Your password has been updated.
            </div>
            <Link to="/login" className="btn-primary block w-full py-2.5 text-center">
              Sign in
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div role="alert" className="p-3.5 rounded bg-[#F85C70]/10 border border-[#F85C70]/40 text-xs text-slate-200 space-y-1">
                <div>{error}</div>
                <Link to="/forgot-password" className="text-[#7E8EF7] hover:underline">
                  Request a new reset link
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="new-password" className="text-xs font-medium text-slate-300">
                    New password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="text-[11px] text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars + 1 special character"
                  className="field-input font-mono"
                />
                <div className="mt-2 p-2.5 rounded bg-[#0B1120] border border-[#1E2B48] space-y-1 text-[11px]">
                  <div className={check.minLengthOk ? 'text-emerald-400' : 'text-slate-400'}>
                    {check.minLengthOk ? '✓' : '○'} At least 8 characters long
                  </div>
                  <div className={check.hasSpecialChar ? 'text-emerald-400' : 'text-slate-400'}>
                    {check.hasSpecialChar ? '✓' : '○'} Contains at least one special character
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="field-input font-mono"
                />
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? 'Updating...' : 'Update password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
