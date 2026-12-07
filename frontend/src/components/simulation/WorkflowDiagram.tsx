import React from 'react';
import { 
  Users, 
  ScanLine, 
  Clock, 
  Stethoscope, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  Search
} from 'lucide-react';
import type { SimulationStatusResponse } from '../../types';

interface WorkflowDiagramProps {
  status: SimulationStatusResponse | null;
}

export const WorkflowDiagram: React.FC<WorkflowDiagramProps> = ({ status }) => {
  const isRunning = status?.is_running && !status?.is_paused;
  const isTraditional = status?.scenario === 'Traditional Manual';

  return (
    <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 shadow-lg space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1f3056] pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <ScanLine className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <span>Interactive Clinical Workflow Pipeline</span>
              {isRunning && (
                <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              )}
            </h3>
            <span className="text-[11px] text-slate-400">
              Live multi-agent case tracking across intake, AI screening, triage queues, consultation, and follow-up
            </span>
          </div>
        </div>

        {/* Pathway Legend */}
        <div className="flex items-center gap-3 text-[11px] font-mono">
          <div className="flex items-center gap-1.5 text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            <span>Pathway A: AI-Assisted</span>
          </div>
          <div className="flex items-center gap-1.5 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span>Pathway B: Manual Review</span>
          </div>
        </div>
      </div>

      {/* Workflow Steps Grid */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 pt-1 items-stretch">
        {/* Step 1: Arrival & Registration */}
        <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex flex-col justify-between relative group hover:border-cyan-500/40 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Users className="h-3 w-3 text-cyan-400" />
              <span>1. Arrival &amp; Reg</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#0d1527] border border-[#1f3056] text-slate-300">
              {status?.total_arrivals ?? 0}
            </span>
          </div>
          <div className="space-y-1">
            <div className="text-base font-bold text-slate-100">
              {status?.total_arrivals ?? 0} Total
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>Real CV: <strong className="text-cyan-300">{status?.real_cv_cases_count ?? 0}</strong></span>
              <span>Synth: <strong className="text-purple-300">{status?.synthetic_cases_count ?? 0}</strong></span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#1f3056]/50 text-[10px] text-slate-400">
            Patient Agent registers &amp; submits radiograph
          </div>
          <div className="hidden md:block absolute -right-2 top-1/2 -translate-y-1/2 z-10 text-[#1f3056]">
            <ArrowRight className="h-4 w-4" />
          </div>
        </div>

        {/* Step 2: AI Screening Agent */}
        <div className={`rounded-lg border p-3 flex flex-col justify-between relative group transition-colors ${
          isTraditional ? 'border-slate-700 bg-[#16223d]/30 opacity-70' : 'border-cyan-500/30 bg-cyan-950/20'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1">
              <ScanLine className="h-3 w-3 text-cyan-400" />
              <span>2. AI Screening</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#0d1527] border border-cyan-500/30 text-cyan-300">
              {isTraditional ? 'Bypassed' : 'YOLOv8s'}
            </span>
          </div>
          <div className="space-y-1">
            <div className="text-sm font-semibold text-slate-100">
              {isTraditional ? 'Bypassed in Manual Clinic' : 'Confidence-Based Routing'}
            </div>
            <p className="text-[10px] text-slate-300 leading-tight">
              {isTraditional 
                ? 'All patients bypass AI screening to establish baseline'
                : 'Filters high confidence candidate detections vs manual flags'}
            </p>
          </div>
          <div className="mt-3 pt-2 border-t border-[#1f3056]/50 text-[10px] text-cyan-300/80 font-mono">
            Triage Agent routes to designated queue
          </div>
          <div className="hidden md:block absolute -right-2 top-1/2 -translate-y-1/2 z-10 text-[#1f3056]">
            <ArrowRight className="h-4 w-4" />
          </div>
        </div>

        {/* Step 3: Triage Queues (Split) */}
        <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex flex-col justify-between relative group hover:border-cyan-500/40 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Clock className="h-3 w-3 text-amber-400" />
              <span>3. Active Queues</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#0d1527] border border-[#1f3056] text-amber-300">
              {status?.waiting_in_queue ?? 0} Wait
            </span>
          </div>

          <div className="space-y-2">
            {/* AI Queue Box */}
            <div className="rounded p-1.5 bg-[#0d1527] border border-cyan-500/30 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-cyan-300">
                <Sparkles className="h-3 w-3 text-cyan-400" />
                <span className="text-[11px]">AI-Assisted Queue</span>
              </div>
              <span className="font-mono text-xs font-bold text-cyan-300">
                {status?.ai_assisted_queue ?? 0}
              </span>
            </div>

            {/* Manual Queue Box */}
            <div className="rounded p-1.5 bg-[#0d1527] border border-amber-500/30 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-amber-300">
                <Search className="h-3 w-3 text-amber-400" />
                <span className="text-[11px]">Manual Review Queue</span>
              </div>
              <span className="font-mono text-xs font-bold text-amber-300">
                {status?.manual_review_queue ?? 0}
              </span>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-[#1f3056]/50 text-[10px] text-slate-400">
            Clinic Coordinator Agent manages assignment
          </div>
          <div className="hidden md:block absolute -right-2 top-1/2 -translate-y-1/2 z-10 text-[#1f3056]">
            <ArrowRight className="h-4 w-4" />
          </div>
        </div>

        {/* Step 4: Doctor Consultation */}
        <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex flex-col justify-between relative group hover:border-cyan-500/40 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Stethoscope className="h-3 w-3 text-emerald-400" />
              <span>4. Doctor Review</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#0d1527] border border-emerald-500/30 text-emerald-300">
              {status?.under_consultation ?? 0} Active
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="text-base font-bold text-slate-100 flex items-center justify-between">
              <span>{status?.busy_doctors ?? 0} Busy</span>
              <span className="text-xs text-slate-400 font-normal">/ {status?.active_doctors_count ?? 0} Doctors</span>
            </div>
            <div className="text-[10px] text-slate-300">
              Doctors validate findings &amp; record clinical decisions
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-[#1f3056]/50 text-[10px] text-emerald-400/90 font-mono">
            {status?.available_doctors ?? 0} available for next case
          </div>
          <div className="hidden md:block absolute -right-2 top-1/2 -translate-y-1/2 z-10 text-[#1f3056]">
            <ArrowRight className="h-4 w-4" />
          </div>
        </div>

        {/* Step 5: Follow-up & Completed */}
        <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex flex-col justify-between group hover:border-cyan-500/40 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-cyan-400" />
              <span>5. Completion</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#0d1527] border border-cyan-500/30 text-cyan-300">
              {status?.completed_patients ?? 0} Done
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="text-base font-bold text-cyan-300">
              {status?.completed_patients ?? 0} Discharged
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>Pending Follow-up:</span>
              <strong className="text-amber-300 font-mono">{status?.pending_followup ?? 0}</strong>
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-[#1f3056]/50 text-[10px] text-slate-400">
            Follow-up Agent schedules ongoing care
          </div>
        </div>
      </div>
    </div>
  );
};
