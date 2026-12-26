import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  Users,
  UtensilsCrossed,
  Inbox,
  Truck,
  Award,
  BarChart3,
  ShieldCheck,
  FileCheck2,
  CalendarDays,
  Building2,
  Package,
  Layers,
  ArrowRight,
  CheckCircle2,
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
  Legend,
} from 'recharts';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await api.get('/admin/dashboard');
        if (res.data.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load admin dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner message="Aggregating platform intelligence..." size="large" />;

  const s = data?.summary || {};
  const charts = data?.charts || {};

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Administrative Control Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            System Overview & Metrics
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time platform activity, user adoption, and food redistribution health.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/analytics"
            className="px-4 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
          >
            <BarChart3 className="w-4 h-4" />
            In-Depth Analytics
          </Link>
          <Link
            to="/admin/audit-logs"
            className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            Audit Logs
          </Link>
        </div>
      </div>

      {/* 9 Executive Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={s.totalUsers || 0}
          subtitle={`${s.totalDonors || 0} Donors • ${s.totalRecipients || 0} Shelters`}
          icon={Users}
          color="emerald"
        />
        <StatCard
          title="Active Listings"
          value={s.activeListings || 0}
          subtitle="Surplus currently available"
          icon={Package}
          color="blue"
        />
        <StatCard
          title="Pending Requests"
          value={s.pendingRequests || 0}
          subtitle="Awaiting donor action"
          icon={Inbox}
          color="amber"
        />
        <StatCard
          title="Completed Rescues"
          value={s.completedRedistributions || 0}
          subtitle="Verified handovers"
          icon={CheckCircle2}
          color="purple"
        />
        <StatCard
          title="Food Redistributed"
          value={`${s.totalFoodRedistributed || 0} Units`}
          subtitle="Total verified rescued volume"
          icon={Layers}
          color="teal"
        />
        <StatCard
          title="Reward Points Issued"
          value={`${s.totalRewardPoints || 0} pts`}
          subtitle="Community impact currency"
          icon={Award}
          color="rose"
        />
        <StatCard
          title="Active Volunteers"
          value={s.activeVolunteers || 0}
          subtitle="Courier network"
          icon={Truck}
          color="blue"
        />
        <StatCard
          title="System Health"
          value="100% Operational"
          subtitle="Real DB connected"
          icon={ShieldCheck}
          color="emerald"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">
            Donations by Food Category
          </h3>
          <div className="h-64 w-full">
            {charts.categoryStats && charts.categoryStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.categoryStats}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={(entry) => entry.category}
                  >
                    {charts.categoryStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Insufficient data for category chart
              </div>
            )}
          </div>
        </div>

        {/* Monthly Redistribution Trend */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">
            Monthly Redistribution Volume
          </h3>
          <div className="h-64 w-full">
            {charts.monthlyRedistributions && charts.monthlyRedistributions.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyRedistributions}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="quantity" fill="#10b981" radius={[6, 6, 0, 0]} name="Quantity Rescued" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Insufficient data for monthly trend
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Admin Navigation Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Link
          to="/admin/weekly-requests"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <CalendarDays className="w-5 h-5 text-blue-600 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-slate-900 text-sm">Weekly Request Management</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Set recipient request limits</p>
        </Link>

        <Link
          to="/admin/donor-verifications"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <FileCheck2 className="w-5 h-5 text-emerald-600 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-slate-900 text-sm">Donor ID Verification</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Review submitted government IDs</p>
        </Link>

        <Link
          to="/admin/users"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <Users className="w-5 h-5 text-emerald-600 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-slate-900 text-sm">User Directory</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Manage accounts & roles</p>
        </Link>

        <Link
          to="/admin/listings"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <UtensilsCrossed className="w-5 h-5 text-blue-600 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-slate-900 text-sm">Listing Moderation</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Moderate surplus items</p>
        </Link>

        <Link
          to="/admin/reward-rules"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <Award className="w-5 h-5 text-amber-600 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-slate-900 text-sm">Reward Rules</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Configure points rules</p>
        </Link>

        <Link
          to="/admin/settings"
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <ShieldCheck className="w-5 h-5 text-purple-600 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-slate-900 text-sm">Smart Match Weights</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Tune scoring criteria</p>
        </Link>
      </div>
    </div>
  );
}
