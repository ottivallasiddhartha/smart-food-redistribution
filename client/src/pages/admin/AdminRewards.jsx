import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { Award, RotateCcw, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function AdminRewards() {
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Reversal Modal
  const [reverseModalOpen, setReverseModalOpen] = useState(false);
  const [selectedReward, setSelectedReward] = useState(null);
  const [reversalReason, setReversalReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchRewards = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const res = await api.get(`/admin/rewards?${params.toString()}`);
      if (res.data.success) {
        setRewards(res.data.rewards || []);
      }
    } catch (err) {
      console.error('Failed to load admin rewards:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRewards();
  }, [statusFilter]);

  const handleReverseReward = async (e) => {
    e.preventDefault();
    if (!selectedReward) return;
    try {
      setActionLoading(true);
      const res = await api.put(`/admin/rewards/${selectedReward._id}/reverse`, {
        reason: reversalReason || 'Administrative adjustment',
      });
      if (res.data.success) {
        setReverseModalOpen(false);
        setMessage('Reward transaction reversed and user points balance updated.');
        fetchRewards();
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reverse reward');
    } finally {
      setActionLoading(false);
    }
  };

  const statuses = ['ALL', 'AWARDED', 'REVERSED', 'PENDING'];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Incentive Governance
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Reward Transactions & Adjustments
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Audit point disbursements, verify anti-duplicate rules, and reverse erroneous allocations.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Tabs */}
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

      {loading ? (
        <LoadingSpinner message="Loading reward transactions..." />
      ) : rewards.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Beneficiary User</th>
                  <th className="py-3.5 px-6">Reason / Event</th>
                  <th className="py-3.5 px-6">Rule Key</th>
                  <th className="py-3.5 px-6">Points</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Verified Date</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rewards.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">
                      {r.user?.name}
                      <span className="block text-[10px] text-slate-400 capitalize">
                        {r.user?.role} • {r.user?.email}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-800">
                      {r.reason}
                      {r.reversalReason && (
                        <span className="block text-[10px] text-rose-600 mt-0.5">
                          Reversal: {r.reversalReason}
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
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6 text-right">
                      {r.status === 'AWARDED' ? (
                        <button
                          onClick={() => {
                            setSelectedReward(r);
                            setReversalReason('');
                            setReverseModalOpen(true);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                        >
                          Reverse Reward
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Settled</span>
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
          icon={Award}
          title="No reward transactions found"
          description="Verified activities automatically generate reward records."
        />
      )}

      {/* Reversal Modal */}
      <Modal
        isOpen={reverseModalOpen}
        onClose={() => setReverseModalOpen(false)}
        title="Reverse Reward Points"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReverseReward} className="space-y-4">
          <p className="text-xs text-slate-600">
            Reverse <strong>{selectedReward?.points} points</strong> awarded to{' '}
            <strong>{selectedReward?.user?.name}</strong>. Points will be subtracted from their current balance and logged in the audit trail.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Mandatory Reversal Justification *
            </label>
            <textarea
              rows="3"
              required
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              placeholder="e.g. Duplicate claim discovered, food deemed unsuitable upon audit, administrative correction."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
            ></textarea>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setReverseModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs"
            >
              Confirm Reversal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
