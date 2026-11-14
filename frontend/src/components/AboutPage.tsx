import React from 'react';
import { Info, ShieldAlert, Database, AlertCircle, Cpu, CheckCircle2 } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Intro Banner */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Info className="h-5 w-5 text-cyan-400" />
          <h2 className="text-xl font-bold text-slate-100">
            About the FractureVision Research Prototype
          </h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          This system is an academic research demonstration designed to explore deep learning computer vision
          for bone fracture localization in musculoskeletal radiographs. Built as Phase 1 (Computer Vision Interface)
          of a multi-phase research investigation into region-aware medical image analysis.
        </p>
      </div>

      {/* Dataset & Architecture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Dataset Information */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
            <Database className="h-4 w-4" />
            <span>Dataset: FracAtlas</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Trained and evaluated on the publicly available <b>FracAtlas</b> musculoskeletal dataset.
            The model was specifically fine-tuned on the <b>Hand</b> and <b>Leg</b> anatomical cohorts.
            Dataset preparation involved near-duplicate filtering, single-class standardization to <code className="text-cyan-300">fracture</code>,
            and train/val/test split partition.
          </p>
          <div className="pt-2 border-t border-[#1f3056] text-[11px] font-mono text-slate-400">
            Held-out Test Cohort: 522 images (98 fractured, 424 normal)
          </div>
        </div>

        {/* Model Architecture */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
            <Cpu className="h-4 w-4" />
            <span>Model: YOLOv8s (640 px)</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            The computer vision engine utilizes Ultralytics YOLOv8s (small architecture) operating at an input resolution of <b>640x640 pixels</b>.
            An operating confidence threshold of <b>0.23</b> and NMS IoU threshold of <b>0.60</b> were selected based on optimization
            on the validation split to achieve balanced sensitivity while minimizing false-positive alarms.
          </p>
          <div className="pt-2 border-t border-[#1f3056] text-[11px] font-mono text-slate-400">
            Parameters: ~11.2M weights | Single Class: fracture
          </div>
        </div>
      </div>

      {/* Explicit Scientific Limitations */}
      <div className="rounded-xl border border-amber-500/30 bg-[#0d1527] p-6 space-y-4">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-base">
          <ShieldAlert className="h-5 w-5" />
          <span>Explicit Scientific &amp; Clinical Limitations</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
          <div className="rounded-lg bg-[#16223d]/60 border border-[#1f3056] p-3.5 space-y-1.5">
            <div className="font-bold text-slate-100 flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <span>Single Dataset Training</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              The model was trained solely on radiographs from FracAtlas. It has not undergone cross-institutional
              or external cohort validation on clinical systems from other hospitals, scanners, or protocols.
            </p>
          </div>

          <div className="rounded-lg bg-[#16223d]/60 border border-[#1f3056] p-3.5 space-y-1.5">
            <div className="font-bold text-slate-100 flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <span>Absence of Patient Identifiers</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              The FracAtlas dataset does not provide patient IDs. While near-duplicate perceptual hashing was conducted
              during dataset preparation, patient-level separation cannot be mathematically verified.
            </p>
          </div>

          <div className="rounded-lg bg-[#16223d]/60 border border-[#1f3056] p-3.5 space-y-1.5">
            <div className="font-bold text-slate-100 flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <span>Sensitivity Boundary (~64.3%)</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Empirical image sensitivity on the held-out test set is 64.3% (95% CI: 54.4%–73.1%).
              The model misses roughly one in three fracture cases, particularly non-displaced, hairline, or small avulsion fractures.
            </p>
          </div>

          <div className="rounded-lg bg-[#16223d]/60 border border-[#1f3056] p-3.5 space-y-1.5">
            <div className="font-bold text-slate-100 flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <span>Academic Prototype Scope</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              This system is strictly not a medical diagnostic device, triage algorithm, or clinical decision tool.
              It must never be used to guide patient diagnosis, management, or treatment decisions.
            </p>
          </div>
        </div>
      </div>

      {/* Phase 1 Scope Boundary */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 space-y-2 text-xs text-slate-300 leading-relaxed">
        <h4 className="font-bold text-slate-100 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-cyan-400" />
          <span>Phase 1 Scope Boundary</span>
        </h4>
        <p>
          In accordance with the Phase 1 specification, this application implements exclusively the Computer Vision
          interface: image preprocessing, model inference, bounding box presentation, OpenCV visualization filters,
          and session history logging. Agent-Based Modeling (ABM), patient queue simulation, clinical triage logic,
          and database persistence are intentionally excluded from this phase.
        </p>
      </div>
    </div>
  );
};

