import React from 'react';

const statusStyles = {
  AVAILABLE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REQUESTED: 'bg-amber-100 text-amber-800 border-amber-200',
  APPROVED: 'bg-blue-100 text-blue-800 border-blue-200',
  RESERVED: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  SCHEDULED: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  PICKUP_PENDING: 'bg-purple-100 text-purple-800 border-purple-200',
  COLLECTED: 'bg-teal-100 text-teal-800 border-teal-200',
  COMPLETED: 'bg-green-100 text-green-800 border-green-200',
  EXPIRED: 'bg-slate-100 text-slate-700 border-slate-300',
  CANCELLED: 'bg-rose-100 text-rose-800 border-rose-200',
  PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  REJECTED: 'bg-red-100 text-red-800 border-red-200',
  AWARDED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REVERSED: 'bg-rose-100 text-rose-800 border-rose-200',
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  suspended: 'bg-rose-100 text-rose-800 border-rose-200',
};

export default function StatusBadge({ status, className = '' }) {
  const normalized = status ? status.toString().toUpperCase() : 'UNKNOWN';
  const style = statusStyles[status] || statusStyles[normalized] || 'bg-gray-100 text-gray-800 border-gray-200';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-75"></span>
      {status}
    </span>
  );
}
