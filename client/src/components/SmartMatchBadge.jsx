import React, { useState } from 'react';
import { Sparkles, Info, X } from 'lucide-react';

export default function SmartMatchBadge({ matchData, compact = false }) {
  const [showBreakdown, setShowBreakdown] = useState(false);

  if (!matchData) return null;

  const score = matchData.score || 0;
  let bgClass = 'bg-emerald-50 text-emerald-700 border-emerald-300';
  let badgeClass = 'bg-emerald-600 text-white';

  if (score < 50) {
    bgClass = 'bg-slate-50 text-slate-700 border-slate-300';
    badgeClass = 'bg-slate-500 text-white';
  } else if (score < 75) {
    bgClass = 'bg-amber-50 text-amber-700 border-amber-300';
    badgeClass = 'bg-amber-500 text-white';
  }

  return (
    <>
      <div
        onClick={(e) => {
          e.stopPropagation();
          setShowBreakdown(!showBreakdown);
        }}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer hover:shadow-sm transition-all ${bgClass}`}
        title="Click to view algorithmic breakdown"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
        <span>Smart Match:</span>
        <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${badgeClass}`}>
          {score}%
        </span>
        <Info className="w-3 h-3 text-gray-400 hover:text-gray-600 ml-0.5" />
      </div>

      {showBreakdown && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowBreakdown(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-left border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Smart Match Score</h3>
                  <p className="text-xs text-slate-500">Transparent Coordination Algorithm</p>
                </div>
              </div>
              <button
                onClick={() => setShowBreakdown(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-xs uppercase font-bold tracking-wider text-slate-500">
                  Total Match Rating
                </span>
                <p className="text-2xl font-black text-emerald-700">
                  {matchData.matchLabel || `${score}% Match`}
                </p>
                <span className="inline-block mt-0.5 text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  {matchData.rating || 'Recommended'}
                </span>
              </div>
              <div className="text-right text-xs text-slate-500 max-w-[180px]">
                Calculated dynamically from real-time criteria.
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Criteria Breakdown
              </h4>

              {matchData.breakdown && (
                <>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700">⏰ Availability Window</span>
                      <span className="text-emerald-700 font-semibold">
                        {matchData.breakdown.availability.score} / {matchData.breakdown.availability.max} pts
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-1.5 rounded-full"
                        style={{
                          width: `${(matchData.breakdown.availability.score / matchData.breakdown.availability.max) * 100}%`,
                        }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-500">{matchData.breakdown.availability.description}</p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700">📍 Proximity & Area</span>
                      <span className="text-emerald-700 font-semibold">
                        {matchData.breakdown.location.score} / {matchData.breakdown.location.max} pts
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-1.5 rounded-full"
                        style={{
                          width: `${(matchData.breakdown.location.score / matchData.breakdown.location.max) * 100}%`,
                        }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-500">{matchData.breakdown.location.description}</p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700">📦 Quantity Compatibility</span>
                      <span className="text-emerald-700 font-semibold">
                        {matchData.breakdown.quantity.score} / {matchData.breakdown.quantity.max} pts
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-1.5 rounded-full"
                        style={{
                          width: `${(matchData.breakdown.quantity.score / matchData.breakdown.quantity.max) * 100}%`,
                        }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-500">{matchData.breakdown.quantity.description}</p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700">🥗 Category & Dietary Fit</span>
                      <span className="text-emerald-700 font-semibold">
                        {matchData.breakdown.category.score} / {matchData.breakdown.category.max} pts
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-1.5 rounded-full"
                        style={{
                          width: `${(matchData.breakdown.category.score / matchData.breakdown.category.max) * 100}%`,
                        }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-500">{matchData.breakdown.category.description}</p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700">⏱️ Freshness & Preparation</span>
                      <span className="text-emerald-700 font-semibold">
                        {matchData.breakdown.timing.score} / {matchData.breakdown.timing.max} pts
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-1.5 rounded-full"
                        style={{
                          width: `${(matchData.breakdown.timing.score / matchData.breakdown.timing.max) * 100}%`,
                        }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-500">{matchData.breakdown.timing.description}</p>
                  </div>
                </>
              )}
            </div>

            <div className="mt-5 p-3 rounded-lg bg-amber-50/70 border border-amber-200/60 text-[11px] text-amber-800 leading-relaxed">
              <span className="font-bold">Disclaimer:</span> {matchData.disclaimer || 'Smart Match Score is a transparent algorithmic heuristic for coordination convenience and does not constitute a physical guarantee.'}
            </div>

            <div className="mt-4 text-right">
              <button
                type="button"
                onClick={() => setShowBreakdown(false)}
                className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-medium hover:bg-slate-900 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
