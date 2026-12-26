import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Utensils,
  Search,
  CheckCircle,
  Truck,
  Award,
  Sparkles,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default function HowItWorksPage() {
  const [activeTab, setActiveTab] = useState('donor');

  const tabs = [
    { id: 'donor', label: 'For Food Donors' },
    { id: 'recipient', label: 'For Shelters & Recipients' },
    { id: 'volunteer', label: 'For Volunteers' },
    { id: 'admin', label: 'For Administrators' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-12">
      {/* Page Title */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          User Guide
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900">
          How SmartFood Works
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          A seamless, role-based workflow designed to rescue food quickly, coordinate safely, and reward every action.
        </p>
      </div>

      {/* Role Navigation Pills */}
      <div className="flex items-center justify-center gap-2 p-1.5 bg-slate-100 rounded-2xl max-w-lg mx-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all ${
              activeTab === tab.id
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 sm:p-10">
        {activeTab === 'donor' && (
          <div className="space-y-8">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900">Donor Redistribution Flow</h2>
              <p className="text-xs text-slate-500 mt-1">Caterers, restaurants, event organizers, and supermarkets</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 1</span>
                <h3 className="font-bold text-slate-900 text-sm">Post Food Listing</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Specify food name, category, quantity, unit, preparation time, and available pickup window. Confirm the mandatory food safety acknowledgement.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 2</span>
                <h3 className="font-bold text-slate-900 text-sm">Review & Approve Requests</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Shelters submit requests for needed portions. Donor approves request, automatically reserving portions and locking remaining inventory.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 3</span>
                <h3 className="font-bold text-slate-900 text-sm">Confirm Handover & Earn</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upon pickup, verify the recipient's code and click "Confirm Handover". Points are credited automatically to your donor profile!
                </p>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Link
                to="/register?role=donor"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
              >
                Register as Food Donor <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {activeTab === 'recipient' && (
          <div className="space-y-8">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900">Recipient & Shelter Flow</h2>
              <p className="text-xs text-slate-500 mt-1">Shelters, soup kitchens, food banks, and authorized community recipients</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 1</span>
                <h3 className="font-bold text-slate-900 text-sm">Find Matching Food</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Search by food type, category, and location. Our Smart Match score ranks listings based on availability urgency, proximity, and portion suitability.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 2</span>
                <h3 className="font-bold text-slate-900 text-sm">Submit Request</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Specify how many portions/meals your organization can safely accommodate. Add an optional message with intended collection schedule.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 3</span>
                <h3 className="font-bold text-slate-900 text-sm">Collect & Confirm</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Once approved, receive exact pickup instructions and verification code. Click "Confirm Collection" to verify safe handover.
                </p>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Link
                to="/register?role=recipient"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
              >
                Register as Recipient Organization <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {activeTab === 'volunteer' && (
          <div className="space-y-8">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900">Volunteer Logistics Flow</h2>
              <p className="text-xs text-slate-500 mt-1">Community drivers and coordinators assisting transport</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 1</span>
                <h3 className="font-bold text-slate-900 text-sm">Claim Pickup Tasks</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Browse scheduled food redistributions needing courier transport in your area. Accept available tasks to coordinate delivery.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 2</span>
                <h3 className="font-bold text-slate-900 text-sm">Pick up & Transport</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Arrive at donor location with insulated containers. Verify safety seal and transport directly to recipient shelter.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Step 3</span>
                <h3 className="font-bold text-slate-900 text-sm">Confirm Delivery Support</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Mark task collected and delivered. Earn volunteer reward points and climb community milestone leaderboards!
                </p>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Link
                to="/register?role=volunteer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
              >
                Join as Volunteer <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="space-y-8">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900">Administrative Governance</h2>
              <p className="text-xs text-slate-500 mt-1">Platform moderation, rule tuning, audit logs, and analytics</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Feature 1</span>
                <h3 className="font-bold text-slate-900 text-sm">User & Listing Moderation</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Activate/suspend user accounts, moderate food listings, cancel inappropriate items, and override statuses when necessary.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Feature 2</span>
                <h3 className="font-bold text-slate-900 text-sm">Reward Rules Management</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Configure point values for donations, collections, and milestones. Reverse incorrect transactions with mandatory audit notes.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase">Feature 3</span>
                <h3 className="font-bold text-slate-900 text-sm">Analytics & Audit Trail</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  View real database analytics (diversion, response times, volume) and a tamper-evident audit log with admin actions and IP addresses.
                </p>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs"
              >
                Log in to Admin Console <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
