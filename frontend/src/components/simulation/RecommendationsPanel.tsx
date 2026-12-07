import React from 'react';
import { Lightbulb, CheckCircle2, ShieldAlert, ArrowRight } from 'lucide-react';
import type { OperationalSuggestion } from '../../types';

interface RecommendationsPanelProps {
  suggestions: OperationalSuggestion[];
}

export const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({ suggestions }) => {
  const activeSuggestions = suggestions.filter((s) => s.status === 'Active');

  return (
    <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 shadow-lg space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1f3056] pb-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-bold text-slate-100">
            Dynamic Agent Workflow Recommendations &amp; Operational Insights
          </h3>
        </div>
        <span className="text-[10px] font-mono text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-500/30">
          {activeSuggestions.length} Active Operational Suggestions
        </span>
      </div>

      {suggestions.length === 0 ? (
        <div className="py-6 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-1.5">
          <CheckCircle2 className="h-6 w-6 text-emerald-400" />
          <span>Clinic operations running within nominal target boundaries. No bottlenecks detected.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {suggestions.map((sug) => {
            const isActive = sug.status === 'Active';

            return (
              <div
                key={sug.id}
                className={`rounded-xl border p-4 space-y-2.5 transition-all ${
                  isActive
                    ? 'border-amber-500/40 bg-[#1a1715]/80 shadow-sm'
                    : 'border-[#1f3056] bg-[#16223d]/40 opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider block">
                      {sug.responsible_agent}
                    </span>
                    <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                      {sug.title}
                    </h4>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                      isActive
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {sug.status}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {sug.description}
                </p>

                {/* Metric and Condition */}
                <div className="rounded p-2 bg-[#0d1527] border border-[#1f3056] text-[11px] space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Trigger Condition:</span>
                    <span className="text-slate-300 font-mono">{sug.triggering_condition}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Observed Metric:</span>
                    <span className="text-amber-300 font-mono font-bold">{sug.current_observed_metric}</span>
                  </div>
                </div>

                {/* Suggested Action */}
                <div className="pt-1 flex items-start gap-1.5 text-xs text-slate-200">
                  <ArrowRight className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">
                    <strong className="text-amber-300 font-medium">Recommended Action:</strong> {sug.suggested_action}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Advisory Notice */}
      <div className="rounded-lg bg-[#16223d]/40 border border-[#1f3056] p-2.5 text-[10px] text-slate-400 flex items-center gap-2">
        <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0" />
        <span>
          Rule-based operational heuristics model clinic queue management and doctor allocations. These insights do not constitute clinical medical advice.
        </span>
      </div>
    </div>
  );
};
