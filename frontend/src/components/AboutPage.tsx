import React from 'react';
import { Info, ShieldAlert, Database, AlertCircle, Cpu, CheckCircle2 } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Intro Banner */}
      <div className="rounded-xl border border-[#E2E8E3] bg-white p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Info className="h-5 w-5 text-[#26735B]" />
          <h2 className="text-xl font-bold text-[#202923]">
            About the FractureVision Research Prototype
          </h2>
        </div>
        <p className="text-xs text-[#64736A] leading-relaxed">
          This system is an academic research demonstration combining deep learning computer vision
          for bone fracture localization in musculoskeletal radiographs with multi-agent simulation
          modules for quadrant-level inspection and orthopedic clinic workflow analysis.
        </p>
      </div>

      {/* Dataset & Architecture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Dataset Information */}
        <div className="rounded-xl border border-[#E2E8E3] bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#26735B] font-bold text-sm">
            <Database className="h-4 w-4" />
            <span>Dataset: FracAtlas</span>
          </div>
          <p className="text-xs text-[#64736A] leading-relaxed">
            Trained and evaluated on the publicly available <b>FracAtlas</b> musculoskeletal dataset.
            The model was specifically fine-tuned on the <b>Hand</b> and <b>Leg</b> anatomical cohorts.
            Dataset preparation involved near-duplicate filtering, single-class standardization to <code className="text-[#26735B] font-semibold">fracture</code>,
            and train/val/test split partition.
          </p>
          <div className="pt-2 border-t border-[#E2E8E3] text-[11px] font-mono text-[#64736A]">
            Held-out Test Cohort: 522 images (98 fractured, 424 normal)
          </div>
        </div>

        {/* Model Architecture */}
        <div className="rounded-xl border border-[#E2E8E3] bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#26735B] font-bold text-sm">
            <Cpu className="h-4 w-4" />
            <span>Model: YOLOv8s (640 px)</span>
          </div>
          <p className="text-xs text-[#64736A] leading-relaxed">
            The computer vision engine utilizes Ultralytics YOLOv8s (small architecture) operating at an input resolution of <b>640x640 pixels</b>.
            An operating confidence threshold of <b>0.23</b> and NMS IoU threshold of <b>0.60</b> were selected based on optimization
            on the validation split to achieve balanced sensitivity while minimizing false-positive alarms.
          </p>
          <div className="pt-2 border-t border-[#E2E8E3] text-[11px] font-mono text-[#64736A]">
            Parameters: ~11.2M weights | Single Class: fracture
          </div>
        </div>
      </div>

      {/* Explicit Scientific Limitations */}
      <div className="rounded-xl border border-[#E9D2BA] bg-[#FFF4E9] p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#9A542D] font-bold text-base">
          <ShieldAlert className="h-5 w-5" />
          <span>Explicit Scientific &amp; Clinical Limitations</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#64736A]">
          <div className="rounded-lg bg-white border border-[#E2E8E3] p-3.5 space-y-1.5">
            <div className="font-bold text-[#202923] flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-[#9A542D]" />
              <span>Single Dataset Training</span>
            </div>
            <p className="text-[#64736A] leading-relaxed">
              The model was trained solely on radiographs from FracAtlas. It has not undergone cross-institutional
              or external cohort validation on clinical systems from other hospitals, scanners, or protocols.
            </p>
          </div>

          <div className="rounded-lg bg-white border border-[#E2E8E3] p-3.5 space-y-1.5">
            <div className="font-bold text-[#202923] flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-[#9A542D]" />
              <span>Absence of Patient Identifiers</span>
            </div>
            <p className="text-[#64736A] leading-relaxed">
              The FracAtlas dataset does not provide patient IDs. While near-duplicate perceptual hashing was conducted
              during dataset preparation, patient-level separation cannot be mathematically verified.
            </p>
          </div>

          <div className="rounded-lg bg-white border border-[#E2E8E3] p-3.5 space-y-1.5">
            <div className="font-bold text-[#202923] flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-[#9A542D]" />
              <span>Sensitivity Boundary (~64.3%)</span>
            </div>
            <p className="text-[#64736A] leading-relaxed">
              Empirical image sensitivity on the held-out test set is 64.3% (95% CI: 54.4%–73.1%).
              The model misses roughly one in three fracture cases, particularly non-displaced, hairline, or small avulsion fractures.
            </p>
          </div>

          <div className="rounded-lg bg-white border border-[#E2E8E3] p-3.5 space-y-1.5">
            <div className="font-bold text-[#202923] flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-[#9A542D]" />
              <span>Academic Prototype Scope</span>
            </div>
            <p className="text-[#64736A] leading-relaxed">
              This system is strictly not a medical diagnostic device, triage algorithm, or clinical decision tool.
              It must never be used to guide patient diagnosis, management, or treatment decisions.
            </p>
          </div>
        </div>
      </div>

      {/* System Scope & Multi-Module Architecture */}
      <div className="rounded-xl border border-[#E2E8E3] bg-white p-5 space-y-2 text-xs text-[#64736A] leading-relaxed">
        <h4 className="font-bold text-[#202923] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-[#26735B]" />
          <span>System Scope &amp; Multi-Module Architecture</span>
        </h4>
        <p>
          FractureVision integrates three research modules in a unified interface: (1) the <b>Computer Vision Engine</b> for
          single and dual-region batch Hand/Leg radiograph analysis, OpenCV multi-view enhancement, and PDF/JSON reporting;
          (2) the <b>Four-Quadrant Agent Simulation</b> (ABM) for deterministic multi-agent inspection, bounding-box verification,
          and consensus on actual YOLO detections; and (3) the <b>Orthopedic Clinic Workflow Simulation</b> for discrete-time
          queue, triage, and doctor workload modeling on an interactive clinic floorplan.
        </p>
      </div>
    </div>
  );
};

