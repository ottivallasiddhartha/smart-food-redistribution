import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { Award, PlusCircle, Edit, Trash2, CheckCircle2, ToggleLeft, ToggleRight } from 'lucide-react';

export default function AdminRewardRules() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [ruleKey, setRuleKey] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [points, setPoints] = useState(10);
  const [targetRole, setTargetRole] = useState('all');
  const [isActive, setIsActive] = useState(true);

  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchRules = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/reward-rules');
      if (res.data.success) {
        setRules(res.data.rules || []);
      }
    } catch (err) {
      console.error('Failed to load reward rules:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const openCreateModal = () => {
    setEditingRule(null);
    setRuleKey('');
    setName('');
    setDescription('');
    setPoints(10);
    setTargetRole('all');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (rule) => {
    setEditingRule(rule);
    setRuleKey(rule.ruleKey);
    setName(rule.name);
    setDescription(rule.description || '');
    setPoints(rule.points);
    setTargetRole(rule.targetRole || 'all');
    setIsActive(rule.isActive);
    setModalOpen(true);
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      if (editingRule) {
        // Update
        const res = await api.put(`/admin/reward-rules/${editingRule._id}`, {
          name,
          description,
          points: Number(points),
          targetRole,
          isActive,
        });
        if (res.data.success) {
          setMessage('Reward rule updated successfully.');
        }
      } else {
        // Create
        const res = await api.post('/admin/reward-rules', {
          ruleKey,
          name,
          description,
          points: Number(points),
          targetRole,
          isActive,
        });
        if (res.data.success) {
          setMessage('New reward rule created successfully.');
        }
      }
      setModalOpen(false);
      fetchRules();
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save rule');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleActive = async (rule) => {
    try {
      const res = await api.put(`/admin/reward-rules/${rule._id}`, {
        isActive: !rule.isActive,
      });
      if (res.data.success) {
        fetchRules();
      }
    } catch (err) {
      alert('Failed to toggle rule state');
    }
  };

  const handleDeleteRule = async (id) => {
    if (!window.confirm('Are you sure you want to delete this custom reward rule?')) return;
    try {
      const res = await api.delete(`/admin/reward-rules/${id}`);
      if (res.data.success) {
        setMessage('Reward rule deleted.');
        fetchRules();
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete rule');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Rule Engine
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Reward Point Rules
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure dynamic point values awarded for donations, rescued food, and volunteer actions.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          + Create Reward Rule
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading rule configurations..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule) => (
            <div
              key={rule._id}
              className={`p-6 rounded-3xl border transition-all ${
                rule.isActive
                  ? 'bg-white border-slate-200 shadow-xs'
                  : 'bg-slate-50/80 border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {rule.ruleKey}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base mt-2">{rule.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {rule.description || 'Applies points when this action is verified.'}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-2xl font-black text-emerald-700">+{rule.points}</span>
                  <span className="block text-[10px] uppercase font-bold text-slate-400">Points</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600 capitalize">
                  Target: <strong>{rule.targetRole}</strong>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(rule)}
                    className="p-1 rounded-lg text-slate-500 hover:text-slate-800"
                    title={rule.isActive ? 'Deactivate rule' : 'Activate rule'}
                  >
                    {rule.isActive ? (
                      <ToggleRight className="w-6 h-6 text-emerald-600" />
                    ) : (
                      <ToggleLeft className="w-6 h-6 text-slate-400" />
                    )}
                  </button>

                  <button
                    onClick={() => openEditModal(rule)}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors inline-flex items-center gap-1"
                  >
                    <Edit className="w-3.5 h-3.5" /> Edit
                  </button>

                  {!rule.isSystemDefault && (
                    <button
                      onClick={() => handleDeleteRule(rule._id)}
                      className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Delete rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Rule Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRule ? `Edit Rule: ${editingRule.name}` : 'Create New Reward Rule'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveRule} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Rule Key (Unique Identifier) *
            </label>
            <input
              type="text"
              required
              disabled={!!editingRule}
              value={ruleKey}
              onChange={(e) => setRuleKey(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
              placeholder="e.g. SPECIAL_EVENT_BONUS"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Rule Display Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Special Holiday Redistribution Bonus"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Points Value *
              </label>
              <input
                type="number"
                min="1"
                required
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Target Role
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
              >
                <option value="all">All Roles</option>
                <option value="donor">Donors</option>
                <option value="recipient">Recipients</option>
                <option value="volunteer">Volunteers</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Rule Description
            </label>
            <textarea
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explanation of how and when this point value is granted..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
            ></textarea>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
            >
              {editingRule ? 'Save Changes' : 'Create Rule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
