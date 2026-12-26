import React from 'react';
import { ShieldCheck, HeartHandshake, Leaf, Award, CheckCircle2 } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-12">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          About The Initiative
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900">
          Smart Food Redistribution & Reward System
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Bridging the gap between commercial food surplus and vulnerable community nutritional needs with transparent technology.
        </p>
      </div>

      {/* Purpose & Vision Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <Leaf className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Waste Prevention</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Every year, billions of tons of edible food end up in landfills. Our platform provides caterers, restaurants, and supermarkets with an instant channel to divert surplus food to those in need.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Community Nourishment</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Shelters, NGOs, and community kitchens get real-time discovery of nutritious prepared meals and groceries, scored for travel feasibility and portion compatibility.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Tangible Recognition</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Instead of empty promises, donors, recipients, and volunteers receive verified, audit-logged reward points for every successful completed redistribution.
          </p>
        </div>
      </div>

      {/* Food Safety Commitment */}
      <div className="p-8 rounded-3xl bg-emerald-50/80 border border-emerald-200/80 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-600 text-white rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-emerald-950">Food Safety & Operational Integrity</h2>
            <p className="text-xs text-emerald-800">Non-negotiable protocols governing all redistributions</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-700 pt-2">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span><strong>Mandatory Safety Acknowledgement:</strong> Donors must formally certify safety before listing.</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span><strong>Automated Expiration Locks:</strong> Listings automatically lock out requests once the window expires.</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span><strong>Privacy Protection:</strong> Contact details are shielded until a request is officially approved.</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span><strong>Two-Way Verification:</strong> Both recipient and donor must confirm handover before transactions complete.</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-emerald-200 text-[11px] text-slate-600 leading-relaxed">
          <strong>Important Institutional Guidance:</strong> This software facilitates coordination and tracking. In accordance with applicable local, state, and institutional food safety guidelines, physical inspection of packaging, temperature, and sensory hygiene remains the primary responsibility of on-site coordinators.
        </div>
      </div>
    </div>
  );
}
