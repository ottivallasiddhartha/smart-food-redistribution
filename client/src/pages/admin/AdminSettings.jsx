import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Settings, Sparkles, CheckCircle2, AlertCircle, Save } from 'lucide-react';

export default function AdminSettings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Form states
  const [platformName, setPlatformName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [allowRegistration, setAllowRegistration] = useState(true);

  // Matching Weights
  const [wAvail, setWAvail] = useState(30);
  const [wLoc, setWLoc] = useState(25);
  const [wQty, setWQty] = useState(20);
  const [wCat, setWCat] = useState(15);
  const [wTime, setWTime] = useState(10);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await api.get('/admin/settings');
        if (res.data.success) {
          const s = res.data.settings;
          setSettings(s);
          setPlatformName(s.platformName || 'Smart Food Redistribution & Reward System');
          setSupportEmail(s.supportEmail || 'support@smartfood.org');
          setAllowRegistration(s.allowPublicRegistration !== false);

          if (s.matchingWeights) {
            setWAvail(s.matchingWeights.availability || 30);
            setWLoc(s.matchingWeights.location || 25);
            setWQty(s.matchingWeights.quantity || 20);
            setWCat(s.matchingWeights.category || 15);
            setWTime(s.matchingWeights.timing || 10);
          }
        }
      } catch (err) {
        setError('Failed to load system settings.');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const totalWeight =
    Number(wAvail || 0) +
    Number(wLoc || 0) +
    Number(wQty || 0) +
    Number(wCat || 0) +
    Number(wTime || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (totalWeight !== 100) {
      return setError(`Smart matching weights must sum to exactly 100%. Current sum: ${totalWeight}%.`);
    }

    try {
      setSaving(true);
      const res = await api.put('/admin/settings', {
        platformName,
        supportEmail,
        allowPublicRegistration: allowRegistration,
        matchingWeights: {
          availability: Number(wAvail),
          location: Number(wLoc),
          quantity: Number(wQty),
          category: Number(wCat),
          timing: Number(wTime),
        },
      });

      if (res.data.success) {
        setMessage('Platform configuration and smart match weights saved successfully.');
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading configuration settings..." />;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Global Tuning
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Algorithm & Platform Settings
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Adjust the smart matching formula weights and platform operational parameters.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Smart Match Algorithm Tuning Card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Smart Match Score Weights (Sum: 100%)
                </h3>
                <p className="text-xs text-slate-500">
                  Control the algorithmic heuristic weights for food discovery ranking.
                </p>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                totalWeight === 100
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800 animate-pulse'
              }`}
            >
              Current Sum: {totalWeight}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Availability Window Weight (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={wAvail}
                onChange={(e) => setWAvail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Standard default: 30% (Urgency and hours until expiration)
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Location & Proximity Weight (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={wLoc}
                onChange={(e) => setWLoc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Standard default: 25% (Distance / local city radius)
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Quantity Compatibility Weight (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={wQty}
                onChange={(e) => setWQty(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Standard default: 20% (Batch portion compatibility)
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Food Category Weight (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={wCat}
                onChange={(e) => setWCat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Standard default: 15% (Nutritional staple priority)
              </span>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Preparation Freshness / Request Timing (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={wTime}
                onChange={(e) => setWTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none max-w-sm"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Standard default: 10% (Listing age and preparation recency)
              </span>
            </div>
          </div>
        </div>

        {/* Platform Identity Settings */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 sm:p-8 space-y-4">
          <h3 className="font-bold text-slate-900 text-base border-b border-slate-100 pb-3">
            Platform Identity & Governance
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                System Platform Name
              </label>
              <input
                type="text"
                required
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Support Email
              </label>
              <input
                type="email"
                required
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Save CTA */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving || totalWeight !== 100}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-101 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
