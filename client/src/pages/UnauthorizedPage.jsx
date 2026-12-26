import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldX, ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { getDashboardPath } = useAuth();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 text-center">
      <div className="max-w-md w-full space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
          <ShieldX className="w-8 h-8" />
        </div>

        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          Access Restricted (403)
        </h1>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          You do not have the required role privileges to access this administrative or protected section of the platform.
        </p>

        <div className="pt-4 flex items-center justify-center gap-3">
          <Link
            to={getDashboardPath()}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
          >
            Go to My Dashboard
          </Link>
          <Link
            to="/"
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
          >
            <Home className="w-4 h-4" /> Home
          </Link>
        </div>
      </div>
    </div>
  );
}
