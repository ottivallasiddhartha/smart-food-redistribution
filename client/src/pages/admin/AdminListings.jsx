import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { Search, Filter, ShieldAlert, CheckCircle2, ExternalLink } from 'lucide-react';

export default function AdminListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Moderation Modal
  const [moderateModalOpen, setModerateModalOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [moderationReason, setModerationReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchListings = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter !== 'ALL') params.append('status', statusFilter);
      if (categoryFilter !== 'ALL') params.append('category', categoryFilter);

      const res = await api.get(`/admin/listings?${params.toString()}`);
      if (res.data.success) {
        setListings(res.data.listings || []);
      }
    } catch (err) {
      console.error('Failed to load admin listings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [statusFilter, categoryFilter]);

  const handleModerate = async (e) => {
    e.preventDefault();
    if (!selectedListing) return;
    try {
      setActionLoading(true);
      const res = await api.put(`/admin/listings/${selectedListing._id}/moderate`, {
        status: 'CANCELLED',
        reason: moderationReason || 'Cancelled by administrative policy enforcement',
      });
      if (res.data.success) {
        setModerateModalOpen(false);
        setMessage('Listing moderated and cancelled. Recorded in audit log.');
        fetchListings();
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to moderate listing');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Catalog Moderation
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Surplus Food Listings
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Review, search, and moderate all food listings across the entire platform.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by food name, description..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="REQUESTED">REQUESTED</option>
              <option value="APPROVED">APPROVED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="EXPIRED">EXPIRED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
            >
              <option value="ALL">All Categories</option>
              <option value="Cooked Meals">Cooked Meals</option>
              <option value="Rice">Rice</option>
              <option value="Vegetables">Vegetables</option>
              <option value="Fruits">Fruits</option>
              <option value="Bakery">Bakery</option>
              <option value="Packaged Food">Packaged Food</option>
              <option value="Groceries">Groceries</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner message="Loading listings..." />
      ) : listings.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Food Name</th>
                  <th className="py-3.5 px-6">Donor Info</th>
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-6">Quantity</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Expiration</th>
                  <th className="py-3.5 px-6 text-right">Moderate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listings.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">
                      <Link to={`/food/${item._id}`} className="hover:text-emerald-700 flex items-center gap-1">
                        {item.foodName}
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-semibold text-slate-800">{item.donor?.name || 'Donor'}</span>
                      <span className="block text-[10px] text-slate-400">{item.donor?.email}</span>
                    </td>
                    <td className="py-4 px-6">{item.category}</td>
                    <td className="py-4 px-6 font-semibold">
                      {item.remainingQuantity !== undefined ? item.remainingQuantity : item.quantity} / {item.quantity} {item.unit}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-4 px-6 text-slate-500 text-[11px]">
                      {new Date(item.availableUntil).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6 text-right">
                      {item.status !== 'CANCELLED' && item.status !== 'COMPLETED' ? (
                        <button
                          onClick={() => {
                            setSelectedListing(item);
                            setModerationReason('');
                            setModerateModalOpen(true);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                        >
                          Cancel Listing
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No action</span>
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
          icon={Search}
          title="No food listings found"
          description="Adjust your search query or filters."
        />
      )}

      {/* Moderation Modal */}
      <Modal
        isOpen={moderateModalOpen}
        onClose={() => setModerateModalOpen(false)}
        title="Administrative Listing Moderation"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleModerate} className="space-y-4">
          <p className="text-xs text-slate-600">
            Cancel food listing <strong>'{selectedListing?.foodName}'</strong>. This will revoke any pending requests and log the action.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Moderation Reason *
            </label>
            <textarea
              rows="3"
              required
              value={moderationReason}
              onChange={(e) => setModerationReason(e.target.value)}
              placeholder="e.g. Inappropriate item, suspected food safety violation, requested by donor phone."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
            ></textarea>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModerateModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs"
            >
              Enforce Cancellation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
