import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import { PlusCircle, Edit, Trash2, Clock, MapPin, Package, ExternalLink } from 'lucide-react';

export default function DonorListings() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Cancel Dialog
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchListings = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('donorId', user.id);
      if (statusFilter !== 'ALL') {
        params.append('status', statusFilter);
      }

      const res = await api.get(`/food?${params.toString()}`);
      if (res.data.success) {
        setListings(res.data.listings || []);
      }
    } catch (err) {
      console.error('Failed to load donor listings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) fetchListings();
  }, [user, statusFilter]);

  const handleCancelListing = async () => {
    if (!selectedListing) return;
    try {
      setCancelling(true);
      const res = await api.delete(`/food/${selectedListing._id}`);
      if (res.data.success) {
        setCancelDialogOpen(false);
        setSelectedListing(null);
        fetchListings();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel listing');
    } finally {
      setCancelling(false);
    }
  };

  const statuses = ['ALL', 'AVAILABLE', 'REQUESTED', 'APPROVED', 'COMPLETED', 'EXPIRED', 'CANCELLED'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Inventory & Offerings
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            My Food Listings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your published surplus food listings and review availability states.
          </p>
        </div>

        <Link
          to="/donor/listings/create"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          + Add Food Listing
        </Link>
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

      {/* Listings Table / Cards */}
      {loading ? (
        <LoadingSpinner message="Loading your listings..." />
      ) : listings.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Food Name</th>
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-6">Remaining / Total</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Pickup Window</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listings.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">
                      <Link to={`/food/${item._id}`} className="hover:text-emerald-700 flex items-center gap-1.5">
                        {item.foodName}
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    </td>
                    <td className="py-4 px-6 font-medium">{item.category}</td>
                    <td className="py-4 px-6 font-bold text-slate-800">
                      {item.remainingQuantity !== undefined ? item.remainingQuantity : item.quantity} / {item.quantity} {item.unit}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-4 px-6 text-slate-500 text-[11px]">
                      Until {new Date(item.availableUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })},{' '}
                      {new Date(item.availableUntil).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6 text-right space-x-2">
                      <Link
                        to={`/donor/listings/${item._id}/edit`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit
                      </Link>

                      {item.status !== 'CANCELLED' && item.status !== 'COMPLETED' && (
                        <button
                          onClick={() => {
                            setSelectedListing(item);
                            setCancelDialogOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          title="No food listings found"
          description="You don't have any listings in this status category."
          actionText="+ Add Food Listing"
          onAction={() => window.location.href = '/donor/listings/create'}
        />
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={cancelDialogOpen}
        onClose={() => setCancelDialogOpen(false)}
        onConfirm={handleCancelListing}
        title="Cancel Food Listing"
        message={`Are you sure you want to cancel '${selectedListing?.foodName}'? Any active pending requests for this listing will also be cancelled.`}
        confirmText="Cancel Listing"
        danger
        loading={cancelling}
      />
    </div>
  );
}
