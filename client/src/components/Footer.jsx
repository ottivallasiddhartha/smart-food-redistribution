import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Heart, Utensils, Award, Leaf } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-12 pb-8 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800">
          {/* Brand & Mission */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center text-white font-bold">
                <Utensils className="w-4 h-4" />
              </div>
              <span className="font-black text-white text-lg tracking-tight">
                SmartFood<span className="text-emerald-500">.</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-md">
              A community-driven digital platform connecting surplus food donors with shelters, community kitchens, and recipients to eliminate food waste while rewarding meaningful sustainability actions.
            </p>
            <div className="flex items-center gap-3 text-xs text-emerald-400 font-medium">
              <span className="flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5" /> Zero Waste
              </span>
              <span className="flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> Impact Points
              </span>
              <span className="flex items-center gap-1">
                <Heart className="w-3.5 h-3.5" /> Community First
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/food" className="hover:text-emerald-400 transition-colors">
                  Available Food
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-emerald-400 transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-emerald-400 transition-colors">
                  About & Sustainability
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-emerald-400 transition-colors">
                  Join as Donor or Shelter
                </Link>
              </li>
            </ul>
          </div>

          {/* Food Safety & Governance */}
          <div>
            <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Safety Standards
            </h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              All surplus food listings require mandatory donor safety confirmation. Physical food inspection and temperature management remain mandatory upon pickup.
            </p>
          </div>
        </div>

        {/* Disclaimer Alert */}
        <div className="mt-6 p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 text-[11px] text-slate-400 leading-relaxed">
          <span className="font-bold text-slate-300">Food Safety Notice:</span> The platform facilitates transparent coordination and matching. It does not replace applicable institutional or municipal food safety requirements. All participants must practice safe transport, hygienic packaging, and visual inspection before consumption.
        </div>

        {/* Copyright */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400">
          <p>© {new Date().getFullYear()} Smart Food Redistribution & Reward System. Built for Design-Build Demonstration.</p>
          <p className="mt-2 sm:mt-0 flex items-center gap-1">
            Engineered with <Heart className="w-3 h-3 text-rose-500 fill-rose-500 inline" /> for community impact
          </p>
        </div>
      </div>
    </footer>
  );
}
