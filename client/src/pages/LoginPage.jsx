import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, Lock, Mail, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const { login, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const sessionExpired = queryParams.get('expired') === 'true';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(sessionExpired ? 'Your session has expired. Please log in again.' : '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      // Determine redirection path based on role
      switch (user.role) {
        case 'donor':
          navigate('/donor/dashboard');
          break;
        case 'recipient':
          navigate('/recipient/dashboard');
          break;
        case 'volunteer':
          navigate('/volunteer/dashboard');
          break;
        case 'admin':
          navigate('/admin/dashboard');
          break;
        default:
          navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  // Demo account quick-fill helper
  const fillDemo = (roleEmail) => {
    setEmail(roleEmail);
    setPassword('DemoPassword123!');
    setError('');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 font-bold mb-2 shadow-xs">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Welcome Back
          </h1>
          <p className="text-xs text-slate-500">
            Sign in to manage listings, track requests, and redeem rewards.
          </p>
        </div>

        {/* Demo Accounts Panel */}
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Quick Demo Accounts:
            </span>
            <span className="text-[10px] bg-emerald-200/80 px-2 py-0.5 rounded-full font-semibold">
              Click to autofill
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin@example.com')}
              className="px-2.5 py-1.5 bg-white hover:bg-emerald-100 border border-emerald-200 rounded-xl text-left transition-colors"
            >
              <p className="text-[11px] font-bold text-slate-800">Admin</p>
              <p className="text-[10px] text-slate-500 truncate">admin@example.com</p>
            </button>

            <button
              type="button"
              onClick={() => fillDemo('donor@example.com')}
              className="px-2.5 py-1.5 bg-white hover:bg-emerald-100 border border-emerald-200 rounded-xl text-left transition-colors"
            >
              <p className="text-[11px] font-bold text-slate-800">Donor</p>
              <p className="text-[10px] text-slate-500 truncate">donor@example.com</p>
            </button>

            <button
              type="button"
              onClick={() => fillDemo('recipient@example.com')}
              className="px-2.5 py-1.5 bg-white hover:bg-emerald-100 border border-emerald-200 rounded-xl text-left transition-colors"
            >
              <p className="text-[11px] font-bold text-slate-800">Recipient</p>
              <p className="text-[10px] text-slate-500 truncate">recipient@example.com</p>
            </button>

            <button
              type="button"
              onClick={() => fillDemo('volunteer@example.com')}
              className="px-2.5 py-1.5 bg-white hover:bg-emerald-100 border border-emerald-200 rounded-xl text-left transition-colors"
            >
              <p className="text-[11px] font-bold text-slate-800">Volunteer</p>
              <p className="text-[10px] text-slate-500 truncate">volunteer@example.com</p>
            </button>
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/90 shadow-sm">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-101 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-bold text-emerald-600 hover:underline">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
