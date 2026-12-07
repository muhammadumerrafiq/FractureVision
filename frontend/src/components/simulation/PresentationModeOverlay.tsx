import React from 'react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  RotateCcw, 
  X, 
  Sparkles, 
  Activity
} from 'lucide-react';
import type { SimulationEvent, ScenarioType } from '../../types';

interface PresentationModeOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  isRunning: boolean;
  isPaused: boolean;
  onPlay: () => void;
  onPause: () => void;
  onNextEvent: () => void;
  onResetDemo: () => void;
  scenario: ScenarioType;
  currentTime: number;
  latestEvent?: SimulationEvent;
  totalPatients: number;
  completedPatients: number;
}

export const PresentationModeOverlay: React.FC<PresentationModeOverlayProps> = ({
  isOpen,
  onClose,
  isRunning,
  isPaused,
  onPlay,
  onPause,
  onNextEvent,
  onResetDemo,
  scenario,
  currentTime,
  latestEvent,
  totalPatients,
  completedPatients,
}) => {
  if (!isOpen) return null;

  // Derive simple human-readable explanation from the latest simulation event
  const getExplanation = () => {
    if (!latestEvent) {
      return {
        stage: "Simulation Ready",
        agent: "Clinic Standby",
        explanation: "The orthopedic clinic simulation is initialized. Click 'Start Presentation' to begin patient intake and observe multi-agent coordination.",
        highlightDept: "Reception",
      };
    }

    const type = latestEvent.event_type;
    const msg = latestEvent.message;

    if (type === 'PATIENT_ARRIVED' || type === 'PATIENT_REGISTERED') {
      return {
        stage: "1. Patient Registration",
        agent: "Patient Agent",
        explanation: `${latestEvent.source_agent || 'Patient Agent'} completed patient intake at the reception desk and submitted the anatomical radiograph into the workflow queue.`,
        highlightDept: "Reception",
      };
    }
    if (type === 'XRAY_SUBMITTED' || type === 'AI_ANALYSIS_STARTED') {
      return {
        stage: "2. Radiological Feature Extraction",
        agent: "AI Screening Agent",
        explanation: `AI Screening Agent launched the YOLOv8s deep learning model to screen the radiograph and calculate candidate fracture bounding boxes.`,
        highlightDept: "Screening",
      };
    }
    if (type === 'AI_ANALYSIS_COMPLETED' || type === 'AI_ASSISTED_CASE') {
      return {
        stage: "3. Fast-Track AI Screening",
        agent: "AI Screening Agent",
        explanation: `AI Screening Agent verified candidate fracture localization above the operational threshold, routing the patient along the expedited AI-assisted review pathway.`,
        highlightDept: "AI_Review",
      };
    }
    if (type === 'MANUAL_REVIEW_REQUIRED') {
      return {
        stage: "3. Triage & Manual Routing",
        agent: "Triage Agent",
        explanation: `Triage Agent routed the case to the Manual Review queue because either no fracture was localized or confidence was borderline, requiring specialist doctor inspection.`,
        highlightDept: "Manual_Review",
      };
    }
    if (type === 'CASE_PRIORITIZED') {
      return {
        stage: "4. Triage Priority Assessment",
        agent: "Triage Agent",
        explanation: `Triage Agent calculated the patient's urgency score based on clinical trauma signs and placed them in the prioritized consultation queue.`,
        highlightDept: "Triage",
      };
    }
    if (type === 'DOCTOR_ASSIGNED') {
      return {
        stage: "5. Workload Coordination",
        agent: "Clinic Coordinator Agent",
        explanation: `Clinic Coordinator Agent evaluated doctor availability and dynamically assigned the patient to an available orthopedic consultation suite.`,
        highlightDept: "Doctors",
      };
    }
    if (type === 'CONSULTATION_STARTED') {
      return {
        stage: "6. Doctor Consultation",
        agent: "Doctor Agent",
        explanation: `Doctor Agent commenced clinical consultation, reviewing the radiograph (with AI annotations when available) and evaluating patient symptoms.`,
        highlightDept: "Doctors",
      };
    }
    if (type === 'CONSULTATION_COMPLETED') {
      return {
        stage: "7. Clinical Outcome",
        agent: "Doctor Agent",
        explanation: `Doctor Agent concluded the consultation and recorded the simulated diagnostic outcome and management decision.`,
        highlightDept: "Doctors",
      };
    }
    if (type === 'FOLLOWUP_SCHEDULED') {
      return {
        stage: "8. Follow-up Administration",
        agent: "Follow-up Agent",
        explanation: `Follow-up Agent scheduled post-consultation radiological follow-up and discharge instructions for the patient.`,
        highlightDept: "Followup",
      };
    }
    if (type === 'PATIENT_COMPLETED') {
      return {
        stage: "9. Patient Journey Complete",
        agent: "Clinic Discharge",
        explanation: `Patient completed all clinical and administrative phases. Total clinic transit time and outcomes recorded for operational analytics.`,
        highlightDept: "Discharge",
      };
    }

    return {
      stage: "Active Clinical Step",
      agent: latestEvent.source_agent || "Clinic Agent",
      explanation: msg,
      highlightDept: "General",
    };
  };

  const exp = getExplanation();

  return (
    <div className="fixed top-0 left-0 right-0 z-40 bg-[#080e1a]/95 backdrop-blur-md border-b-2 border-[#167D83] p-4 shadow-2xl animate-in slide-in-from-top duration-300">
      <div className="max-w-7xl mx-auto space-y-3">
        {/* Top Presentation Bar with Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#167D83]/20 text-[#167D83] border border-[#167D83]/40">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>Class Presentation Mode</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#167D83]/30 text-cyan-200 border border-[#167D83]/50">
                  {scenario}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Live Agent-Based Modeling demonstration • Minute {currentTime.toFixed(1)}m • {completedPatients}/{totalPatients} Patients Completed
              </p>
            </div>
          </div>

          {/* Presentation Action Controls */}
          <div className="flex items-center gap-2">
            {!isRunning || isPaused ? (
              <button
                onClick={onPlay}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition-all"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{isPaused ? 'Resume Presentation' : 'Start Presentation'}</span>
              </button>
            ) : (
              <button
                onClick={onPause}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all"
              >
                <Pause className="h-4 w-4 fill-current" />
                <span>Pause</span>
              </button>
            )}

            <button
              onClick={onNextEvent}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16223d] hover:bg-[#1f3056] border border-[#1e293b] text-xs font-semibold text-cyan-300 transition-colors"
              title="Advance one simulation step to next event"
            >
              <SkipForward className="h-3.5 w-3.5" />
              <span>Next Event</span>
            </button>

            <button
              onClick={onResetDemo}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16223d] hover:bg-[#1f3056] border border-[#1e293b] text-xs font-semibold text-slate-300 transition-colors"
              title="Reset simulation to default presentation cohort"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>

            <button
              onClick={onClose}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-900/60 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
              <span>Exit Presentation</span>
            </button>
          </div>
        </div>

        {/* "What is happening in the simulation?" Context Banner */}
        <div className="rounded-xl border border-[#167D83]/50 bg-[#0d1e2e] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-inner">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[#167D83]/20 text-cyan-300 border border-[#167D83]/40 mt-0.5 shrink-0">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono uppercase font-bold text-cyan-300">
                  What is happening in the simulation?
                </span>
                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-[#18324B] text-cyan-200 border border-cyan-500/30">
                  {exp.stage}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  Agent: <strong className="text-slate-200">{exp.agent}</strong>
                </span>
              </div>
              <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                {exp.explanation}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
