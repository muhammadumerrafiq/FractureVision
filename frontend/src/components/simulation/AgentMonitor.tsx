import React, { useState } from 'react';
import { 
  Users, 
  ScanLine, 
  GitPullRequest, 
  Stethoscope, 
  Network, 
  CalendarCheck,
  Terminal
} from 'lucide-react';
import type { SimulationEvent, AgentStatusInfo, DoctorModel } from '../../types';

interface AgentMonitorProps {
  agents: AgentStatusInfo[];
  doctors: DoctorModel[];
  events: SimulationEvent[];
  scenario: string;
}

export const AgentMonitor: React.FC<AgentMonitorProps> = ({
  doctors,
  events,
  scenario,
}) => {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Icon mapping for agents
  const getAgentIcon = (role: string) => {
    switch (role) {
      case 'Patient Agent': return Users;
      case 'AI Screening Agent': return ScanLine;
      case 'Triage Agent': return GitPullRequest;
      case 'Doctor Agent': return Stethoscope;
      case 'Clinic Coordinator Agent': return Network;
      case 'Follow-up Agent': return CalendarCheck;
      default: return Terminal;
    }
  };

  const filteredEvents = events.filter((e) => {
    if (filterType !== 'ALL' && e.event_type !== filterType) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchP = e.patient_id?.toLowerCase().includes(term);
      const matchM = e.message.toLowerCase().includes(term);
      const matchA = e.source_agent.toLowerCase().includes(term);
      if (!matchP && !matchM && !matchA) return false;
    }
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 6 Independent Agents Status Panel (Col span 1) */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 shadow-lg space-y-4 lg:col-span-1">
        <div className="flex items-center justify-between border-b border-[#1f3056] pb-3">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-100">Six Autonomous Agents</h3>
          </div>
          <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/30">
            Active Roster
          </span>
        </div>

        <div className="space-y-2.5">
          {/* 1. Patient Agent */}
          <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
              <Users className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Patient Agent</span>
                <span className="text-[10px] font-mono text-emerald-400">Autonomous</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Represents incoming clinic patients, records wait times, and responds to routing states.
              </p>
            </div>
          </div>

          {/* 2. AI Screening Agent */}
          <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
              <ScanLine className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">AI Screening Agent</span>
                <span className="text-[10px] font-mono text-cyan-300">YOLOv8s Driven</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Screens radiographs against operating threshold; routes confident detections to AI-assisted review.
              </p>
            </div>
          </div>

          {/* 3. Triage Agent */}
          <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
              <GitPullRequest className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Triage Agent</span>
                <span className="text-[10px] font-mono text-cyan-300">Priority Engine</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Evaluates clinical urgency and wait-time escalation; deposits cases into appropriate queue.
              </p>
            </div>
          </div>

          {/* 4. Doctor Agents */}
          <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <Stethoscope className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Doctor Agents</span>
                <span className="text-[10px] font-mono text-emerald-300">{doctors.length} Doctors</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Orthopedic specialists who conduct consultations, review AI boxes, and record simulated decisions.
              </p>
            </div>
          </div>

          {/* 5. Clinic Coordinator Agent */}
          <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
              <Network className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Clinic Coordinator Agent</span>
                <span className="text-[10px] font-mono text-purple-300">Orchestrator</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Balances doctor workloads, reallocates doctors when manual queues back up, and manages intake.
              </p>
            </div>
          </div>

          {/* 6. Follow-up Agent */}
          <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-3 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
              <CalendarCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Follow-up Agent</span>
                <span className="text-[10px] font-mono text-slate-300">Post-Consult</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Schedules 2-week clinical appointments, cast reviews, and manages discharge records.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Live Event Stream / Interaction Monitor (Col span 2) */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 shadow-lg space-y-4 lg:col-span-2 flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1f3056] pb-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-slate-100">Live Agent Interaction Stream</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#16223d] border border-[#1f3056] text-slate-300">
                {events.length} Events
              </span>
            </div>

            {/* Filter controls */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search patient, doctor, or keyword..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-2.5 py-1 rounded bg-[#16223d] border border-[#1f3056] text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-44 sm:w-56"
              />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-2 py-1 rounded bg-[#16223d] border border-[#1f3056] text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
              >
                <option value="ALL">All Event Types</option>
                <option value="PATIENT_ARRIVED">Patient Arrived</option>
                <option value="AI_ANALYSIS_COMPLETED">AI Analysis</option>
                <option value="AI_ASSISTED_CASE">AI-Assisted</option>
                <option value="MANUAL_REVIEW_REQUIRED">Manual Review</option>
                <option value="CASE_PRIORITIZED">Prioritized</option>
                <option value="DOCTOR_ASSIGNED">Doctor Assigned</option>
                <option value="CONSULTATION_STARTED">Consultation Started</option>
                <option value="CONSULTATION_COMPLETED">Consultation Done</option>
                <option value="FOLLOWUP_SCHEDULED">Follow-up</option>
                <option value="COORDINATOR_REBALANCING">Rebalancing</option>
              </select>
            </div>
          </div>

          {/* Event Stream Log Box */}
          <div className="mt-4 space-y-2 max-h-[360px] overflow-y-auto pr-1 font-sans text-xs">
            {filteredEvents.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                No events recorded matching the current filter.
              </div>
            ) : (
              filteredEvents.slice().reverse().map((event) => {
                const Icon = getAgentIcon(event.source_agent);
                const isAI = event.event_type.includes('AI_');
                const isManual = event.event_type.includes('MANUAL_');
                const isDoctor = event.event_type.includes('CONSULTATION_');
                const isCoord = event.event_type.includes('COORDINATOR_');

                let badgeColor = 'text-slate-400 bg-slate-800/40 border-slate-700';
                if (isAI) badgeColor = 'text-cyan-300 bg-cyan-950/40 border-cyan-500/30';
                if (isManual) badgeColor = 'text-amber-300 bg-amber-950/40 border-amber-500/30';
                if (isDoctor) badgeColor = 'text-emerald-300 bg-emerald-950/40 border-emerald-500/30';
                if (isCoord) badgeColor = 'text-purple-300 bg-purple-950/40 border-purple-500/30';

                return (
                  <div
                    key={event.event_id}
                    className="p-2.5 rounded-lg border border-[#1f3056]/80 bg-[#16223d]/40 hover:bg-[#16223d] transition-colors flex items-start gap-2.5"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                    <span className="font-mono text-[10px] text-slate-500 shrink-0 mt-0.5">
                      {event.timestamp.toFixed(1)}m
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0 border ${badgeColor}`}>
                      {event.source_agent}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-slate-200 leading-relaxed text-[11px]">
                        {event.message}
                      </p>
                      {event.patient_id && (
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400 font-mono">
                          <span>Patient: <strong className="text-slate-300">{event.patient_id}</strong></span>
                          {event.case_id && (
                            <span>Case: <strong className="text-slate-300">{event.case_id}</strong></span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-[#1f3056] text-[11px] text-slate-400 flex items-center justify-between">
          <span>Active Scenario: <strong className="text-cyan-300">{scenario}</strong></span>
          <span className="font-mono text-[10px] text-slate-500">Autonomous Discrete Event Stream</span>
        </div>
      </div>
    </div>
  );
};
