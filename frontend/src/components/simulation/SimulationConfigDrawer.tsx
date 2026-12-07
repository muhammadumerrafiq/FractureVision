import React, { useState } from 'react';
import { SlidersHorizontal, RotateCcw, Check, X, ShieldAlert } from 'lucide-react';
import type { SimulationConfig } from '../../types';

interface SimulationConfigDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: SimulationConfig;
  onApplyConfig: (newConfig: SimulationConfig) => void;
}

export const SimulationConfigDrawer: React.FC<SimulationConfigDrawerProps> = ({
  isOpen,
  onClose,
  config,
  onApplyConfig,
}) => {
  const [form, setForm] = useState<SimulationConfig>({ ...config });

  if (!isOpen) return null;

  const handleResetDefaults = () => {
    setForm({
      scenario: 'AI-Assisted',
      num_patients: 30,
      num_doctors: 3,
      arrival_rate: 6.0,
      simulation_duration: 480.0,
      ai_confidence_threshold: 0.23,
      ai_assisted_review_duration: 8.0,
      manual_review_duration: 16.0,
      doctor_consultation_duration: 10.0,
      followup_duration: 3.0,
      queue_priority_policy: 'Priority-First',
      random_seed: 42,
      step_size: 1.0,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyConfig(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl rounded-2xl border border-[#1f3056] bg-[#0d1527] shadow-2xl p-6 space-y-6 text-slate-100 font-sans max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1f3056] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Simulation Parameters &amp; Clinical Assumptions
              </h2>
              <p className="text-xs text-slate-400">
                Configure patient cohort, doctor staffing, review durations, and routing thresholds
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[#1f3056] text-slate-400 hover:text-white hover:bg-[#16223d] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Grid of Sliders and Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* 1. Number of Patients */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">Synthetic Patient Cohort:</span>
                <span className="font-mono text-cyan-300 font-bold">{form.num_patients} Patients</span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                step="5"
                value={form.num_patients}
                onChange={(e) => setForm({ ...form, num_patients: parseInt(e.target.value) })}
                className="w-full accent-cyan-400 h-1.5 bg-[#1f3056] rounded-lg cursor-pointer"
              />
              <span className="text-[10px] text-slate-400 block">Total simulated patient visits</span>
            </div>

            {/* 2. Number of Doctors */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">Orthopedic Doctors Staffed:</span>
                <span className="font-mono text-emerald-300 font-bold">{form.num_doctors} Doctors</span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="1"
                value={form.num_doctors}
                onChange={(e) => setForm({ ...form, num_doctors: parseInt(e.target.value) })}
                className="w-full accent-emerald-400 h-1.5 bg-[#1f3056] rounded-lg cursor-pointer"
              />
              <span className="text-[10px] text-slate-400 block">Simultaneous consulting specialists</span>
            </div>

            {/* 3. Arrival Rate */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">Patient Arrival Rate:</span>
                <span className="font-mono text-cyan-300 font-bold">{form.arrival_rate.toFixed(1)} / hr</span>
              </div>
              <input
                type="range"
                min="2.0"
                max="24.0"
                step="1.0"
                value={form.arrival_rate}
                onChange={(e) => setForm({ ...form, arrival_rate: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 h-1.5 bg-[#1f3056] rounded-lg cursor-pointer"
              />
              <span className="text-[10px] text-slate-400 block">Poisson/exponential inter-arrival rate</span>
            </div>

            {/* 4. AI Confidence Threshold */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">AI Confidence Routing Threshold:</span>
                <span className="font-mono text-cyan-300 font-bold">{form.ai_confidence_threshold.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.85"
                step="0.01"
                value={form.ai_confidence_threshold}
                onChange={(e) => setForm({ ...form, ai_confidence_threshold: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 h-1.5 bg-[#1f3056] rounded-lg cursor-pointer"
              />
              <span className="text-[10px] text-slate-400 block">Threshold dividing AI-assisted vs manual review</span>
            </div>

            {/* 5. AI-Assisted Review Duration */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">AI-Assisted Review Duration:</span>
                <span className="font-mono text-cyan-300 font-bold">{form.ai_assisted_review_duration} mins</span>
              </div>
              <input
                type="range"
                min="3.0"
                max="20.0"
                step="1.0"
                value={form.ai_assisted_review_duration}
                onChange={(e) => setForm({ ...form, ai_assisted_review_duration: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 h-1.5 bg-[#1f3056] rounded-lg cursor-pointer"
              />
              <span className="text-[10px] text-slate-400 block">Accelerated review with candidate bounding boxes</span>
            </div>

            {/* 6. Manual Review Duration */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">Manual Review Duration:</span>
                <span className="font-mono text-amber-300 font-bold">{form.manual_review_duration} mins</span>
              </div>
              <input
                type="range"
                min="6.0"
                max="35.0"
                step="1.0"
                value={form.manual_review_duration}
                onChange={(e) => setForm({ ...form, manual_review_duration: parseFloat(e.target.value) })}
                className="w-full accent-amber-400 h-1.5 bg-[#1f3056] rounded-lg cursor-pointer"
              />
              <span className="text-[10px] text-slate-400 block">Full unassisted radiological inspection duration</span>
            </div>

            {/* 7. Queue Priority Policy */}
            <div className="space-y-1.5">
              <span className="font-semibold text-xs text-slate-300 block">Queue Priority Policy:</span>
              <select
                value={form.queue_priority_policy}
                onChange={(e) => setForm({ ...form, queue_priority_policy: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#16223d] border border-[#1f3056] text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-sans"
              >
                <option value="Priority-First">Priority-First (Acute Trauma &gt; Routine)</option>
                <option value="FIFO">First-In, First-Out (Arrival Order)</option>
                <option value="Wait-Escalation">Wait-Escalation (Auto-escalate overdue)</option>
              </select>
              <span className="text-[10px] text-slate-400 block">Triage queue scheduling discipline</span>
            </div>

            {/* 8. Random Seed */}
            <div className="space-y-1.5">
              <span className="font-semibold text-xs text-slate-300 block">Reproducible Random Seed:</span>
              <input
                type="number"
                value={form.random_seed}
                onChange={(e) => setForm({ ...form, random_seed: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-lg bg-[#16223d] border border-[#1f3056] text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
              />
              <span className="text-[10px] text-slate-400 block">Ensures deterministic, repeatable scientific trials</span>
            </div>
          </div>

          <div className="rounded-lg bg-[#16223d]/60 border border-[#1f3056] p-3 text-[10px] text-slate-400 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              These operational values represent simulation modeling assumptions rather than empirical hospital measurements.
            </span>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-[#1f3056]">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1f3056] bg-[#16223d] text-xs font-medium text-slate-300 hover:text-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
              <span>Reset Defaults</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-[#1f3056] text-xs font-medium text-slate-400 hover:text-white hover:bg-[#16223d] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-slate-950 transition-colors shadow-sm"
              >
                <Check className="h-4 w-4" />
                <span>Apply &amp; Re-initialize</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
