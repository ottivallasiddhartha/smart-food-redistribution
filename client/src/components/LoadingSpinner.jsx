import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ message = 'Loading...', size = 'default' }) {
  const sizeClasses = {
    small: 'w-4 h-4',
    default: 'w-8 h-8',
    large: 'w-12 h-12',
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center text-slate-500">
      <Loader2 className={`animate-spin text-emerald-600 mb-3 ${sizeClasses[size] || sizeClasses.default}`} />
      {message && <p className="text-xs font-medium">{message}</p>}
    </div>
  );
}
