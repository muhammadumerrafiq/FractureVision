import React, { useState } from 'react';
import { 
  Users, 
  Sparkles, 
  Search, 
  Stethoscope, 
  CalendarCheck, 
  CheckCircle2
} from 'lucide-react';
import type { PatientModel } from '../../types';

interface PatientQueueTableProps {
  patients: PatientModel[];
}

type QueueTab = 'ALL' | 'AI_QUEUE' | 'MANUAL_QUEUE' | 'CONSULTATION' | 'FOLLOWUP' | 'COMPLETED';

export const PatientQueueTable: React.FC<PatientQueueTableProps> = ({ patients }) => {
  const [activeTab, setActiveTab] = useState<QueueTab>('ALL');
  const [search, setSearch] = useState<string>('');

  const filterPatients = () => {
    return patients.filter((p) => {
      // Tab filter
      if (activeTab === 'AI_QUEUE' && p.workflow_state !== 'Awaiting AI-Assisted Review') return false;
      if (activeTab === 'MANUAL_QUEUE' && p.workflow_state !== 'Awaiting Manual Review') return false;
      if (activeTab === 'CONSULTATION' && p.workflow_state !== 'Under Consultation') return false;
      if (activeTab === 'FOLLOWUP' && p.workflow_state !== 'Awaiting Follow-up') return false;
      if (activeTab === 'COMPLETED' && p.workflow_state !== 'Completed') return false;

      // Text search
      if (search) {
        const q = search.toLowerCase();
        const mId = p.patient_id.toLowerCase().includes(q);
        const mCase = p.case_id.toLowerCase().includes(q);
        const mDoc = p.assigned_doctor_id?.toLowerCase().includes(q);
        const mDec = p.clinical_decision?.toLowerCase().includes(q);
        if (!mId && !mCase && !mDoc && !mDec) return false;
      }
      return true;
    });
  };

  const filtered = filterPatients();

  // Counts
  const aiCount = patients.filter((p) => p.workflow_state === 'Awaiting AI-Assisted Review').length;
  const manualCount = patients.filter((p) => p.workflow_state === 'Awaiting Manual Review').length;
  const consultCount = patients.filter((p) => p.workflow_state === 'Under Consultation').length;
  const followupCount = patients.filter((p) => p.workflow_state === 'Awaiting Follow-up').length;
  const completedCount = patients.filter((p) => p.workflow_state === 'Completed').length;

  return (
    <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 shadow-lg space-y-4">
      {/* Header and Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1f3056] pb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Users className="h-4 w-4 text-cyan-400" />
            <span>Patient Queue &amp; Case Workflow Monitor</span>
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Transparent inspection of individual patient states, source fidelity (Real CV vs Synthetic), priority, and simulated outcomes
          </p>
        </div>

        <input
          type="text"
          placeholder="Search patient ID, case, doctor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-[#16223d] border border-[#1f3056] text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-full sm:w-64"
        />
      </div>

      {/* Queue Filter Tabs */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'ALL'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'bg-[#16223d]/60 text-slate-400 hover:text-slate-200 border border-[#1f3056]'
          }`}
        >
          All Cohort ({patients.length})
        </button>
        <button
          onClick={() => setActiveTab('AI_QUEUE')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'AI_QUEUE'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'bg-[#16223d]/60 text-slate-400 hover:text-slate-200 border border-[#1f3056]'
          }`}
        >
          <Sparkles className="h-3 w-3 text-cyan-400" />
          <span>AI-Assisted Queue ({aiCount})</span>
        </button>
        <button
          onClick={() => setActiveTab('MANUAL_QUEUE')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'MANUAL_QUEUE'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
              : 'bg-[#16223d]/60 text-slate-400 hover:text-slate-200 border border-[#1f3056]'
          }`}
        >
          <Search className="h-3 w-3 text-amber-400" />
          <span>Manual Review Queue ({manualCount})</span>
        </button>
        <button
          onClick={() => setActiveTab('CONSULTATION')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'CONSULTATION'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'bg-[#16223d]/60 text-slate-400 hover:text-slate-200 border border-[#1f3056]'
          }`}
        >
          <Stethoscope className="h-3 w-3 text-emerald-400" />
          <span>Under Consultation ({consultCount})</span>
        </button>
        <button
          onClick={() => setActiveTab('FOLLOWUP')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'FOLLOWUP'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
              : 'bg-[#16223d]/60 text-slate-400 hover:text-slate-200 border border-[#1f3056]'
          }`}
        >
          <CalendarCheck className="h-3 w-3 text-purple-400" />
          <span>Follow-up ({followupCount})</span>
        </button>
        <button
          onClick={() => setActiveTab('COMPLETED')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'COMPLETED'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'bg-[#16223d]/60 text-slate-400 hover:text-slate-200 border border-[#1f3056]'
          }`}
        >
          <CheckCircle2 className="h-3 w-3 text-cyan-400" />
          <span>Completed ({completedCount})</span>
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-[#1f3056]">
        <table className="w-full text-left text-xs text-slate-300 font-sans">
          <thead className="bg-[#16223d] text-[11px] font-mono uppercase tracking-wider text-slate-400 border-b border-[#1f3056]">
            <tr>
              <th className="py-2.5 px-3">Patient ID</th>
              <th className="py-2.5 px-3">Source</th>
              <th className="py-2.5 px-3">Region</th>
              <th className="py-2.5 px-3">Detections</th>
              <th className="py-2.5 px-3">Priority</th>
              <th className="py-2.5 px-3">Wait Time</th>
              <th className="py-2.5 px-3">Assigned Doctor</th>
              <th className="py-2.5 px-3">Simulated Outcome</th>
              <th className="py-2.5 px-3">Current State</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1f3056]/60">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-500">
                  No patients found in this queue state.
                </td>
              </tr>
            ) : (
              filtered.map((patient) => {
                const isReal = patient.case_source === 'Actual CV';
                const isHighPrio = patient.priority === 'High';

                return (
                  <tr key={patient.patient_id} className="hover:bg-[#16223d]/40 transition-colors">
                    {/* Patient ID */}
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-200">
                      {patient.patient_id}
                    </td>

                    {/* Source: Real CV vs Synthetic */}
                    <td className="py-2.5 px-3">
                      {isReal ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                          <Sparkles className="h-2.5 w-2.5" />
                          <span>Real CV</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono text-purple-300 bg-purple-950/40 border border-purple-500/30">
                          Synthetic
                        </span>
                      )}
                    </td>

                    {/* Region */}
                    <td className="py-2.5 px-3 text-slate-300">
                      {patient.region}
                    </td>

                    {/* Detections */}
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {patient.detection_count > 0 ? (
                        <span className="text-cyan-300 font-semibold">
                          {patient.detection_count} box ({((patient.highest_confidence || 0) * 100).toFixed(0)}%)
                        </span>
                      ) : (
                        <span className="text-slate-400">None (0)</span>
                      )}
                    </td>

                    {/* Priority */}
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                        isHighPrio 
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                          : patient.priority === 'Normal'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-slate-700/30 text-slate-400 border-slate-600'
                      }`}>
                        {patient.priority}
                      </span>
                    </td>

                    {/* Wait Time */}
                    <td className="py-2.5 px-3 font-mono">
                      <span className={patient.waiting_time > 25.0 ? 'text-amber-400 font-bold' : 'text-slate-300'}>
                        {patient.waiting_time.toFixed(1)}m
                      </span>
                    </td>

                    {/* Assigned Doctor */}
                    <td className="py-2.5 px-3 text-slate-200 font-mono text-[11px]">
                      {patient.assigned_doctor_id ? (
                        <span className="text-emerald-300">{patient.assigned_doctor_id}</span>
                      ) : (
                        <span className="text-slate-500 italic">Unassigned</span>
                      )}
                    </td>

                    {/* Simulated Clinical Decision */}
                    <td className="py-2.5 px-3 max-w-xs truncate text-[11px]" title={patient.clinical_decision || ''}>
                      {patient.clinical_decision ? (
                        <span className="text-slate-200">
                          {patient.clinical_decision}
                        </span>
                      ) : (
                        <span className="text-slate-500 italic">Pending doctor review</span>
                      )}
                    </td>

                    {/* Workflow State */}
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                        patient.workflow_state === 'Completed'
                          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                          : patient.workflow_state === 'Under Consultation'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-[#16223d] text-slate-300 border-[#1f3056]'
                      }`}>
                        {patient.workflow_state}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
