import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import SmartMatchBadge from '../components/SmartMatchBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import {
  MapPin,
  Clock,
  Package,
  Building2,
  Calendar,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  Send,
} from 'lucide-react';

export default function FoodDetailsPage() {
  const { id } = useParams();
  const { user, isRecipient, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [smartMatch, setSmartMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Request Modal State
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestedQty, setRequestedQty] = useState(1);
  const [requestMessage, setRequestMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [requestSuccess, setRequestSuccess] = useState(false);

  useEffect(() => {
    const fetchListing = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/food/${id}`);
        if (res.data.success) {
          setListing(res.data.listing);
          setSmartMatch(res.data.smartMatch);
          if (res.data.listing.remainingQuantity) {
            setRequestedQty(Math.min(5, res.data.listing.remainingQuantity));
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Food listing could not be loaded.');
      } finally {
        setLoading(false);
      }
    };

    fetchListing();
  }, [id]);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setRequestError('');
    setSubmitting(true);

    try {
      const res = await api.post('/requests', {
        listingId: listing._id,
        requestedQuantity: Number(requestedQty),
        message: requestMessage,
      });

      if (res.data.success) {
        setRequestSuccess(true);
        setTimeout(() => {
          setRequestModalOpen(false);
          navigate('/recipient/requests');
        }, 1800);
      }
    } catch (err) {
      setRequestError(err.response?.data?.message || 'Failed to submit food request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading food listing details..." size="large" />;
  }

  if (error || !listing) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center">
        <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 text-xs">
          {error || 'Listing not found.'}
        </div>
        <Link
          to="/food"
          className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-emerald-700 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Available Food
        </Link>
      </div>
    );
  }

  const now = new Date();
  const availableUntil = new Date(listing.availableUntil);
  const diffMs = availableUntil - now;
  const isExpired = diffMs <= 0;
  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  const minutesLeft = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  const availableQty =
    listing.remainingQuantity !== undefined ? listing.remainingQuantity : listing.quantity;

  const defaultImage =
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back button */}
      <div>
        <Link
          to="/food"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to listings
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Image & Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            {/* Banner Image */}
            <div className="relative h-72 sm:h-96 w-full bg-slate-100">
              <img
                src={listing.image || defaultImage}
                alt={listing.foodName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = defaultImage;
                }}
              />
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-800 shadow-xs">
                  {listing.category}
                </span>
                <StatusBadge status={listing.status} />
              </div>
            </div>

            {/* Title & Core Meta */}
            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                  {listing.foodName}
                </h1>
                <p className="text-xs font-semibold text-emerald-700 mt-1">
                  Condition: {listing.foodCondition || 'Freshly Prepared'}
                </p>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Description & Preparation Notes
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  {listing.description || 'Surplus prepared food available for community redistribution.'}
                </p>
              </div>

              {/* Quantities & Schedule Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                  <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                    Available Quantity
                  </span>
                  <p className="text-xl font-black text-emerald-950 mt-1">
                    {availableQty} {listing.unit}
                  </p>
                  <p className="text-[10px] text-emerald-700 mt-0.5">
                    Original listing: {listing.quantity} {listing.unit}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Available Window
                  </span>
                  <p className="text-sm font-black text-slate-900 mt-1 flex items-center gap-1">
                    <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                    {isExpired
                      ? 'Expired'
                      : `${hoursLeft}h ${minutesLeft}m left`}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Until {new Date(listing.availableUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Preparation Date
                  </span>
                  <p className="text-xs font-bold text-slate-900 mt-1 flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                    {new Date(listing.preparationDateTime || listing.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Hygienically Packed</p>
                </div>
              </div>

              {/* Pickup Location & Coordination Note */}
              <div className="pt-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Pickup Location & Instructions
                </h3>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-slate-800">
                    <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">{listing.pickupLocation?.address}</p>
                      <p className="text-slate-500">
                        {listing.pickupLocation?.city}, {listing.pickupLocation?.state}
                      </p>
                    </div>
                  </div>
                  {listing.pickupLocation?.instructions && (
                    <p className="text-slate-600 pl-6 border-t border-slate-200/60 pt-2 text-[11px]">
                      <strong>Instructions:</strong> {listing.pickupLocation.instructions}
                    </p>
                  )}
                </div>
              </div>

              {/* Food Safety Commitment */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <span className="font-bold">Donor Safety Confirmation Certified:</span> The food donor has confirmed that this surplus food is fit for consumption and handled in accordance with hygienic food safety protocols. Physical verification upon collection remains standard practice.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Smart Match Breakdown & Request Action */}
        <div className="space-y-6">
          {/* Smart Match Card */}
          {smartMatch && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Smart Match Analysis</h3>
                    <p className="text-[10px] text-slate-500">Dynamic algorithmic score</p>
                  </div>
                </div>
                <span className="text-xl font-black text-emerald-700">
                  {smartMatch.score}%
                </span>
              </div>

              {smartMatch.breakdown && (
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-medium">
                      <span>⏰ Availability Window</span>
                      <span className="font-bold text-emerald-700">
                        {smartMatch.breakdown.availability.score} / {smartMatch.breakdown.availability.max} pts
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">{smartMatch.breakdown.availability.description}</p>
                  </div>

                  <div>
                    <div className="flex justify-between font-medium">
                      <span>📍 Area Proximity</span>
                      <span className="font-bold text-emerald-700">
                        {smartMatch.breakdown.location.score} / {smartMatch.breakdown.location.max} pts
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">{smartMatch.breakdown.location.description}</p>
                  </div>

                  <div>
                    <div className="flex justify-between font-medium">
                      <span>📦 Portion Fit</span>
                      <span className="font-bold text-emerald-700">
                        {smartMatch.breakdown.quantity.score} / {smartMatch.breakdown.quantity.max} pts
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">{smartMatch.breakdown.quantity.description}</p>
                  </div>

                  <div>
                    <div className="flex justify-between font-medium">
                      <span>🥗 Dietary / Category</span>
                      <span className="font-bold text-emerald-700">
                        {smartMatch.breakdown.category.score} / {smartMatch.breakdown.category.max} pts
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">{smartMatch.breakdown.category.description}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Box */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Request Food Surplus</h3>

            {isExpired ? (
              <div className="p-4 rounded-xl bg-slate-100 text-slate-600 text-xs text-center font-medium">
                This food listing has expired and cannot accept requests.
              </div>
            ) : availableQty <= 0 ? (
              <div className="p-4 rounded-xl bg-slate-100 text-slate-600 text-xs text-center font-medium">
                All portions for this listing have been claimed.
              </div>
            ) : listing.status !== 'AVAILABLE' && listing.status !== 'REQUESTED' ? (
              <div className="p-4 rounded-xl bg-amber-50 text-amber-800 text-xs text-center font-medium">
                Listing currently in {listing.status} status.
              </div>
            ) : !user ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  You must be registered as an authorized recipient or shelter organization to request this food.
                </p>
                <Link
                  to="/login"
                  className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-xs hover:bg-emerald-700 transition-colors"
                >
                  Log In to Request
                </Link>
                <Link
                  to="/register?role=recipient"
                  className="w-full inline-flex items-center justify-center py-2 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors"
                >
                  Register as Recipient
                </Link>
              </div>
            ) : isRecipient || isAdmin ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  {availableQty} {listing.unit} currently available. Submit your request for donor approval.
                </p>
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(true)}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-101"
                >
                  Request Surplus Portions
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 text-slate-600 text-xs border border-slate-200">
                You are currently logged in as a <strong>{user.role}</strong>. Only <strong>recipient</strong> accounts can submit food requests.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Food Request Modal */}
      <Modal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        title={`Request: ${listing.foodName}`}
        maxWidth="max-w-md"
      >
        {requestSuccess ? (
          <div className="p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-900 text-base">Request Submitted!</h4>
            <p className="text-xs text-slate-600">
              Your request for {requestedQty} {listing.unit} has been sent to {listing.donor?.name || 'the donor'}. Redirecting to your requests...
            </p>
          </div>
        ) : (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            {requestError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{requestError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Requested Quantity ({listing.unit}) *
              </label>
              <input
                type="number"
                min="1"
                max={availableQty}
                required
                value={requestedQty}
                onChange={(e) => setRequestedQty(Math.max(1, Math.min(availableQty, Number(e.target.value))))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Maximum available: {availableQty} {listing.unit}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Coordination Message for Donor (Optional)
              </label>
              <textarea
                rows="3"
                value={requestMessage}
                onChange={(e) => setRequestMessage(e.target.value)}
                placeholder="e.g. Can pick up within 1 hour with insulated containers."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
              ></textarea>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-500">
              Once approved, you will receive a secure handover verification code and exact collection instructions.
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRequestModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Submitting...' : 'Confirm Request'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
