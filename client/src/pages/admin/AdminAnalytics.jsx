import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatCard from '../../components/StatCard';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  Users,
  Leaf,
  Layers,
  AlertCircle,
} from 'lucide-react';

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await api.get('/admin/analytics');
        if (res.data.success) {
          setAnalytics(res.data.analytics);
        }
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) return <LoadingSpinner message="Calculating database analytics..." size="large" />;

  const a = analytics || {};

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Empirical Intelligence
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Platform Performance & Sustainability Analytics
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Metrics computed directly from active database entries without extrapolation or fabricated estimates.
        </p>
      </div>

      {/* Notice on Real Data Integrity */}
      <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200/80 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 leading-relaxed">
          <strong>Data Integrity Principle:</strong> This system strictly avoids synthetic environmental indicators. Where real-world transactions do not provide sufficient historical coverage, metrics explicitly show <em>"Insufficient data"</em> to maintain academic and operational credibility.
        </div>
      </div>

      {/* Primary Analytics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Food Redistributed"
          value={a.foodRedistributed !== undefined && a.foodRedistributed > 0 ? `${a.foodRedistributed} Units` : 'Insufficient data'}
          subtitle="Sum of completed quantities"
          icon={Layers}
          color="emerald"
        />

        <StatCard
          title="Successful Redistributions"
          value={a.successfulRedistributions !== undefined && a.successfulRedistributions > 0 ? a.successfulRedistributions : 'Insufficient data'}
          subtitle="Confirmed handovers"
          icon={CheckCircle2}
          color="blue"
        />

        <StatCard
          title="Request Completion Rate"
          value={a.requestCompletionRate || 'Insufficient data'}
          subtitle="Approved vs completed ratio"
          icon={TrendingUp}
          color="amber"
        />

        <StatCard
          title="Avg Donor Response Time"
          value={a.avgResponseTime || 'Insufficient data'}
          subtitle="Time to approval"
          icon={Clock}
          color="purple"
        />
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            Active Food Donors
          </span>
          <p className="text-2xl font-black text-slate-900">
            {a.activeDonors !== undefined ? a.activeDonors : 'Insufficient data'}
          </p>
          <p className="text-xs text-slate-500">Verified entities publishing surplus listings</p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-blue-600" />
            Active Recipient Shelters
          </span>
          <p className="text-2xl font-black text-slate-900">
            {a.activeRecipients !== undefined ? a.activeRecipients : 'Insufficient data'}
          </p>
          <p className="text-xs text-slate-500">Community shelters and food pantries</p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
            <Leaf className="w-3.5 h-3.5 text-emerald-600" />
            Waste Diversion Indicator
          </span>
          <p className="text-2xl font-black text-emerald-700">
            {a.wasteDiversionKg || 'Insufficient data'}
          </p>
          <p className="text-xs text-slate-500">Estimated mass diverted from landfill</p>
        </div>
      </div>
    </div>
  );
}
