import React, { useState, useEffect } from 'react';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { History, CheckCircle2, Package, MapPin, Calendar, Clock } from 'lucide-react';

export default function HistoryPage() {
  const [redistributions, setRedistributions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        const res = await api.get('/redistributions?status=COMPLETED');
        if (res.data.success) {
          setRedistributions(res.data.redistributions || []);
        }
      } catch (err) {
        console.error('Failed to load history:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  if (loading) return <LoadingSpinner message="Fetching completed redistributions..." size="large" />;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Redistribution Archive
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Completed Activity History
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Verified surplus food handovers with timestamps and impact quantities.
        </p>
      </div>

      {redistributions.length > 0 ? (
        <div className="space-y-4">
          {redistributions.map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      {item.listing?.foodName || 'Surplus Food'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Category: {item.listing?.category || 'General'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-1">
                  <span className="flex items-center gap-1 font-semibold text-emerald-700">
                    <Package className="w-4 h-4" /> {item.quantity} {item.unit || 'portions'} rescued
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-slate-400" /> {item.pickupLocation?.city || 'Metropolis'}
                  </span>
                  <span className="flex items-center gap-1 text-slate-400">
                    <Calendar className="w-4 h-4" /> {new Date(item.handoverTime || item.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="text-left sm:text-right shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                <StatusBadge status={item.status} />
                <p className="text-[10px] text-slate-400 font-mono mt-1">
                  Handover Code: {item.verificationCode || 'VERIFIED'}
                </p>
                {item.volunteer && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Volunteer: <strong>{item.volunteer.name}</strong>
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={History}
          title="No completed redistributions yet"
          description="Completed handovers will be automatically recorded here with verified quantities."
        />
      )}
    </div>
  );
}
