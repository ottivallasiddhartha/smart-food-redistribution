import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import { ShieldCheck, Search, Filter, Clock, Terminal } from 'lucide-react';

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (actionFilter !== 'ALL') params.append('action', actionFilter);

      const res = await api.get(`/admin/audit-logs?${params.toString()}`);
      if (res.data.success) {
        setLogs(res.data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLogs();
  };

  const actionColors = {
    USER_SUSPENDED: 'bg-rose-100 text-rose-800 border-rose-200',
    USER_ACTIVATED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    ROLE_CHANGED: 'bg-blue-100 text-blue-800 border-blue-200',
    LISTING_MODERATED: 'bg-amber-100 text-amber-800 border-amber-200',
    LISTING_CANCELLED: 'bg-rose-100 text-rose-800 border-rose-200',
    REWARD_AWARDED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    REWARD_REVERSED: 'bg-rose-100 text-rose-800 border-rose-200',
    REWARD_RULE_CREATED: 'bg-purple-100 text-purple-800 border-purple-200',
    REWARD_RULE_UPDATED: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    SETTINGS_UPDATED: 'bg-slate-100 text-slate-800 border-slate-200',
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Security Trail
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Administrative Audit Logs
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Tamper-evident record of all administrative actions, status reversals, and configuration edits.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit descriptions, targets, actors..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
            >
              <option value="ALL">All Administrative Actions</option>
              <option value="USER_SUSPENDED">USER_SUSPENDED</option>
              <option value="USER_ACTIVATED">USER_ACTIVATED</option>
              <option value="ROLE_CHANGED">ROLE_CHANGED</option>
              <option value="LISTING_MODERATED">LISTING_MODERATED</option>
              <option value="REWARD_REVERSED">REWARD_REVERSED</option>
              <option value="REWARD_RULE_CREATED">REWARD_RULE_CREATED</option>
              <option value="SETTINGS_UPDATED">SETTINGS_UPDATED</option>
            </select>
          </div>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner message="Querying security audit logs..." />
      ) : logs.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Timestamp</th>
                  <th className="py-3.5 px-6">Action</th>
                  <th className="py-3.5 px-6">Administrator</th>
                  <th className="py-3.5 px-6">Target</th>
                  <th className="py-3.5 px-6">Description</th>
                  <th className="py-3.5 px-6">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleDateString()} {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                          actionColors[log.action] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-semibold text-slate-800">
                      {log.admin?.name || 'Administrator'}
                    </td>
                    <td className="py-4 px-6 font-mono text-[11px] text-slate-500">
                      {log.targetType} {log.targetId ? `(${log.targetId.slice(-6)})` : ''}
                    </td>
                    <td className="py-4 px-6 text-slate-900 font-medium max-w-sm">
                      {log.description}
                    </td>
                    <td className="py-4 px-6 font-mono text-[11px] text-slate-400">
                      {log.ipAddress || '127.0.0.1'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={ShieldCheck}
          title="No audit logs found"
          description="Administrative actions will appear here automatically."
        />
      )}
    </div>
  );
}
