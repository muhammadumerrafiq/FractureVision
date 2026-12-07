import React, { useState } from 'react';
import { 
  X, 
  User, 
  Hand, 
  Footprints, 
  Clock, 
  Stethoscope, 
  AlertTriangle, 
  ShieldCheck, 
  Layers,
  Activity
} from 'lucide-react';
import type { PatientModel } from '../../types';

interface PatientDetailModalProps {
  patient: PatientModel | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PatientDetailModal: React.FC<PatientDetailModalProps> = ({
  patient,
  isOpen,
  onClose,
}) => {
  const [showAnnotated, setShowAnnotated] = useState<boolean>(true);

  if (!isOpen || !patient) return null;

  const isRealCv = patient.case_source === 'Actual CV';
  const hasFracture = patient.detection_count > 0;
  const isHighPriority = patient.priority === 'High';

  const category = patient.category || (
    hasFracture && ((patient.highest_confidence ?? 0) >= 0.23) ? 'possible_fracture' :
    hasFracture && ((patient.highest_confidence ?? 0) < 0.23) ? 'low_confidence' :
    'no_fracture_detected'
  );

  const displayImage = showAnnotated && patient.annotated_image 
    ? patient.annotated_image 
    : (patient.original_image || patient.annotated_image);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl bg-[#0c1322] border border-[#167D83]/60 rounded-2xl shadow-2xl shadow-cyan-950/70 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#080e1a] border-b border-[#1e293b] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${
              isRealCv 
                ? 'bg-[#167D83]/20 text-[#167D83] border border-[#167D83]/40' 
                : 'bg-slate-800 text-slate-300 border border-slate-700'
            }`}>
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-100 font-mono">
                  {patient.patient_id}
                </h3>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                  isRealCv 
                    ? 'bg-[#167D83]/30 text-cyan-200 border border-[#167D83]/50 ring-1 ring-cyan-500/30' 
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}>
                  {isRealCv ? 'Actual CV Case' : 'Synthetic Patient'}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                  isHighPriority 
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                    : 'bg-[#18324B] text-cyan-200 border border-cyan-500/30'
                }`}>
                  {patient.priority} Priority
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Case Identifier: <span className="font-mono text-slate-300">{patient.case_id}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 space-y-4 text-xs overflow-y-auto">
          {/* Actual X-Ray Radiograph Preview if available */}
          {displayImage && (
            <div className="rounded-xl border border-[#1e293b] bg-[#070b14] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs pb-1 border-b border-[#1e293b]">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-[#167D83]" />
                  <span>Verified Patient Radiograph ({patient.region})</span>
                </span>
                {patient.annotated_image && (
                  <button
                    type="button"
                    onClick={() => setShowAnnotated(!showAnnotated)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16223d] text-[10px] font-mono text-cyan-300 border border-[#1e293b] hover:bg-[#1f3056]"
                  >
                    <Layers className="h-3 w-3" />
                    <span>{showAnnotated ? 'Showing Annotated Bounding Boxes' : 'Showing Original Radiograph'}</span>
                  </button>
                )}
              </div>
              <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-black flex items-center justify-center max-h-60">
                <img
                  src={displayImage}
                  alt={`Radiograph for ${patient.patient_id}`}
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          )}

          {/* Clinical Category & Finding Banner */}
          <div className={`p-4 rounded-xl border ${
            category === 'possible_fracture'
              ? 'bg-[#0d1c24] border-[#167D83]/50 text-cyan-200'
              : category === 'no_fracture_detected'
              ? 'bg-[#191610] border-amber-500/40 text-amber-200'
              : category === 'low_confidence'
              ? 'bg-[#1c140d] border-amber-600/40 text-amber-200'
              : 'bg-[#1c0f13] border-rose-500/40 text-rose-200'
          }`}>
            <div className="flex items-center justify-between font-bold mb-1">
              <div className="flex items-center gap-2">
                {category === 'possible_fracture' ? <Activity className="w-4 h-4 text-cyan-400" /> :
                 category === 'no_fracture_detected' ? <ShieldCheck className="w-4 h-4 text-amber-400" /> :
                 <AlertTriangle className="w-4 h-4 text-amber-400" />}
                <span className="text-sm">
                  {patient.category_label || (
                    hasFracture ? `${patient.detection_count} Fracture Candidate(s) Localized` : 'Zero Fracture Candidates Localized'
                  )}
                </span>
              </div>
              {patient.highest_confidence && (
                <span className="font-mono text-xs font-bold text-cyan-300">
                  Peak Confidence: {(patient.highest_confidence * 100).toFixed(1)}%
                </span>
              )}
            </div>
            <p className="text-slate-300 leading-relaxed text-[11px] mt-1">
              {category === 'no_fracture_detected'
                ? "The deep learning model detected zero fracture regions above threshold. Crucial clinical requirement: negative machine screening does not declare the patient fracture-free; mandatory doctor assessment is scheduled."
                : category === 'low_confidence'
                ? "Fracture candidate localized with confidence below operational threshold. Triage Agent routed case to Manual Review for senior clinician validation."
                : category === 'possible_fracture'
                ? "Candidate fracture localized with peak confidence exceeding threshold. Enqueued for AI-assisted orthopedic specialist review."
                : "Image requires technical verification prior to clinical evaluation."}
            </p>
          </div>

          {/* Case-Specific Procedure / Next Simulated Workflow Step */}
          <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-[#091524] space-y-1">
            <span className="text-[10px] text-cyan-400 uppercase font-mono tracking-wider font-bold block">
              Case Workflow & Next Simulated Step
            </span>
            <p className="text-xs font-semibold text-slate-100 flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-[#167D83]" />
              <span>
                {patient.clinical_decision 
                  ? patient.clinical_decision 
                  : patient.workflow_state === 'Under Consultation'
                  ? `Consultation in progress with Orthopedic Specialist (${patient.assigned_doctor_id || 'Doctor'})`
                  : patient.workflow_state === 'Awaiting Follow-up'
                  ? 'Routine post-consultation follow-up scheduling with Follow-up Agent'
                  : patient.workflow_state === 'Completed'
                  ? 'Case completed after clinical specialist assessment'
                  : 'Awaiting doctor consultation assignment'}
              </span>
            </p>
          </div>

          {/* Key Attributes Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#090d16] border border-[#1e293b]">
              <span className="text-slate-400 text-[10px] uppercase font-mono block">Region</span>
              <div className="flex items-center gap-1.5 font-semibold text-slate-200 mt-1">
                {patient.region === 'Hand' ? <Hand className="w-3.5 h-3.5 text-cyan-400" /> : <Footprints className="w-3.5 h-3.5 text-teal-400" />}
                <span>{patient.region}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#090d16] border border-[#1e293b]">
              <span className="text-slate-400 text-[10px] uppercase font-mono block">Workflow Stage</span>
              <div className="font-semibold text-cyan-300 mt-1 flex items-center gap-1 truncate">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
                <span className="truncate">{patient.workflow_state}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#090d16] border border-[#1e293b]">
              <span className="text-slate-400 text-[10px] uppercase font-mono block">Current Wait</span>
              <div className="font-mono font-bold text-slate-200 mt-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>{patient.waiting_time.toFixed(1)}m</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#090d16] border border-[#1e293b]">
              <span className="text-slate-400 text-[10px] uppercase font-mono block">Assigned Doctor</span>
              <div className="font-semibold text-slate-200 mt-1 truncate">
                {patient.assigned_doctor_id || 'Pending assignment'}
              </div>
            </div>
          </div>

          {/* Candidate Detections Bounding Boxes (if any) */}
          {patient.detections && patient.detections.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                Localized Fracture Regions ({patient.detections.length})
              </span>
              <div className="space-y-1">
                {patient.detections.map((d, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-[#090d16] border border-[#1e293b] font-mono text-[11px]">
                    <span className="text-cyan-300">Region #{d.box_id || idx + 1}: {d.class_name}</span>
                    <span className="text-slate-400">
                      Coordinates: [{d.box.map((v) => Math.round(v)).join(', ')}]
                    </span>
                    <span className="text-emerald-400 font-bold">
                      {(d.confidence * 100).toFixed(1)}% conf
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Academic Ethical Disclaimer */}
          <p className="text-[10px] text-slate-500 italic border-t border-[#1e293b] pt-2">
            * Ethical research note: Deep learning bounding boxes are candidate localization hypotheses, not confirmed diagnoses. Simulated doctor decisions represent operational modeling outcomes.
          </p>
        </div>
      </div>
    </div>
  );
};
