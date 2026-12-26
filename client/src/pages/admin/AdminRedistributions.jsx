import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import { Truck, CheckCircle2, Package, MapPin, Calendar, Clock, Award } from 'lucide-react';

export default function AdminRedistributions() {
  const [redistributions, setRedistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchRedistributions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const res = await api.get(`/admin/redistributions?${params.toString()}`);
      if (res.data.success) {
        setRedistributions(res.data.redistributions || []);
      }
    } catch (err) {
      console.error('Failed to load redistributions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRedistributions();
  }, [statusFilter]);

  const statuses = ['ALL', 'SCHEDULED', 'PICKUP_PENDING', 'COLLECTED', 'COMPLETED', 'CANCELLED'];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Handover Verification
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Redistribution Transactions
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Audit trail of scheduled pickups, verification codes, and multi-party confirmations.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              statusFilter === s
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner message="Loading redistribution records..." />
      ) : redistributions.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Food Item</th>
                  <th className="py-3.5 px-6">Quantity</th>
                  <th className="py-3.5 px-6">Donor Party</th>
                  <th className="py-3.5 px-6">Recipient Party</th>
                  <th className="py-3.5 px-6">Volunteer</th>
                  <th className="py-3.5 px-6">Verification Code</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Scheduled / Handover</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {redistributions.map((rd) => (
                  <tr key={rd._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">
                      {rd.listing?.foodName || 'Item'}
                    </td>
                    <td className="py-4 px-6 font-bold text-emerald-800">
                      {rd.quantity} {rd.unit}
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-800">
                      {rd.donor?.name}
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-800">
                      {rd.recipient?.name}
                    </td>
                    <td className="py-4 px-6">
                      {rd.volunteer ? (
                        <span className="font-semibold text-slate-700">{rd.volunteer.name}</span>
                      ) : (
                        <span className="text-slate-400 italic">Direct Handover</span>
                      )}
                    </td>
                    <td className="py-4 px-6 font-mono font-bold text-purple-700">
                      {rd.verificationCode || 'VERIFIED'}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={rd.status} />
                    </td>
                    <td className="py-4 px-6 text-slate-500 text-[11px]">
                      {new Date(rd.handoverTime || rd.scheduledTime).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Truck}
          title="No redistribution transactions found"
          description="Transactions are created upon request approval."
        />
      )}
    </div>
  );
}
