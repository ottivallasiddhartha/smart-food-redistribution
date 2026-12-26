import React, { useState, useEffect } from 'react';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import {
  Award,
  Sparkles,
  TrendingUp,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

export default function RewardsPage() {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRewards = async () => {
      try {
        setLoading(true);
        const [overviewRes, historyRes] = await Promise.all([
          api.get('/rewards'),
          api.get('/rewards/history?limit=30'),
        ]);

        if (overviewRes.data?.success) {
          setData(overviewRes.data);
        }
        if (historyRes.data?.success) {
          setHistory(historyRes.data.history || []);
        }
      } catch (err) {
        console.error('Failed to load rewards:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRewards();
  }, []);

  if (loading) return <LoadingSpinner message="Calculating reward points & milestones..." size="large" />;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Impact Recognition
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Reward Points & Milestones
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Points awarded for verified food redistribution, collection, and community volunteering.
        </p>
      </div>

      {/* Points & Progress Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-green-700 rounded-3xl text-white p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-1 border-b md:border-b-0 md:border-r border-emerald-600/60 pb-4 md:pb-0">
            <span className="text-xs uppercase font-bold text-emerald-200 tracking-wider">
              Available Balance
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl sm:text-5xl font-black">
                {data?.currentPoints || 0}
              </span>
              <span className="text-sm font-bold text-emerald-200">Points</span>
            </div>
            <p className="text-[11px] text-emerald-200/80 mt-1">
              Total Points Earned: <strong>{data?.totalEarned || 0} pts</strong>
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold flex items-center gap-1.5 text-emerald-100">
                <Sparkles className="w-4 h-4 text-amber-300" />
                Current Tier: <strong className="text-white">{data?.currentTier || 'Starter'}</strong>
              </span>
              {data?.nextTier && (
                <span className="text-emerald-200">
                  Next: {data.nextTier.tier} ({data.nextTier.target} pts)
                </span>
              )}
            </div>

            {/* Progress bar */}
            <div className="w-full bg-emerald-950/40 rounded-full h-3 p-0.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-amber-400 to-yellow-300 h-2 rounded-full transition-all duration-500"
                style={{ width: `${data?.progressPercentage || 0}%` }}
              ></div>
            </div>

            <p className="text-[11px] text-emerald-200/80">
              {data?.nextTier
                ? `${Math.max(0, data.nextTier.target - (data.currentPoints || 0))} more points needed to unlock ${data.nextTier.tier}`
                : 'Maximum recognized milestone reached! Outstanding sustainability leadership.'}
            </p>
          </div>
        </div>
      </div>

      {/* Milestones Grid */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" />
          Sustainability Milestones
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {data?.milestones?.map((m) => (
            <div
              key={m.tier}
              className={`p-4 rounded-2xl border text-center transition-all ${
                m.isUnlocked
                  ? 'bg-amber-50/50 border-amber-300 shadow-xs'
                  : 'bg-white border-slate-200 opacity-60'
              }`}
            >
              <div className="text-2xl mb-1">{m.badge}</div>
              <h4 className="font-bold text-slate-900 text-xs">{m.tier}</h4>
              <p className="text-[10px] text-slate-500 mt-0.5">{m.target} Points Required</p>
              <span
                className={`inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  m.isUnlocked
                    ? 'bg-amber-200 text-amber-900'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {m.isUnlocked ? 'Unlocked' : 'Locked'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Reward History Table */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-slate-500" />
          Verified Reward History
        </h3>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          {history.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-6">Event / Reason</th>
                    <th className="py-3.5 px-6">Rule Key</th>
                    <th className="py-3.5 px-6">Points</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Verified Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        {r.reason}
                        {r.reversalReason && (
                          <span className="block text-[10px] text-rose-600 mt-0.5">
                            Reversal note: {r.reversalReason}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 font-mono text-[11px] text-slate-500">
                        {r.ruleKey || 'STANDARD'}
                      </td>
                      <td className="py-4 px-6 font-bold">
                        <span
                          className={r.status === 'REVERSED' ? 'text-rose-600 line-through' : 'text-emerald-700'}
                        >
                          +{r.points} pts
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="py-4 px-6 text-slate-500 text-[11px]">
                        {new Date(r.createdAt).toLocaleDateString()}{' '}
                        {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-400">
              No reward transactions recorded yet. Complete your first food donation or pickup to earn points!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
