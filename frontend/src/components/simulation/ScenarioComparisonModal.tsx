import React, { useState } from 'react';
import { 
  X, 
  BarChart3, 
  CheckCircle2, 
  Download, 
  Loader2, 
  RefreshCw, 
  ShieldAlert, 
  Award
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import type { ScenarioComparisonReport, SimulationConfig } from '../../types';
import { compareScenarios, downloadSimulationCsv, downloadSimulationJson } from '../../services/api';

interface ScenarioComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SimulationConfig;
}

export const ScenarioComparisonModal: React.FC<ScenarioComparisonModalProps> = ({
  isOpen,
  onClose,
  config,
}) => {
  const [report, setReport] = useState<ScenarioComparisonReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const runComparison = async () => {
    setLoading(true);
    setError(null);
    try {
      const rep = await compareScenarios(config);
      setReport(rep);
    } catch (err: any) {
      setError(err.message || 'Failed to execute comparative simulation.');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (isOpen && !report && !loading) {
      runComparison();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Chart data formatted for side-by-side bar chart
  const barData = report ? [
    {
      metric: 'Avg Wait (min)',
      Traditional: report.scenario_analytics.traditional_manual.average_waiting_time,
      'AI-Assisted': report.scenario_analytics.ai_assisted.average_waiting_time,
      'AI+Dynamic': report.scenario_analytics.ai_dynamic_management.average_waiting_time,
    },
    {
      metric: 'Clinic Stay (min)',
      Traditional: report.scenario_analytics.traditional_manual.average_time_in_clinic,
      'AI-Assisted': report.scenario_analytics.ai_assisted.average_time_in_clinic,
      'AI+Dynamic': report.scenario_analytics.ai_dynamic_management.average_time_in_clinic,
    },
    {
      metric: 'Peak Queue',
      Traditional: report.scenario_analytics.traditional_manual.max_queue_length,
      'AI-Assisted': report.scenario_analytics.ai_assisted.max_queue_length,
      'AI+Dynamic': report.scenario_analytics.ai_dynamic_management.max_queue_length,
    },
    {
      metric: 'Completed (pts)',
      Traditional: report.scenario_analytics.traditional_manual.total_patients_completed,
      'AI-Assisted': report.scenario_analytics.ai_assisted.total_patients_completed,
      'AI+Dynamic': report.scenario_analytics.ai_dynamic_management.total_patients_completed,
    },
  ] : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#1f3056] bg-[#0d1527] shadow-2xl p-6 space-y-6 text-slate-100 font-sans">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-[#1f3056] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-100">
                  Research Scenario Evaluation: Three-Way Comparative Analysis
                </h2>
                <p className="text-xs text-slate-400">
                  Controlled scientific benchmark holding patient cohort, arrivals, and doctor capacity constant
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={runComparison}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1f3056] bg-[#16223d] text-xs font-medium text-slate-300 hover:text-white hover:border-cyan-500/50 transition-colors"
              title="Re-run comparison across identical random seed"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
              )}
              <span>Re-run Benchmark</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg border border-[#1f3056] text-slate-400 hover:text-white hover:bg-[#16223d] transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="h-8 w-8 text-cyan-400 animate-spin" />
            <p className="text-sm font-medium text-slate-300">
              Executing Scenario 1 (Manual) → Scenario 2 (AI-Assisted) → Scenario 3 (Dynamic Management)...
            </p>
            <span className="text-xs text-slate-500 font-mono">
              Running identical patient cohorts with seed {config.random_seed}
            </span>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs">
            {error}
          </div>
        ) : report ? (
          <div className="space-y-6">
            {/* Side-by-Side Metric Comparison Table */}
            <div className="overflow-x-auto rounded-xl border border-[#1f3056]">
              <table className="w-full text-left text-xs text-slate-200">
                <thead className="bg-[#16223d] text-[11px] font-mono uppercase tracking-wider text-slate-400 border-b border-[#1f3056]">
                  <tr>
                    <th className="py-3 px-4">Performance Metric</th>
                    <th className="py-3 px-3 text-slate-300">Scenario 1 (Manual Baseline)</th>
                    <th className="py-3 px-3 text-cyan-300">Scenario 2 (AI-Assisted)</th>
                    <th className="py-3 px-3 text-purple-300">Scenario 3 (AI + Dynamic Mgt)</th>
                    <th className="py-3 px-3 text-emerald-400">Optimal Policy</th>
                    <th className="py-3 px-3">Quantitative Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f3056]/60">
                  {report.comparison_table.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#16223d]/40 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-100 block">{row.metric_name}</span>
                        <span className="text-[10px] text-slate-400 leading-tight block mt-0.5">
                          {row.explanation}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-300">
                        {row.traditional_manual} {row.unit}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-cyan-300">
                        {row.ai_assisted} {row.unit}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-purple-300">
                        {row.ai_dynamic_management} {row.unit}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          <Award className="h-3 w-3" />
                          <span>{row.best_scenario}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-emerald-400 font-semibold">
                        {row.pct_improvement}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Graphical Comparison Bar Chart */}
            <div className="rounded-xl border border-[#1f3056] bg-[#16223d]/40 p-5 space-y-3">
              <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-cyan-400" />
                <span>Comparative Performance Visualizer</span>
              </h4>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f3056" />
                    <XAxis dataKey="metric" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0d1527', borderColor: '#1f3056', borderRadius: '8px', fontSize: '11px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    <Bar dataKey="Traditional" name="Scenario 1: Traditional Manual" fill="#64748b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="AI-Assisted" name="Scenario 2: AI-Assisted Clinic" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="AI+Dynamic" name="Scenario 3: AI + Dynamic Mgt" fill="#a855f7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Scientific Synthesis & Methodology */}
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4 space-y-2 text-xs">
              <h4 className="font-bold text-cyan-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                <span>Academic Evaluation Summary</span>
              </h4>
              <p className="text-slate-300 leading-relaxed">
                {report.synthesis_summary}
              </p>
            </div>

            {/* Research Disclaimer & Export Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#1f3056]">
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
                <span>{report.disclaimer}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={downloadSimulationCsv}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16223d] hover:bg-[#1f3056] border border-[#1f3056] text-xs font-medium text-slate-200 transition-colors"
                >
                  <Download className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Export CSV</span>
                </button>
                <button
                  onClick={downloadSimulationJson}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16223d] hover:bg-[#1f3056] border border-[#1f3056] text-xs font-medium text-slate-200 transition-colors"
                >
                  <Download className="h-3.5 w-3.5 text-purple-400" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
