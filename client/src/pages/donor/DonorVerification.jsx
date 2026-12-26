import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Clock3, ShieldCheck, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const ID_TYPES = ['Aadhaar Card', 'PAN Card', 'Voter ID', 'Driving Licence', 'Passport'];

export default function DonorVerification() {
  const { user, refreshUser } = useAuth();
  const [governmentIdType, setGovernmentIdType] = useState(user?.governmentId?.type || ID_TYPES[0]);
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const verification = user?.governmentId || { status: 'Pending' };
  const isApproved = verification.status === 'Approved';
  const canSubmit = !isApproved && (verification.status === 'Rejected' || !verification.submittedAt);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!document) {
      setError('Choose an ID document image to upload.');
      return;
    }
    if (document.size > 5 * 1024 * 1024) {
      setError('Government ID image must be 5 MB or smaller.');
      return;
    }

    const formData = new FormData();
    formData.append('governmentIdType', governmentIdType);
    formData.append('governmentIdDocument', document);

    setLoading(true);
    try {
      await api.post('/government-id/me', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshUser();
      setDocument(null);
      setMessage('Your ID has been submitted and is pending admin review.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to submit your government ID.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link to="/donor/dashboard" className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <span className="block text-xs font-bold uppercase tracking-wider text-emerald-600">Donor Account</span>
        <h1 className="text-2xl font-black text-slate-900">Government ID Verification</h1>
        <p className="mt-1 text-xs text-slate-500">Food donations are enabled after an administrator approves your submitted ID.</p>
      </div>

      <section className={`rounded-2xl border p-5 ${isApproved ? 'border-emerald-200 bg-emerald-50' : verification.status === 'Rejected' ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50'}`}>
        <div className="flex items-start gap-3">
          {isApproved
            ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            : verification.status === 'Rejected'
              ? <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
              : <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />}
          <div>
            <h2 className="text-sm font-bold text-slate-900">Status: {verification.status || 'Pending'}</h2>
            <p className="mt-1 text-xs text-slate-600">
              {isApproved
                ? 'Your account is approved to create food donations.'
                : verification.status === 'Rejected'
                  ? verification.rejectionReason || 'Please upload a replacement document.'
                  : verification.submittedAt
                    ? 'Your document is waiting for admin review.'
                    : 'Submit one supported government ID to begin verification.'}
            </p>
            {verification.type && <p className="mt-2 text-[11px] font-semibold text-slate-600">Submitted ID type: {verification.type}</p>}
          </div>
        </div>
      </section>

      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{message}</div>}
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}

      {canSubmit && (
        <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <p className="text-xs leading-relaxed text-slate-600">
              Upload a clear image of your ID. The document is kept in private database storage and is only available to authorized administrators for review. Do not enter your ID number; for Aadhaar, mask all but the last four digits before uploading.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-bold text-slate-700">
              Government ID type
              <select
                value={governmentIdType}
                onChange={(event) => setGovernmentIdType(event.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal"
              >
                {ID_TYPES.map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold text-slate-700">
              Document image
              <input
                required
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setDocument(event.target.files?.[0] || null)}
                className="mt-1 block w-full rounded-xl border border-slate-200 px-2 py-2 text-[11px] font-normal file:mr-2 file:rounded-lg file:border-0 file:bg-emerald-100 file:px-2 file:py-1 file:text-[11px] file:font-bold file:text-emerald-800"
              />
              <span className="mt-1 block text-[10px] font-normal text-slate-500">JPEG, PNG, or WebP; maximum 5 MB.</span>
            </label>
          </div>
          <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
            <Upload className="h-4 w-4" />
            {loading ? 'Uploading...' : verification.status === 'Rejected' ? 'Resubmit ID for Review' : 'Submit ID for Review'}
          </button>
        </form>
      )}
    </div>
  );
}
