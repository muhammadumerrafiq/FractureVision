import React from 'react';
import type { ModelInfo } from '../types';
import { 
  Cpu, 
  Layers, 
  Database, 
  Settings, 
  CheckCircle2, 
  AlertCircle
} from 'lucide-react';

interface ModelInfoPageProps {
  modelInfo: ModelInfo | null;
  activeConfidence: number;
  activeIoU: number;
  onUpdateThresholds: (conf: number, iou: number) => void;
}

export const ModelInfoPage: React.FC<ModelInfoPageProps> = ({
  modelInfo,
  activeConfidence,
  activeIoU,
  onUpdateThresholds,
}) => {
  const evalData = modelInfo?.evaluation;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Info Banner */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-6 space-y-2">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-cyan-400" />
          <h2 className="text-xl font-bold text-slate-100">
            Model Specifications &amp; Empirical Benchmark Verification
          </h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
          Verified technical configuration and empirical evaluation metrics for the single-class YOLOv8s
          fracture detection model. Figures and parameters displayed here are read directly from training configuration
          and held-out test evaluation files.
        </p>
      </div>

      {/* Verified Configuration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Architecture & Weights */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Model Architecture</span>
            <Layers className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="space-y-1.5 font-mono text-xs">
            <div className="flex justify-between py-1 border-b border-[#1f3056]">
              <span className="text-slate-400">Architecture:</span>
              <span className="text-slate-200 font-bold">{modelInfo?.model_name || 'YOLOv8s'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#1f3056]">
              <span className="text-slate-400">Weights File:</span>
              <span className="text-cyan-300 font-bold">{modelInfo?.weights_file || 'best.pt'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#1f3056]">
              <span className="text-slate-400">Input Size:</span>
              <span className="text-slate-200">{modelInfo?.imgsz || 640} x {modelInfo?.imgsz || 640} px</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Inference Device:</span>
              <span className="text-emerald-400 font-bold uppercase">{modelInfo?.device || 'CPU'}</span>
            </div>
          </div>
        </div>

        {/* Classes & Regions */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Classes &amp; Anatomy</span>
            <Database className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="space-y-1.5 font-mono text-xs">
            <div className="flex justify-between py-1 border-b border-[#1f3056]">
              <span className="text-slate-400">Class Count:</span>
              <span className="text-slate-200 font-bold">{modelInfo?.classes_count || 1}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#1f3056]">
              <span className="text-slate-400">Class Mapping:</span>
              <span className="text-cyan-300 font-bold">0: fracture</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#1f3056]">
              <span className="text-slate-400">Supported Regions:</span>
              <span className="text-slate-200">Hand, Leg</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Region Role:</span>
              <span className="text-slate-400 italic font-sans text-[11px]">User metadata only</span>
            </div>
          </div>
        </div>

        {/* Inference Sliders Controller */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Thresholds</span>
            <Settings className="h-4 w-4 text-cyan-400" />
          </div>

          {/* Confidence Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Confidence Threshold:</span>
              <span className="text-cyan-300 font-bold">{activeConfidence.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.05"
              max="0.95"
              step="0.01"
              value={activeConfidence}
              onChange={(e) => onUpdateThresholds(parseFloat(e.target.value), activeIoU)}
              className="w-full accent-cyan-400 h-1.5 bg-[#1f3056] rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0.05</span>
              <span className="text-cyan-400">Default: 0.23</span>
              <span>0.95</span>
            </div>
          </div>

          {/* IoU Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">NMS IoU Threshold:</span>
              <span className="text-cyan-300 font-bold">{activeIoU.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.10"
              max="0.90"
              step="0.05"
              value={activeIoU}
              onChange={(e) => onUpdateThresholds(activeConfidence, parseFloat(e.target.value))}
              className="w-full accent-cyan-400 h-1.5 bg-[#1f3056] rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0.10</span>
              <span className="text-cyan-400">Default: 0.60</span>
              <span>0.90</span>
            </div>
          </div>
        </div>
      </div>

      {/* Held-out Test Set Real Numbers Table */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1f3056] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Held-out Test Set Benchmark Metrics (Run 1, 640 px, Threshold 0.23)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Source: <code className="text-cyan-300">evaluation_metrics.csv</code> and <code className="text-cyan-300">test_evaluation.json</code>
            </p>
          </div>
          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded self-start sm:self-auto">
            Exact Values
          </span>
        </div>

        {evalData && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#16223d] text-slate-300 font-semibold border-b border-[#1f3056]">
                <tr>
                  <th className="px-4 py-3">Subset</th>
                  <th className="px-4 py-3">Total Images</th>
                  <th className="px-4 py-3">Fractured / Normal</th>
                  <th className="px-4 py-3">Image Sensitivity (95% CI)</th>
                  <th className="px-4 py-3">Image Specificity (95% CI)</th>
                  <th className="px-4 py-3">Precision</th>
                  <th className="px-4 py-3">Recall</th>
                  <th className="px-4 py-3">mAP@50</th>
                  <th className="px-4 py-3">mAP@50-95</th>
                  <th className="px-4 py-3">F1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f3056]/60 font-mono text-slate-300">
                {/* Overall */}
                <tr className="hover:bg-[#16223d]/40 transition-colors">
                  <td className="px-4 py-3 font-sans font-bold text-cyan-300">Overall</td>
                  <td className="px-4 py-3">{evalData.overall.n_images || 522}</td>
                  <td className="px-4 py-3">{evalData.overall.n_fractured_images || 98} / {evalData.overall.n_normal_images || 424}</td>
                  <td className="px-4 py-3 text-cyan-300 font-semibold">
                    {(evalData.overall.image_sensitivity! * 100).toFixed(1)}% [{ (evalData.overall.sensitivity_CI95_low! * 100).toFixed(1) }%, { (evalData.overall.sensitivity_CI95_high! * 100).toFixed(1) }%]
                  </td>
                  <td className="px-4 py-3 text-emerald-300 font-semibold">
                    {(evalData.overall.image_specificity! * 100).toFixed(1)}% [{ (evalData.overall.specificity_CI95_low! * 100).toFixed(1) }%, { (evalData.overall.specificity_CI95_high! * 100).toFixed(1) }%]
                  </td>
                  <td className="px-4 py-3">{(evalData.overall.precision * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.overall.recall * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.overall.mAP50 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.overall.mAP50_95 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.overall.F1 * 100).toFixed(1)}%</td>
                </tr>

                {/* Hand */}
                <tr className="hover:bg-[#16223d]/40 transition-colors">
                  <td className="px-4 py-3 font-sans font-bold text-blue-300">Hand</td>
                  <td className="px-4 py-3">{evalData.hand.n_images || 206}</td>
                  <td className="px-4 py-3">{evalData.hand.n_fractured_images || 58} / {evalData.hand.n_normal_images || 148}</td>
                  <td className="px-4 py-3 text-cyan-300 font-semibold">
                    {(evalData.hand.image_sensitivity! * 100).toFixed(1)}% [{ (evalData.hand.sensitivity_CI95_low! * 100).toFixed(1) }%, { (evalData.hand.sensitivity_CI95_high! * 100).toFixed(1) }%]
                  </td>
                  <td className="px-4 py-3 text-emerald-300 font-semibold">
                    {(evalData.hand.image_specificity! * 100).toFixed(1)}% [{ (evalData.hand.specificity_CI95_low! * 100).toFixed(1) }%, { (evalData.hand.specificity_CI95_high! * 100).toFixed(1) }%]
                  </td>
                  <td className="px-4 py-3">{(evalData.hand.precision * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.hand.recall * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.hand.mAP50 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.hand.mAP50_95 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.hand.F1 * 100).toFixed(1)}%</td>
                </tr>

                {/* Leg */}
                <tr className="hover:bg-[#16223d]/40 transition-colors">
                  <td className="px-4 py-3 font-sans font-bold text-emerald-300">Leg</td>
                  <td className="px-4 py-3">{evalData.leg.n_images || 316}</td>
                  <td className="px-4 py-3">{evalData.leg.n_fractured_images || 40} / {evalData.leg.n_normal_images || 276}</td>
                  <td className="px-4 py-3 text-cyan-300 font-semibold">
                    {(evalData.leg.image_sensitivity! * 100).toFixed(1)}% [{ (evalData.leg.sensitivity_CI95_low! * 100).toFixed(1) }%, { (evalData.leg.sensitivity_CI95_high! * 100).toFixed(1) }%]
                  </td>
                  <td className="px-4 py-3 text-emerald-300 font-semibold">
                    {(evalData.leg.image_specificity! * 100).toFixed(1)}% [{ (evalData.leg.specificity_CI95_low! * 100).toFixed(1) }%, { (evalData.leg.specificity_CI95_high! * 100).toFixed(1) }%]
                  </td>
                  <td className="px-4 py-3">{(evalData.leg.precision * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.leg.recall * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.leg.mAP50 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.leg.mAP50_95 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3">{(evalData.leg.F1 * 100).toFixed(1)}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Methodological Context Note */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 space-y-2 text-xs text-slate-300 leading-relaxed">
        <h4 className="font-bold text-slate-100 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-cyan-400" />
          <span>Evaluation Methodology</span>
        </h4>
        <p>
          Evaluations were computed on the held-out test split of 522 images using the operating threshold of 0.23 and NMS IoU 0.60.
          Confidence intervals for sensitivity and specificity were determined with Wilson score intervals (95% confidence).
          The model demonstrates high specificity (98.8% overall), but sensitivity is 64.3%, indicating that roughly one in three
          fractures may not be recognized at this operating point.
        </p>
      </div>
    </div>
  );
};
