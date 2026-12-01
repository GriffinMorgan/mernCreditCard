import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const { data } = await requestPasswordReset({ email: email.trim() });
      setMessage(data?.message || 'If an account exists for that email, a reset link has been sent.');
    } catch (err) {
      setError(err.message || 'Could not send the reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-12 sm:py-14 flex justify-center">
      <div className="w-full max-w-md panel p-6 sm:p-8 space-y-6">
        <div className="border-b border-[#1E2B48] pb-5">
          <h1 className="text-2xl font-bold text-white">Reset your password</h1>
          <p className="text-xs text-slate-400 mt-1">
            Enter the email address on your account and we will send you a reset link.
          </p>
        </div>

        {message && (
          <div role="status" className="p-3.5 rounded bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-300">
            {message}
          </div>
        )}
        {error && (
          <div role="alert" className="p-3.5 rounded bg-[#F85C70]/10 border border-[#F85C70]/40 text-xs text-slate-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="field-input"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? 'Sending...' : 'Send reset link'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#1E2B48] text-center text-xs text-slate-400">
          <Link to="/login" className="text-[#7E8EF7] hover:underline font-medium">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
