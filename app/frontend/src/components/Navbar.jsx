import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import SpendSignalLogo from './SpendSignalLogo';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isLogin = location.pathname === '/login';
  const isDashboard = location.pathname.startsWith('/dashboard');

  return (
    <header className="sticky top-0 z-50 bg-[#090E1A] border-b border-[#1A2540]">
      <nav
        aria-label="Main navigation"
        className="max-w-[1400px] mx-auto px-4 sm:px-8 min-h-14 py-2 flex items-center justify-between gap-4"
      >
        {/* Left: Logo */}
        <div className="flex items-center gap-4 sm:gap-8">
          <Link to="/" aria-label="SpendSignal Home" className="rounded">
            <SpendSignalLogo
              size="md"
              uppercase={true}
              portalBadge={
                isDashboard
                  ? user?.role === 'company'
                    ? 'Company Portal'
                    : user?.role === 'admin'
                    ? 'Admin'
                    : 'Cardholder Workspace'
                  : isLogin
                  ? 'Authentication'
                  : 'Platform'
              }
            />
          </Link>
        </div>

        {/* Right: Session Actions */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-xs text-slate-300">
                Signed in as <strong className="text-white">@{user.username}</strong>
              </span>
              {!isDashboard && (
                <Link to="/dashboard" className="btn-primary text-xs py-2 px-3.5">
                  Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="btn-secondary text-xs py-2 px-3"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              {!isLogin ? (
                <>
                  <Link to="/login" className="btn-secondary text-xs py-2 px-3.5">
                    Sign in
                  </Link>
                  <Link
                    to="/login?mode=register"
                    className="btn-primary text-xs py-2 px-3.5"
                  >
                    Create account
                  </Link>
                </>
              ) : (
                <Link to="/" className="btn-secondary text-xs py-2 px-3.5">
                  ← Overview
                </Link>
              )}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
