import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import {
  Inbox,
  CheckCircle2,
  XCircle,
  Truck,
  MapPin,
  Clock,
  Phone,
  Building2,
  Calendar,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import LiveTrackingMap from '../../components/LiveTrackingMap';

export default function RecipientRequests() {
  const [requests, setRequests] = useState([]);
  const [redistributions, setRedistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Cancel Dialog
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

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
      console.error('Failed to load requests/redistributions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Recipient confirms collection
  const handleConfirmCollection = async (redistributionId) => {
    try {
      setActionLoading(true);
      const res = await api.put(`/redistributions/${redistributionId}/collect`, {
        notes: 'Food collected and verified safe by recipient coordinator.',
      });

      if (res.data.success) {
        setMessage('✅ Food collection confirmed! The donor has been notified to finalize the handover.');
        fetchData();
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to confirm collection');
    } finally {
      setActionLoading(false);
    }
  };

  // Recipient cancels pending request
  const handleCancelRequest = async () => {
    if (!selectedRequest) return;
    try {
      setActionLoading(true);
      const res = await api.put(`/requests/${selectedRequest._id}/cancel`);
      if (res.data.success) {
        setCancelDialogOpen(false);
        setSelectedRequest(null);
        setMessage('Request cancelled successfully.');
        fetchData();
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel request');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading your requests and scheduled pickups..." />;

  // Map each request to its redistribution if approved
  const requestsWithRedistribution = requests.map((req) => {
    const rd = redistributions.find((r) => r.request === req._id || r.request?._id === req._id);
    return { ...req, redistribution: rd };
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Redistribution Tracking
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          My Food Requests & Pickups
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Track request approvals, view verification codes, and confirm pickups upon receipt.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {requestsWithRedistribution.length > 0 ? (
        <div className="space-y-4">
          {requestsWithRedistribution.map((item) => {
            const rd = item.redistribution;
            const isApproved = item.status === 'APPROVED' || item.status === 'COLLECTED' || item.status === 'COMPLETED';

            return (
              <div
                key={item._id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4"
              >
                {/* Request Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">
                      {item.listing?.foodName || 'Surplus Food'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Donor:{' '}
                      <strong>
                        {item.donor?.organizationName || item.donor?.name || 'Verified Donor'}
                      </strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <StatusBadge status={item.status} />
                    {rd && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-purple-100 text-purple-800 border border-purple-200">
                        Code: {rd.verificationCode}
                      </span>
                    )}
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block">
                      Portions Requested
                    </span>
                    <p className="text-base font-black text-slate-900 mt-1">
                      {item.requestedQuantity} {item.listing?.unit || 'Meals'}
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block">
                      Requested Date
                    </span>
                    <p className="text-xs font-bold text-slate-800 mt-1">
                      {new Date(item.requestTime || item.createdAt).toLocaleDateString()}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(item.requestTime || item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block">
                      Donor Coordination Contact
                    </span>
                    {isApproved ? (
                      <p className="text-xs font-bold text-slate-800 mt-1">
                        Phone: {item.donor?.phone || 'Available in chat'}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 mt-1 italic">
                        Revealed upon approval
                      </p>
                    )}
                  </div>
                </div>

                {/* Pickup Location Info if Approved */}
                {isApproved && (
                  <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100 space-y-1 text-xs">
                    <span className="font-bold text-emerald-900 uppercase tracking-wider text-[10px] block flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      Pickup Instructions
                    </span>
                    <p className="font-semibold text-slate-800">
                      {item.listing?.pickupLocation?.address || 'Designated Loading Area'}, {item.listing?.pickupLocation?.city}
                    </p>
                    {item.listing?.pickupLocation?.instructions && (
                      <p className="text-slate-600 text-[11px]">
                        <strong>Note:</strong> {item.listing.pickupLocation.instructions}
                      </p>
                    )}
                  </div>
                )}

                {/* Rejection / Cancellation note if applicable */}
                {item.rejectionReason && (
                  <div className="p-3 bg-rose-50 text-rose-800 rounded-xl text-xs border border-rose-200">
                    <strong>Decline Reason:</strong> {item.rejectionReason}
                  </div>
                )}
                
                {/* Live GPS Tracking Map */}
                {isApproved && rd && (rd.status === 'SCHEDULED' || rd.status === 'COLLECTED' || rd.status === 'PICKUP_PENDING') && (
                  <LiveTrackingMap isDonorView={false} />
                )}

                {/* Action Buttons */}
                <div className="pt-2 flex items-center justify-end gap-3">
                  {item.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRequest(item);
                        setCancelDialogOpen(true);
                      }}
                      disabled={actionLoading}
                      className="px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors"
                    >
                      Cancel Pending Request
                    </button>
                  )}

                  {rd && rd.status === 'SCHEDULED' && !rd.recipientConfirmed && (
                    <button
                      type="button"
                      onClick={() => handleConfirmCollection(rd._id)}
                      disabled={actionLoading}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Confirm Food Collection
                    </button>
                  )}

                  {rd && (rd.status === 'COLLECTED' || rd.recipientConfirmed) && rd.status !== 'COMPLETED' && (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                      Collection Confirmed • Awaiting Donor Final Handover
                    </span>
                  )}

                  {item.status === 'COMPLETED' && (
                    <span className="text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Redistribution Fully Completed (+10 Pts)
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title="No food requests yet"
          description="Browse available surplus food listings and request portions for your community."
          actionText="Find Food"
          onAction={() => window.location.href = '/food'}
        />
      )}

      {/* Cancel Confirmation Dialog */}
      <ConfirmDialog
        isOpen={cancelDialogOpen}
        onClose={() => setCancelDialogOpen(false)}
        onConfirm={handleCancelRequest}
        title="Cancel Food Request"
        message={`Are you sure you want to cancel your request for ${selectedRequest?.requestedQuantity} ${selectedRequest?.listing?.unit || 'portions'} of '${selectedRequest?.listing?.foodName}'?`}
        confirmText="Yes, Cancel Request"
        danger
        loading={actionLoading}
      />
    </div>
  );
}
