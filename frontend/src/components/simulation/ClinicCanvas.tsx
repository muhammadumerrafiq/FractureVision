import React, { useState } from 'react';
import { 
  Users, 
  ScanLine, 
  Stethoscope, 
  Clock, 
  CheckCircle2, 
  Sparkles, 
  UserCheck, 
  Activity, 
  ShieldAlert
} from 'lucide-react';
import type { 
  PatientModel, 
  SimulationStatusResponse,
  DoctorModel
} from '../../types';
import { PatientDetailModal } from './PatientDetailModal';

interface ClinicCanvasProps {
  status: SimulationStatusResponse | null;
  patients: PatientModel[];
  activePresentationDept?: string;
}

export const ClinicCanvas: React.FC<ClinicCanvasProps> = ({
  status,
  patients,
  activePresentationDept,
}) => {
  const [selectedPatient, setSelectedPatient] = useState<PatientModel | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'real_cv' | 'high_priority'>('all');

  const doctors = status?.doctors || [];
  const isRunning = status?.is_running && !status?.is_paused && !status?.is_completed;
  const isTraditional = status?.scenario === 'Traditional Manual';

  // Filter patients if user toggled filter
  const activePatients = patients.filter((p) => {
    if (filterMode === 'real_cv') return p.case_source === 'Actual CV';
    if (filterMode === 'high_priority') return p.priority === 'High';
    return true;
  });

  // Group patients into the 8 virtual clinic departments based on real simulation state
  const receptionPatients = activePatients.filter(
    (p) => p.workflow_state === 'Arriving' || p.workflow_state === 'Registered'
  );
  const screeningPatients = activePatients.filter(
    (p) => p.workflow_state === 'Awaiting Screening'
  );
  const aiQueuePatients = activePatients.filter(
    (p) => p.workflow_state === 'Awaiting AI-Assisted Review'
  );
  const manualQueuePatients = activePatients.filter(
    (p) => p.workflow_state === 'Awaiting Manual Review'
  );
  const technicalQueuePatients = activePatients.filter(
    (p) => p.workflow_state === 'Awaiting Technical Review' || p.category === 'failed_analysis' || p.category === 'out_of_scope'
  );
  const followupPatients = activePatients.filter(
    (p) => p.workflow_state === 'Awaiting Follow-up'
  );
  const completedPatients = activePatients.filter(
    (p) => p.workflow_state === 'Completed'
  );

  // Render clickable patient token card
  const renderPatientBadge = (p: PatientModel, compact = false) => {
    const isReal = p.case_source === 'Actual CV';
    const hasFracture = p.detection_count > 0;
    const isHighPriority = p.priority === 'High';

    return (
      <button
        key={p.patient_id}
        onClick={() => setSelectedPatient(p)}
        title={`${p.patient_id} (${p.region}) - Wait: ${p.waiting_time.toFixed(1)}m. Click to inspect actual radiograph and case telemetry.`}
        className={`group relative inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-mono transition-all transform hover:scale-105 ${
          isReal
            ? 'border-[#167D83] bg-[#0c1f28] text-cyan-200 hover:border-cyan-400 ring-1 ring-[#167D83]/50 shadow-sm'
            : isHighPriority
            ? 'border-rose-500/60 bg-rose-950/30 text-rose-200 hover:border-rose-400'
            : 'border-[#1e293b] bg-[#0f172a] text-slate-300 hover:border-slate-500'
        }`}
      >
        {/* Glow indicator dot */}
        <span
          className={`h-2 w-2 rounded-full shrink-0 ${
            isReal
              ? 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.9)] animate-pulse'
              : hasFracture
              ? 'bg-rose-400'
              : 'bg-emerald-400'
          }`}
        />
        <span className="font-bold text-[11px]">{p.patient_id}</span>
        {isReal && (
          <span className="text-[9px] px-1 rounded bg-[#167D83]/40 text-cyan-200 font-sans font-bold">
            CV
          </span>
        )}
        {!compact && (
          <span className="text-[10px] text-slate-400 font-sans ml-0.5">
            {p.region[0]}
          </span>
        )}
      </button>
    );
  };

  // Find patient assigned to a particular doctor
  const getDoctorCurrentPatient = (doctor: DoctorModel) => {
    if (!doctor.current_patient_id) return null;
    return patients.find((p) => p.patient_id === doctor.current_patient_id);
  };

  return (
    <div className="rounded-2xl border border-[#1e293b] bg-[#080e1a] p-5 shadow-2xl space-y-6 font-sans">
      {/* Clinic Floorplan Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#167D83]/20 border border-[#167D83]/40 text-[#167D83]">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span>Virtual Orthopedic Outpatient Clinic</span>
              {isRunning && (
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                  SIMULATION ACTIVE
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live floorplan demonstrating patient transit from intake, AI screening, triage queues, doctor consultation suites, follow-up, and discharge.
            </p>
          </div>
        </div>

        {/* Legend & Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[11px] font-mono bg-[#0c1322] px-3 py-1.5 rounded-xl border border-[#1e293b]">
            <span className="flex items-center gap-1.5 text-cyan-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#06b6d4]" />
              Actual CV Case
            </span>
            <span className="flex items-center gap-1.5 text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Fracture Detected
            </span>
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Negative / Routine
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#0c1322] p-1 rounded-xl border border-[#1e293b] text-xs">
            <button
              onClick={() => setFilterMode('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                filterMode === 'all'
                  ? 'bg-[#167D83] text-white font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({patients.length})
            </button>
            <button
              onClick={() => setFilterMode('real_cv')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                filterMode === 'real_cv'
                  ? 'bg-[#167D83] text-white font-bold'
                  : 'text-slate-400 hover:text-cyan-300'
              }`}
            >
              Real CV ({patients.filter((p) => p.case_source === 'Actual CV').length})
            </button>
            <button
              onClick={() => setFilterMode('high_priority')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                filterMode === 'high_priority'
                  ? 'bg-rose-600 text-white font-bold'
                  : 'text-slate-400 hover:text-rose-300'
              }`}
            >
              High Priority ({patients.filter((p) => p.priority === 'High').length})
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 8-ZONE CLINIC FLOORPLAN GRID                             */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* ====================================================== */}
        {/* DEPARTMENT 1: RECEPTION AND REGISTRATION               */}
        {/* ====================================================== */}
        <div className={`rounded-xl border p-4 bg-[#0c1322] flex flex-col justify-between space-y-3 transition-all ${
          activePresentationDept === 'Reception'
            ? 'border-[#167D83] ring-2 ring-[#167D83]/50 shadow-xl'
            : 'border-[#1e293b]'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#167D83]" />
              1. Reception Desk
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#16223d] text-cyan-300 border border-[#1e293b]">
              {receptionPatients.length} Waiting
            </span>
          </div>

          {/* Visual Agent 1: Patient Agent */}
          <div className="p-2.5 rounded-lg bg-[#070b14] border border-[#1e293b] text-[11px] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#167D83]" />
              <span className="font-semibold text-slate-200">Patient Agent</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              {receptionPatients.length > 0 ? 'Registering intake' : 'Standby'}
            </span>
          </div>

          {/* Patient Roster in Reception */}
          <div className="min-h-[90px] p-2 rounded-lg bg-[#070b14] border border-[#1e293b]/70 flex flex-wrap content-start gap-1.5 max-h-36 overflow-y-auto">
            {receptionPatients.length > 0 ? (
              receptionPatients.map((p) => renderPatientBadge(p))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-600 text-[11px] italic">
                Intake desk clear
              </div>
            )}
          </div>

          <span className="text-[10px] text-slate-500 italic block">
            Demographics logged & radiograph uploaded
          </span>
        </div>

        {/* ====================================================== */}
        {/* DEPARTMENT 2: AI X-RAY SCREENING ROOM                  */}
        {/* ====================================================== */}
        <div className={`rounded-xl border p-4 bg-[#0c1322] flex flex-col justify-between space-y-3 transition-all ${
          activePresentationDept === 'Screening'
            ? 'border-[#167D83] ring-2 ring-[#167D83]/50 shadow-xl'
            : isTraditional
            ? 'border-slate-800 opacity-60'
            : 'border-[#1e293b]'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <ScanLine className="w-3.5 h-3.5 text-[#167D83]" />
              2. AI Screening Station
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#18324B] text-cyan-200 border border-cyan-500/40">
              {isTraditional ? 'Bypassed' : 'YOLOv8s'}
            </span>
          </div>

          {/* Visual Agent 2: AI Screening Agent */}
          <div className="p-2.5 rounded-lg bg-[#070b14] border border-[#1e293b] text-[11px] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-semibold text-slate-200">AI Screening Agent</span>
            </div>
            <span className="text-[10px] text-cyan-300 font-mono">
              {isTraditional ? 'Inactive' : screeningPatients.length > 0 ? 'Scanning features' : 'Active'}
            </span>
          </div>

          {/* Patients Awaiting Screening */}
          <div className="min-h-[90px] p-2 rounded-lg bg-[#070b14] border border-[#1e293b]/70 flex flex-wrap content-start gap-1.5 max-h-36 overflow-y-auto">
            {screeningPatients.length > 0 ? (
              screeningPatients.map((p) => renderPatientBadge(p))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-600 text-[11px] italic">
                {isTraditional ? 'Bypassed in Manual Scenario' : 'Scanner idle / ready'}
              </div>
            )}
          </div>

          <span className="text-[10px] text-slate-500 italic block">
            Deep learning candidate localization on Hand & Leg
          </span>
        </div>

        {/* ====================================================== */}
        {/* DEPARTMENT 3: AI-ASSISTED REVIEW ROOM                  */}
        {/* ====================================================== */}
        <div className={`rounded-xl border p-4 bg-[#0c1322] flex flex-col justify-between space-y-3 transition-all ${
          activePresentationDept === 'AI_Review'
            ? 'border-[#167D83] ring-2 ring-[#167D83]/50 shadow-xl'
            : 'border-[#1e293b]'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              3. AI-Assisted Review
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#167D83]/20 text-cyan-200 border border-[#167D83]/40">
              {aiQueuePatients.length} Enqueued
            </span>
          </div>

          {/* Visual Agent 3: Triage Agent Gateway */}
          <div className="p-2.5 rounded-lg bg-[#070b14] border border-[#1e293b] text-[11px] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-semibold text-slate-200">Triage Agent</span>
            </div>
            <span className="text-[10px] text-cyan-300 font-mono">
              Fast-Track Priority
            </span>
          </div>

          {/* Patients in AI Queue */}
          <div className="min-h-[90px] p-2 rounded-lg bg-[#070b14] border border-[#1e293b]/70 flex flex-wrap content-start gap-1.5 max-h-36 overflow-y-auto">
            {aiQueuePatients.length > 0 ? (
              aiQueuePatients.map((p) => renderPatientBadge(p))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-600 text-[11px] italic">
                No high-confidence cases waiting
              </div>
            )}
          </div>

          <span className="text-[10px] text-slate-500 italic block">
            Expedited review with candidate bounding boxes
          </span>
        </div>

        {/* ====================================================== */}
        {/* DEPARTMENT 4: MANUAL REVIEW ROOM                       */}
        {/* ====================================================== */}
        <div className={`rounded-xl border p-4 bg-[#0c1322] flex flex-col justify-between space-y-3 transition-all ${
          activePresentationDept === 'Manual_Review'
            ? 'border-amber-500 ring-2 ring-amber-500/50 shadow-xl'
            : 'border-[#1e293b]'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-amber-400" />
              4. Manual Review Room
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
              {manualQueuePatients.length} Enqueued
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-[#070b14] border border-[#1e293b] text-[11px] flex items-center justify-between">
            <span className="text-slate-400">Review Policy:</span>
            <span className="font-semibold text-amber-300 font-mono text-[10px]">
              {isTraditional ? 'All Cases (Manual)' : 'Negative + Low-Conf'}
            </span>
          </div>

          {/* Patients in Manual Queue */}
          <div className="min-h-[90px] p-2 rounded-lg bg-[#070b14] border border-[#1e293b]/70 flex flex-wrap content-start gap-1.5 max-h-36 overflow-y-auto">
            {manualQueuePatients.length > 0 ? (
              manualQueuePatients.map((p) => renderPatientBadge(p))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-600 text-[11px] italic">
                Manual review queue empty
              </div>
            )}
          </div>

          <span className="text-[10px] text-slate-500 italic block">
            Unassisted doctor radiological inspection
          </span>
        </div>

      </div>

      {/* ======================================================== */}
      {/* SECOND ROW: TECHNICAL REVIEW & DOCTOR CONSULTATION ROOMS */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ====================================================== */}
        {/* DEPARTMENT 5: TECHNICAL IMAGE REVIEW / VERIFICATION    */}
        {/* (Visually separate from normal clinical reviews)       */}
        {/* ====================================================== */}
        <div className="lg:col-span-3 rounded-2xl border border-rose-500/40 bg-[#120a14] p-5 shadow-lg flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-rose-500/20">
            <span className="text-xs font-bold text-rose-300 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              5. Technical Review
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
              {technicalQueuePatients.length} Cases
            </span>
          </div>

          <p className="text-[11px] text-rose-200/90 leading-snug">
            Visually segregated queue for failed image analysis, corrupted files, and out-of-scope anatomical regions requiring technical radiology review.
          </p>

          <div className="min-h-[100px] p-2 rounded-xl bg-[#0a060e] border border-rose-950/80 flex flex-wrap content-start gap-1.5 max-h-44 overflow-y-auto">
            {technicalQueuePatients.length > 0 ? (
              technicalQueuePatients.map((p) => renderPatientBadge(p))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-600 text-[11px] italic">
                No technical exceptions flagged
              </div>
            )}
          </div>

          <span className="text-[10px] text-slate-500 italic block">
            Isolates technical defects without delaying clinical queues
          </span>
        </div>

        {/* ====================================================== */}
        {/* DEPARTMENT 6: ORTHOPEDIC CONSULTATION SUITES (DOCTORS) */}
        {/* ====================================================== */}
        <div className="lg:col-span-9 rounded-2xl border border-[#1e293b] bg-[#0c1322] p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#1e293b]">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-[#167D83]" />
              <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                6. Orthopedic Doctor Consultation Rooms
              </h4>
            </div>

            {/* Visual Agent 4 & 5: Coordinator and Doctors */}
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="text-slate-400">Coordinator:</span>
              <span className="px-2 py-0.5 rounded bg-[#18324B] text-cyan-300 border border-cyan-500/30 font-bold">
                Clinic Coordinator Agent
              </span>
            </div>
          </div>

          {/* Doctor Rooms Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {doctors.map((doc) => {
              const currentPatient = getDoctorCurrentPatient(doc);
              const isBusy = doc.status === 'Busy' && currentPatient;
              const remaining = doc.current_consultation_time_remaining;

              return (
                <div
                  key={doc.doctor_id}
                  className={`rounded-xl border p-3 flex flex-col justify-between space-y-2.5 transition-all ${
                    isBusy
                      ? 'border-[#167D83] bg-[#0c1c28] shadow-md'
                      : 'border-[#1e293b] bg-[#070b14]'
                  }`}
                >
                  {/* Doctor Suite Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-100 text-xs block">
                        {doc.doctor_id} • {doc.name.split(',')[0]}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {doc.specialty}
                      </span>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold flex items-center gap-1 ${
                        isBusy
                          ? 'bg-[#167D83]/30 text-cyan-200 border border-[#167D83]/50'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isBusy ? 'bg-cyan-400 animate-pulse' : 'bg-emerald-400'}`} />
                      {isBusy ? 'Consulting' : 'Available'}
                    </span>
                  </div>

                  {/* Active Consultation Box */}
                  <div className="p-2.5 rounded-lg bg-[#070b14] border border-[#1e293b] text-xs space-y-1.5">
                    {currentPatient ? (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-400">Patient:</span>
                          {renderPatientBadge(currentPatient, true)}
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-slate-400">Time Left:</span>
                          <span className="text-cyan-300 font-bold">{remaining.toFixed(1)}m</span>
                        </div>
                        <div className="w-full bg-[#16223d] h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-[#167D83] h-full rounded-full transition-all"
                            style={{
                              width: `${Math.max(10, Math.min(100, (1 - remaining / 12) * 100))}%`,
                            }}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="py-2 text-center text-slate-600 text-[11px] italic">
                        Ready for next queued case
                      </div>
                    )}
                  </div>

                  {/* Doctor Stats Footer */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-[#1e293b]">
                    <span>Completed: <strong className="text-slate-200">{doc.completed_consultations}</strong></span>
                    <span>AI: <strong className="text-cyan-300">{doc.ai_assisted_reviews_completed}</strong> • Man: <strong className="text-amber-300">{doc.manual_reviews_completed}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* ======================================================== */}
      {/* THIRD ROW: FOLLOW-UP DESK & DISCHARGE AREA               */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* ====================================================== */}
        {/* DEPARTMENT 7: FOLLOW-UP DESK                           */}
        {/* ====================================================== */}
        <div className={`rounded-2xl border p-5 bg-[#0c1322] flex flex-col justify-between space-y-3 transition-all ${
          activePresentationDept === 'Followup'
            ? 'border-[#167D83] ring-2 ring-[#167D83]/50 shadow-xl'
            : 'border-[#1e293b]'
        }`}>
          <div className="flex items-center justify-between pb-2 border-b border-[#1e293b]">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#167D83]" />
              <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                7. Follow-up Desk
              </h4>
            </div>

            {/* Visual Agent 6: Follow-up Agent */}
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="text-slate-400">Agent:</span>
              <span className="px-2 py-0.5 rounded bg-[#18324B] text-cyan-300 border border-cyan-500/30 font-bold">
                Follow-up Agent
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            Coordinates routine post-consultation radiological re-checks, cast evaluations, and outpatient recovery schedules.
          </p>

          {/* Patients Waiting for Followup */}
          <div className="min-h-[80px] p-2 rounded-xl bg-[#070b14] border border-[#1e293b] flex flex-wrap content-start gap-1.5 max-h-36 overflow-y-auto">
            {followupPatients.length > 0 ? (
              followupPatients.map((p) => renderPatientBadge(p))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-600 text-[11px] italic">
                No patients awaiting follow-up scheduling
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1 border-t border-[#1e293b]">
            <span>Scheduled & Completed: <strong className="text-cyan-300">{status?.analytics.completed_followups ?? 0}</strong></span>
            <span>Pending: <strong className="text-amber-300">{followupPatients.length}</strong></span>
          </div>
        </div>

        {/* ====================================================== */}
        {/* DEPARTMENT 8: DISCHARGE / COMPLETED LOUNGE             */}
        {/* ====================================================== */}
        <div className={`rounded-2xl border p-5 bg-[#0c1322] flex flex-col justify-between space-y-3 transition-all ${
          activePresentationDept === 'Discharge'
            ? 'border-emerald-500 ring-2 ring-emerald-500/50 shadow-xl'
            : 'border-[#1e293b]'
        }`}>
          <div className="flex items-center justify-between pb-2 border-b border-[#1e293b]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                8. Completed & Discharged Patients
              </h4>
            </div>

            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              {completedPatients.length} Completed
            </span>
          </div>

          <p className="text-[11px] text-slate-400">
            Patients who have concluded their simulated clinical consultation, received simulated decisions, and completed their clinic journey.
          </p>

          {/* Patients Completed Roster */}
          <div className="min-h-[80px] p-2 rounded-xl bg-[#070b14] border border-[#1e293b] flex flex-wrap content-start gap-1.5 max-h-36 overflow-y-auto">
            {completedPatients.length > 0 ? (
              completedPatients.map((p) => renderPatientBadge(p))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-600 text-[11px] italic">
                No patients completed yet
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1 border-t border-[#1e293b]">
            <span>Avg Total Clinic Time: <strong className="text-emerald-300">{status?.analytics.average_time_in_clinic?.toFixed(1) ?? '0.0'}m</strong></span>
            <span>Throughput: <strong className="text-slate-200">{completedPatients.length}/{patients.length}</strong></span>
          </div>
        </div>

      </div>

      {/* Patient Detail Modal (Triggered on clicking any patient token) */}
      <PatientDetailModal
        patient={selectedPatient}
        isOpen={selectedPatient !== null}
        onClose={() => setSelectedPatient(null)}
      />
    </div>
  );
};
