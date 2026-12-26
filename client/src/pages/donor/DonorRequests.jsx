import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import {
  Inbox,
  CheckCircle2,
  XCircle,
  Package,
  User,
  Clock,
  Award,
  Truck,
  Building2,
  Calendar,
} from 'lucide-react';
import LiveTrackingMap from '../../components/LiveTrackingMap';

export default function DonorRequests() {
  const [requests, setRequests] = useState([]);
  const [redistributions, setRedistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'scheduled' | 'all'

  // Action states
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [reqRes, redRes] = await Promise.all([
        api.get('/requests'),
        api.get('/redistributions'),
      ]);

      if (reqRes.data?.success) {
        setRequests(reqRes.data.requests || []);
      }
      if (redRes.data?.success) {
        setRedistributions(redRes.data.redistributions || []);
      }
    } catch (err) {
      console.error('Failed to load requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApprove = async (requestId) => {
    try {
      setActionLoading(true);
      const res = await api.put(`/requests/${requestId}/approve`);
      if (res.data.success) {
        setActionSuccessMessage('Request approved successfully! Redistribution scheduled.');
        fetchData();
        setTimeout(() => setActionSuccessMessage(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      setActionLoading(true);
      const res = await api.put(`/requests/${selectedRequest._id}/reject`, {
        reason: rejectReason || 'Food is no longer available or timing conflict.',
      });
      if (res.data.success) {
        setRejectModalOpen(false);
        setSelectedRequest(null);
        setRejectReason('');
        setActionSuccessMessage('Request has been rejected.');
        fetchData();
        setTimeout(() => setActionSuccessMessage(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject request');
    } finally {
      setActionLoading(false);
    }
  };

  // Donor confirms handover -> completes redistribution & triggers rewards!
  const handleConfirmHandover = async (redistributionId) => {
    try {
      setActionLoading(true);
      const res = await api.put(`/redistributions/${redistributionId}/complete`, {
        notes: 'Handover physically verified and completed by donor.',
      });
      if (res.data.success) {
        setActionSuccessMessage(
          '🎉 Handover completed! Reward points have been credited to your account!'
        );
        fetchData();
        setTimeout(() => setActionSuccessMessage(''), 5000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to confirm handover');
    } finally {
      setActionLoading(false);
    }
  };

  const pendingRequests = requests.filter((r) => r.status === 'PENDING');
  const activeRedistributions = redistributions.filter(
    (rd) => rd.status === 'SCHEDULED' || rd.status === 'COLLECTED' || rd.status === 'PICKUP_PENDING'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Inbound Demand
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Food Requests & Handovers
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Approve shelter requests, coordinate pickup schedules, and confirm completion to earn rewards.
        </p>
      </div>

      {actionSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{actionSuccessMessage}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl max-w-md">
        <button
          onClick={() => setActiveTab('pending')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'pending'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Pending Requests ({pendingRequests.length})
        </button>

        <button
          onClick={() => setActiveTab('scheduled')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'scheduled'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Active Handovers ({activeRedistributions.length})
        </button>

        <button
          onClick={() => setActiveTab('all')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'all'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Requests ({requests.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading incoming requests..." />
      ) : activeTab === 'pending' ? (
        pendingRequests.length > 0 ? (
          <div className="space-y-4">
            {pendingRequests.map((req) => (
              <div
                key={req._id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
                      Target Food Listing
                    </span>
                    <h3 className="font-bold text-slate-900 text-lg">
                      {req.listing?.foodName || 'Surplus Item'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Category: {req.listing?.category} • Requested: <strong>{req.requestedQuantity} {req.listing?.unit}</strong>
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block">
                      Requesting Shelter / Organization
                    </span>
                    <p className="font-bold text-slate-800 text-sm">{req.recipient?.name}</p>
                    <p className="text-slate-600">
                      {req.recipient?.organizationName || 'Community Shelter'} ({req.recipient?.organizationType || 'NGO'})
                    </p>
                    <p className="text-slate-500 text-[11px]">Phone: {req.recipient?.phone}</p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block">
                      Recipient Message
                    </span>
                    <p className="text-slate-700 italic">
                      "{req.message || 'No coordination note provided.'}"
                    </p>
                    <p className="text-[10px] text-slate-400 mt-2">
                      Received: {new Date(req.requestTime || req.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRequest(req);
                      setRejectModalOpen(true);
                    }}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
                  >
                    Reject Request
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(req._id)}
                    disabled={actionLoading}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve & Schedule Handover
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Inbox}
            title="No pending requests"
            description="You currently have no incoming food requests awaiting approval."
          />
        )
      ) : activeTab === 'scheduled' ? (
        activeRedistributions.length > 0 ? (
          <div className="space-y-4">
            {activeRedistributions.map((rd) => (
              <div
                key={rd._id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">
                      Redistribution Handover
                    </span>
                    <h3 className="font-bold text-slate-900 text-base">
                      {rd.listing?.foodName || 'Surplus Item'} ({rd.quantity} {rd.unit})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Shelter: <strong>{rd.recipient?.name}</strong> • Phone: {rd.recipient?.phone}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={rd.status} />
                    <p className="text-xs font-mono font-bold text-purple-700 mt-1">
                      Code: {rd.verificationCode}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-3.5 rounded-2xl">
                  <span>
                    Recipient Status:{' '}
                    <strong className={rd.recipientConfirmed ? 'text-emerald-700' : 'text-amber-700'}>
                      {rd.recipientConfirmed ? 'Confirmed Pickup' : 'Awaiting Collection'}
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    Pickup Scheduled: {new Date(rd.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <LiveTrackingMap isDonorView={true} />

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleConfirmHandover(rd._id)}
                    disabled={actionLoading}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors inline-flex items-center gap-1.5"
                  >
                    <Award className="w-4 h-4" />
                    Confirm Handover Complete (+10 Pts)
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Truck}
            title="No scheduled handovers"
            description="Once you approve requests, active pickup handovers will appear here."
          />
        )
      ) : (
        /* All Requests Table */
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Food Item</th>
                  <th className="py-3.5 px-6">Recipient</th>
                  <th className="py-3.5 px-6">Quantity</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Request Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">{r.listing?.foodName}</td>
                    <td className="py-4 px-6">{r.recipient?.name}</td>
                    <td className="py-4 px-6 font-semibold">
                      {r.requestedQuantity} {r.listing?.unit}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-4 px-6 text-slate-500 text-[11px]">
                      {new Date(r.requestTime || r.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="Decline Food Request"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReject} className="space-y-4">
          <p className="text-xs text-slate-600">
            Please provide a brief reason for declining the request from{' '}
            <strong>{selectedRequest?.recipient?.name}</strong>.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Decline Reason
            </label>
            <textarea
              rows="3"
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Schedule conflict, portions already spoken for, pickup window expired."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
            ></textarea>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setRejectModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs"
            >
              Confirm Decline
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
