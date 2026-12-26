import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import { Inbox, Search, Clock, Building2, User } from 'lucide-react';

export default function AdminRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const res = await api.get(`/admin/requests?${params.toString()}`);
      if (res.data.success) {
        setRequests(res.data.requests || []);
      }
    } catch (err) {
      console.error('Failed to load admin requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter]);

  const statuses = ['ALL', 'PENDING', 'APPROVED', 'COLLECTED', 'COMPLETED', 'REJECTED', 'CANCELLED'];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Redistribution Pipeline
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Food Requests Audit
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Comprehensive log of all surplus food requests submitted by recipient organizations.
        </p>
      </div>

      {/* Filter Tabs */}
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
        <LoadingSpinner message="Loading request audit records..." />
      ) : requests.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Food Item</th>
                  <th className="py-3.5 px-6">Recipient Shelter</th>
                  <th className="py-3.5 px-6">Donor Organization</th>
                  <th className="py-3.5 px-6">Requested Qty</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Request Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">
                      {r.listing?.foodName || 'Item'}
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-semibold text-slate-800">{r.recipient?.name}</span>
                      <span className="block text-[10px] text-slate-400">{r.recipient?.email}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-semibold text-slate-800">{r.donor?.name}</span>
                      <span className="block text-[10px] text-slate-400">{r.donor?.email}</span>
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-900">
                      {r.requestedQuantity} {r.listing?.unit || 'Units'}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-4 px-6 text-slate-500 text-[11px]">
                      {new Date(r.requestTime || r.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title="No requests found"
          description="There are currently no request records matching this status."
        />
      )}
    </div>
  );
}
