import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock3, FileSearch, LoaderCircle, ShieldCheck, XCircle } from 'lucide-react';
import api from '../../services/api';

export default function AdminDonorVerifications() {
  const [verifications, setVerifications] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [documentLoading, setDocumentLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadVerifications = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/donor-verifications?status=Pending');
      setVerifications(response.data.verifications || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load donor verification submissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVerifications();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDocumentUrl('');
      return undefined;
    }
    let active = true;
    let objectUrl = '';
    setDocumentLoading(true);
    setError('');
    api.get(`/admin/donor-verifications/${selectedId}/document`, { responseType: 'blob' })
      .then((response) => {
        objectUrl = URL.createObjectURL(response.data);
        if (active) setDocumentUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load the private ID image.');
      })
      .finally(() => {
        if (active) setDocumentLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedId]);

  const review = async (status) => {
    if (status === 'Rejected' && rejectionReason.trim().length < 5) {
      setError('Enter a rejection reason of at least 5 characters.');
      return;
    }
    setReviewLoading(true);
    setError('');
    setMessage('');
    try {
      await api.put(`/admin/donor-verifications/${selectedId}`, {
        status,
        rejectionReason: status === 'Rejected' ? rejectionReason.trim() : '',
      });
      setMessage(`Donor verification ${status.toLowerCase()}.`);
      setSelectedId('');
      setRejectionReason('');
      await loadVerifications();
    } catch (requestError) {
      setError(requestError.response?.data?.message || `Unable to ${status.toLowerCase()} this verification.`);
    } finally {
      setReviewLoading(false);
    }
  };

  const selected = verifications.find((item) => String(item.id) === selectedId);

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-5">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Administration</span>
        <h1 className="text-2xl font-black text-slate-900">Donor ID Verification</h1>
        <p className="mt-1 text-xs text-slate-500">Review private ID submissions and approve or reject donor access.</p>
      </header>

      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{message}</div>}
      {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}

      <div className="grid gap-5 lg:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.2fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-xs font-bold text-slate-900">Pending submissions</h2>
            <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-800">{verifications.length}</span>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 p-6 text-xs text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading submissions...</div>
          ) : verifications.length ? (
            <ul className="divide-y divide-slate-100">
              {verifications.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => { setSelectedId(String(item.id)); setRejectionReason(''); }}
                    className={`w-full px-4 py-3 text-left hover:bg-slate-50 ${selectedId === String(item.id) ? 'bg-emerald-50' : ''}`}
                  >
                    <span className="block text-xs font-bold text-slate-900">{item.name}</span>
                    <span className="mt-0.5 block text-[11px] text-slate-500">{item.email}</span>
                    <span className="mt-1 block text-[11px] font-semibold text-emerald-700">{item.governmentId.type}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">
              <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-emerald-600" />
              No pending ID submissions.
            </div>
          )}
        </section>

        <section className="min-h-72 rounded-2xl border border-slate-200 bg-white p-5">
          {selected ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{selected.name}</h2>
                <p className="text-xs text-slate-500">{selected.email}{selected.organizationName ? ` · ${selected.organizationName}` : ''}</p>
                <p className="mt-1 text-xs font-semibold text-slate-700">Document: {selected.governmentId.type}</p>
              </div>
              <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {documentLoading ? (
                  <span className="inline-flex items-center gap-2 text-xs text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading private document...</span>
                ) : documentUrl ? (
                  <img src={documentUrl} alt={`Government ID submitted by ${selected.name}`} className="max-h-96 max-w-full object-contain" />
                ) : (
                  <span className="text-xs text-slate-500"><FileSearch className="mr-1 inline h-4 w-4" />Select a submission to view its document.</span>
                )}
              </div>
              <label className="block text-xs font-bold text-slate-700">
                Rejection reason (required when rejecting)
                <textarea
                  rows="2"
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  maxLength={500}
                  className="mt-1 w-full resize-y rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Explain what needs to be corrected..."
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={reviewLoading} onClick={() => review('Approved')} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                  <ShieldCheck className="h-4 w-4" /> {reviewLoading ? 'Saving...' : 'Approve'}
                </button>
                <button type="button" disabled={reviewLoading} onClick={() => review('Rejected')} className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50">
                  <XCircle className="h-4 w-4" /> {reviewLoading ? 'Saving...' : 'Reject'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-60 flex-col items-center justify-center text-center text-xs text-slate-500">
              <Clock3 className="mb-2 h-6 w-6 text-slate-300" />
              Select a pending donor submission to review.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
