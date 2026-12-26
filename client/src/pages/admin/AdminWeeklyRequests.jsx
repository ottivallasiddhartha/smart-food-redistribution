import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock3, RefreshCw, Save } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

const formatDate = (value) => new Date(value).toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata',
  dateStyle: 'medium',
  timeStyle: 'short',
});

export default function AdminWeeklyRequests() {
  const [recipients, setRecipients] = useState([]);
  const [requests, setRequests] = useState([]);
  const [week, setWeek] = useState(null);
  const [limits, setLimits] = useState({});
  const [reachedOnly, setReachedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/weekly-requests');
      const data = response.data;
      setRecipients(data.recipients || []);
      setRequests(data.requests || []);
      setWeek(data.week || null);
      setLimits(Object.fromEntries((data.recipients || []).map((recipient) => [
        recipient.id,
        String(recipient.limit),
      ])));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load weekly recipient request usage.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const visibleRecipients = useMemo(
    () => reachedOnly ? recipients.filter((recipient) => recipient.reached) : recipients,
    [recipients, reachedOnly]
  );

  const updateLimit = async (recipientId) => {
    setError('');
    setMessage('');
    const limit = Number(limits[recipientId]);
    if (!Number.isInteger(limit) || limit < 0 || limit > 1000) {
      setError('Enter a whole-number limit between 0 and 1000.');
      return;
    }
    setSavingId(recipientId);
    try {
      const response = await api.put(`/admin/weekly-requests/${recipientId}/limit`, { limit });
      setMessage(response.data.message);
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update this recipient limit.');
    } finally {
      setSavingId('');
    }
  };

  if (loading) return <LoadingSpinner message="Loading weekly request management..." size="large" />;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Administration</span>
          <h1 className="text-2xl font-black text-slate-900">Weekly Request Management</h1>
          <p className="mt-1 text-xs text-slate-500">
            Set per-recipient limits and review this week&apos;s request usage and history.
          </p>
        </div>
        <button type="button" onClick={loadData} className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:self-auto">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </header>

      {week && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
          Current week begins {week.weekStartDate} (Asia/Kolkata). Usage resets {formatDate(week.nextReset)}.
          Submitted requests count toward the limit even if later rejected or cancelled.
        </div>
      )}
      {message && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"><CheckCircle2 className="h-4 w-4" />{message}</div>}
      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertCircle className="h-4 w-4" />{error}</div>}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900">Recipients and weekly limits</h2>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <input type="checkbox" checked={reachedOnly} onChange={(event) => setReachedOnly(event.target.checked)} className="rounded text-emerald-600 focus:ring-emerald-500" />
            Show only recipients at their limit
          </label>
        </div>
        {visibleRecipients.length ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs text-slate-600">
                <thead className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Recipient / NGO</th>
                    <th className="px-4 py-3">Requests used</th>
                    <th className="px-4 py-3">Remaining</th>
                    <th className="px-4 py-3">Weekly limit</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRecipients.map((recipient) => (
                    <tr key={recipient.id}>
                      <td className="px-4 py-3">
                        <span className="block font-bold text-slate-900">{recipient.organizationName || recipient.name}</span>
                        <span className="text-[11px] text-slate-500">{recipient.email} · {recipient.organizationType}</span>
                      </td>
                      <td className="px-4 py-3 font-semibold">{recipient.used}</td>
                      <td className="px-4 py-3">{recipient.remaining}</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          max="1000"
                          step="1"
                          value={limits[recipient.id] ?? recipient.limit}
                          onChange={(event) => setLimits((current) => ({ ...current, [recipient.id]: event.target.value }))}
                          aria-label={`Weekly request limit for ${recipient.organizationName || recipient.name}`}
                          className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        {recipient.reached
                          ? <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-1 font-bold text-rose-700"><AlertCircle className="h-3 w-3" /> Limit reached</span>
                          : <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 font-bold text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Available</span>}
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" disabled={savingId === recipient.id} onClick={() => updateLimit(recipient.id)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                          <Save className="h-3.5 w-3.5" />{savingId === recipient.id ? 'Saving...' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            {reachedOnly ? 'No recipients have reached their weekly limit.' : 'No recipients registered.'}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">This week&apos;s request history</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{requests.length} requests</span>
        </div>
        {requests.length ? (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[650px] text-left text-xs text-slate-600">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Food listing</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((request) => (
                  <tr key={request._id}>
                    <td className="px-4 py-3">
                      <span className="block font-semibold text-slate-800">{request.recipient?.organizationName || request.recipient?.name}</span>
                      <span className="text-[10px] text-slate-500">{request.recipient?.email}</span>
                    </td>
                    <td className="px-4 py-3">{request.listing?.foodName || 'Listing unavailable'}</td>
                    <td className="px-4 py-3">{request.requestedQuantity} {request.listing?.unit}</td>
                    <td className="px-4 py-3">{request.status}</td>
                    <td className="px-4 py-3">{formatDate(request.requestTime)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            <Clock3 className="mx-auto mb-2 h-5 w-5 text-slate-300" />
            No requests submitted this week.
          </div>
        )}
      </section>
    </div>
  );
}
