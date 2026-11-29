import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import SpendSignalLogo from './components/SpendSignalLogo';
import LandingPage from './pages/LandingPage';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const LoginErrorPage = lazy(() => import('./pages/LoginErrorPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));

function PageFallback() {
  return (
    <div
      className="max-w-[1400px] mx-auto px-4 sm:px-8 py-16 min-h-[80vh] text-center text-sm text-slate-300"
      role="status"
      aria-live="polite"
    >
      Loading workspace...
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen flex flex-col bg-[#090E1A] text-slate-100">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-md focus:bg-[#7E8EF7] focus:text-[#090E1A] focus:font-semibold focus:text-sm"
          >
            Skip to main content
          </a>

          <Navbar />

          <main id="main-content" className="flex-1 min-h-[calc(100vh-120px)]">
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/login-error" element={<LoginErrorPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>

          <footer className="border-t border-[#1A2540] bg-[#090E1A] py-6 px-4 sm:px-8">
            <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
              <SpendSignalLogo size="sm" uppercase={true} />
              <div>SpendSignal Credit Card Analytics · COP 4331 MERN Stack</div>
            </div>
          </footer>
        </div>
      </Router>
    </AuthProvider>
  );
}
