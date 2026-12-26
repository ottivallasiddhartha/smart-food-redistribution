import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  UtensilsCrossed,
  Inbox,
  CheckCircle2,
  Package,
  Award,
  PlusCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export default function DonorDashboard() {
  const { user } = useAuth();
  const canCreateDonations = user?.role === 'admin' || user?.governmentId?.status === 'Approved';
  const [data, setData] = useState({
    activeListings: [],
    pendingRequests: [],
    stats: {
      totalDonations: 0,
      activeDonations: 0,
      completedDonations: 0,
      totalQuantityRedistributed: 0,
    },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDonorData = async () => {
      try {
        setLoading(true);
        const [listingsRes, requestsRes, profileRes] = await Promise.all([
          api.get(`/food?donorId=${user.id}&limit=5`),
          api.get('/requests?status=PENDING'),
          api.get('/users/profile'),
        ]);

        const listings = listingsRes.data?.listings || [];
        const requests = requestsRes.data?.requests || [];
        const stats = profileRes.data?.stats || {};

        setData({
          activeListings: listings,
          pendingRequests: requests,
          stats: {
            ...stats,
            totalDonations: stats.totalDonations || listings.length,
            activeDonations: stats.activeDonations || 0,
            completedDonations: stats.completedDonations || 0,
          },
        });
      } catch (err) {
        console.error('Failed to load donor dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) fetchDonorData();
  }, [user]);

  if (loading) return <LoadingSpinner message="Loading donor dashboard metrics..." size="large" />;

  // Sample chart data derived from listings
  const categoryData = [
    { name: 'Cooked Meals', value: 45 },
    { name: 'Vegetables', value: 25 },
    { name: 'Bakery', value: 20 },
    { name: 'Fruits', value: 10 },
  ];
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'];

  return (
    <div className="space-y-8">
      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Donor Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Welcome, {user.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {user.organizationName || 'Food Donor Partner'} • Active Contributor
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={canCreateDonations ? '/donor/listings/create' : '/donor/verification'}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-102"
          >
            <PlusCircle className="w-4 h-4" />
            {canCreateDonations ? '+ Add Food Listing' : 'Complete ID Verification'}
          </Link>
        </div>
      </div>

      {user?.role === 'donor' && <section className={`rounded-2xl border p-4 ${canCreateDonations ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold text-slate-900">
              Government ID verification: {user?.governmentId?.status || 'Pending'}
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              {user?.governmentId?.status === 'Rejected'
                ? user.governmentId.rejectionReason || 'Please resubmit a clear ID image for review.'
                : canCreateDonations
                  ? 'You are approved to create food donations.'
                  : 'ID approval is required before you can create food donations.'}
            </p>
          </div>
          {!canCreateDonations && (
            <Link to="/donor/verification" className="shrink-0 text-xs font-bold text-emerald-700 hover:underline">
              Review verification
            </Link>
          )}
        </div>
      </section>}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Listings"
          value={data.stats.totalDonations}
          subtitle="All created donations"
          icon={UtensilsCrossed}
          color="emerald"
        />
        <StatCard
          title="Active Listings"
          value={data.stats.activeDonations}
          subtitle="Currently open for request"
          icon={Package}
          color="blue"
        />
        <StatCard
          title="Pending Requests"
          value={data.pendingRequests.length}
          subtitle="Awaiting your approval"
          icon={Inbox}
          color="amber"
        />
        <StatCard
          title="Reward Points"
          value={`${user.rewardPoints || 0} pts`}
          subtitle="Verified impact balance"
          icon={Award}
          color="purple"
        />
      </div>

      {/* Pending Requests Alert Banner */}
      {data.pendingRequests.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-amber-100 text-amber-800">
              <Inbox className="w-5 h-5" />
            </span>
            <div>
              <h4 className="text-xs font-bold text-amber-900">
                You have {data.pendingRequests.length} incoming food request(s) awaiting approval!
              </h4>
              <p className="text-[11px] text-amber-700">
                Review and approve requests promptly so shelters can schedule pickup.
              </p>
            </div>
          </div>
          <Link
            to="/donor/requests"
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors shrink-0"
          >
            Review Requests
          </Link>
        </div>
      )}

      {/* Active Listings Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Your Active Food Listings</h3>
          <Link
            to="/donor/listings"
            className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
          >
            View all listings <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          {data.activeListings.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-6">Food Item</th>
                    <th className="py-3.5 px-6">Category</th>
                    <th className="py-3.5 px-6">Remaining / Total</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Pickup Location</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.activeListings.map((listing) => (
                    <tr key={listing._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-900">
                        <Link to={`/food/${listing._id}`} className="hover:text-emerald-700">
                          {listing.foodName}
                        </Link>
                      </td>
                      <td className="py-4 px-6">{listing.category}</td>
                      <td className="py-4 px-6 font-semibold">
                        {listing.remainingQuantity !== undefined ? listing.remainingQuantity : listing.quantity} / {listing.quantity} {listing.unit}
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={listing.status} />
                      </td>
                      <td className="py-4 px-6 text-slate-500">
                        {listing.pickupLocation?.city || 'Metropolis'}
                      </td>
                      <td className="py-4 px-6 text-right space-x-2">
                        <Link
                          to={`/donor/listings/${listing._id}/edit`}
                          className="text-xs font-bold text-emerald-600 hover:text-emerald-800"
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-400">
              You haven't listed any surplus food yet.{' '}
              <Link to="/donor/listings/create" className="text-emerald-600 font-bold hover:underline">
                Create your first listing now.
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
