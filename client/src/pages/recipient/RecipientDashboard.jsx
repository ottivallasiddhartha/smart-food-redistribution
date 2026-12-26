import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  Search,
  Inbox,
  CheckCircle2,
  Package,
  Award,
  Truck,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

export default function RecipientDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({
    availableFoodCount: 0,
    requests: [],
    redistributions: [],
    weeklyRequestUsage: null,
    stats: {
      totalRequests: 0,
      pendingRequests: 0,
      completedRequests: 0,
    },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecipientData = async () => {
      try {
        setLoading(true);
        const [foodRes, requestsRes, redistRes, profileRes, weeklyRequestsRes] = await Promise.all([
          api.get('/food?limit=1&status=AVAILABLE'),
          api.get('/requests?limit=10'),
          api.get('/redistributions?status=SCHEDULED'),
          api.get('/users/profile'),
          api.get('/requests/weekly-usage'),
        ]);

        setData({
          availableFoodCount: foodRes.data?.total || 0,
          requests: requestsRes.data?.requests || [],
          redistributions: redistRes.data?.redistributions || [],
          weeklyRequestUsage: weeklyRequestsRes.data?.usage || null,
          stats: profileRes.data?.stats || {},
        });
      } catch (err) {
        console.error('Failed to load recipient dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) fetchRecipientData();
  }, [user]);

  if (loading) return <LoadingSpinner message="Loading recipient console..." size="large" />;

  const approvedPickups = data.redistributions.length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Recipient Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Welcome, {user.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {user.organizationName || 'Community Shelter & Kitchen'} • Verified Partner
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/food"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-102"
          >
            <Search className="w-4 h-4" />
            Find Available Food
          </Link>
        </div>
      </div>

      {data.weeklyRequestUsage && (
        <section className={`rounded-2xl border p-4 ${data.weeklyRequestUsage.reached ? 'border-amber-200 bg-amber-50' : 'border-blue-200 bg-blue-50'}`}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xs font-bold text-slate-900">Weekly food request usage</h2>
              <p className="mt-1 text-xs text-slate-700">
                {data.weeklyRequestUsage.used} out of {data.weeklyRequestUsage.limit} weekly requests used; {data.weeklyRequestUsage.remaining} {data.weeklyRequestUsage.remaining === 1 ? 'request' : 'requests'} remaining.
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                Resets {new Date(data.weeklyRequestUsage.nextReset).toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })} (Asia/Kolkata). Rejected or cancelled submitted requests still count.
              </p>
            </div>
            {data.weeklyRequestUsage.reached && (
              <p role="status" className="text-xs font-bold text-amber-800">
                Your weekly food request limit has been reached. Please try again next week.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Surplus Available"
          value={data.availableFoodCount}
          subtitle="Open listings in area"
          icon={Package}
          color="emerald"
        />
        <StatCard
          title="Active Requests"
          value={data.stats.pendingRequests || 0}
          subtitle="Awaiting donor response"
          icon={Inbox}
          color="amber"
        />
        <StatCard
          title="Approved Pickups"
          value={approvedPickups}
          subtitle="Ready for collection"
          icon={Truck}
          color="blue"
        />
        <StatCard
          title="Completed Rescues"
          value={data.stats.completedRequests || 0}
          subtitle="Successfully received"
          icon={CheckCircle2}
          color="purple"
        />
      </div>

      {/* Approved Pickups Alert Banner */}
      {approvedPickups > 0 && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-100 text-blue-800">
              <Truck className="w-5 h-5" />
            </span>
            <div>
              <h4 className="text-xs font-bold text-blue-900">
                You have {approvedPickups} approved pickup(s) scheduled!
              </h4>
              <p className="text-[11px] text-blue-700">
                Review collection instructions and verification codes in your requests.
              </p>
            </div>
          </div>
          <Link
            to="/recipient/requests"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shrink-0"
          >
            View Pickups
          </Link>
        </div>
      )}

      {/* Recent Requests Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Your Active Requests</h3>
          <Link
            to="/recipient/requests"
            className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
          >
            Manage requests <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          {data.requests.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-6">Food Item</th>
                    <th className="py-3.5 px-6">Donor Organization</th>
                    <th className="py-3.5 px-6">Quantity</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Request Date</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.requests.slice(0, 5).map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-900">
                        {r.listing?.foodName || 'Food Item'}
                      </td>
                      <td className="py-4 px-6">{r.donor?.organizationName || r.donor?.name}</td>
                      <td className="py-4 px-6 font-semibold">
                        {r.requestedQuantity} {r.listing?.unit}
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="py-4 px-6 text-slate-500 text-[11px]">
                        {new Date(r.requestTime || r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Link
                          to="/recipient/requests"
                          className="text-xs font-bold text-emerald-600 hover:text-emerald-800"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-400">
              You haven't submitted any requests yet.{' '}
              <Link to="/food" className="text-emerald-600 font-bold hover:underline">
                Explore available surplus food now.
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
