import React, { useState } from 'react';
import { 
  ScanLine, 
  Cpu, 
  Layers, 
  Activity, 
  CheckCircle2, 
  FileText, 
  Info,
  ArrowRight
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import type { ModelInfo, MetricSubset } from '../types';

interface OverviewPageProps {
  modelInfo: ModelInfo | null;
  onStartAnalysis: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({ modelInfo, onStartAnalysis }) => {
  const [selectedSubset, setSelectedSubset] = useState<'overall' | 'hand' | 'leg'>('overall');

  const evalData = modelInfo?.evaluation;
  const currentMetrics: MetricSubset | undefined = evalData ? evalData[selectedSubset] : undefined;

  // Chart data using real values from evaluation metrics only
  const chartData = evalData ? [
    {
      metric: 'mAP@50',
      Overall: Number((evalData.overall.mAP50 * 100).toFixed(1)),
      Hand: Number((evalData.hand.mAP50 * 100).toFixed(1)),
      Leg: Number((evalData.leg.mAP50 * 100).toFixed(1)),
    },
    {
      metric: 'Precision',
      Overall: Number((evalData.overall.precision * 100).toFixed(1)),
      Hand: Number((evalData.hand.precision * 100).toFixed(1)),
      Leg: Number((evalData.leg.precision * 100).toFixed(1)),
    },
    {
      metric: 'Recall',
      Overall: Number((evalData.overall.recall * 100).toFixed(1)),
      Hand: Number((evalData.hand.recall * 100).toFixed(1)),
      Leg: Number((evalData.leg.recall * 100).toFixed(1)),
    },
    {
      metric: 'Sensitivity',
      Overall: evalData.overall.image_sensitivity ? Number((evalData.overall.image_sensitivity * 100).toFixed(1)) : 0,
      Hand: evalData.hand.image_sensitivity ? Number((evalData.hand.image_sensitivity * 100).toFixed(1)) : 0,
      Leg: evalData.leg.image_sensitivity ? Number((evalData.leg.image_sensitivity * 100).toFixed(1)) : 0,
    },
    {
      metric: 'Specificity',
      Overall: evalData.overall.image_specificity ? Number((evalData.overall.image_specificity * 100).toFixed(1)) : 0,
      Hand: evalData.hand.image_specificity ? Number((evalData.hand.image_specificity * 100).toFixed(1)) : 0,
      Leg: evalData.leg.image_specificity ? Number((evalData.leg.image_specificity * 100).toFixed(1)) : 0,
    },
  ] : [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Hero Card */}
      <div className="rounded-xl border border-[#1f3056] bg-gradient-to-r from-[#0d1527] to-[#131e36] p-6 shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs font-mono text-cyan-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              Academic Research Prototype — Phase 1 Computer Vision
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Region-Aware Bone Fracture Detection Interface
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Automated localization and bounding box detection of bone fractures on musculoskeletal X-rays
              (Hand and Leg anatomical regions), powered by a single-class YOLOv8s architecture trained on FracAtlas.
              Includes multi-view OpenCV radiograph analysis (CLAHE, edge detection, and noise filtering).
            </p>
          </div>

          <button
            onClick={onStartAnalysis}
            className="shrink-0 flex items-center gap-2.5 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-md transition-all hover:shadow-cyan-500/20 active:scale-95"
          >
            <ScanLine className="h-5 w-5" />
            <span>Start New Analysis</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* System Specifications Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Model Spec */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Model Architecture</span>
            <Cpu className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-xl font-bold text-slate-100">
            {modelInfo?.model_name || 'YOLOv8s'}
          </div>
          <div className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
            <span className="text-cyan-400 font-semibold">{modelInfo?.imgsz || 640} px</span>
            <span>input resolution</span>
          </div>
        </div>

        {/* Target Class */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Detection Class</span>
            <Layers className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <span>fracture</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 font-mono border border-cyan-500/20">
              Single Class
            </span>
          </div>
          <div className="text-xs text-slate-400">
            One class model across all anatomical regions
          </div>
        </div>

        {/* Supported Regions */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Supported Regions</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <span>Hand & Leg</span>
          </div>
          <div className="text-xs text-slate-400">
            Region selection passed as metadata only
          </div>
        </div>

        {/* Operating Threshold */}
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Default Operating Threshold</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-slate-100 font-mono">
            {modelInfo ? `Conf: ${modelInfo.default_conf}` : '0.23'}
          </div>
          <div className="text-xs text-slate-400 font-mono">
            NMS IoU: {modelInfo ? modelInfo.default_iou : 0.60}
          </div>
        </div>
      </div>

      {/* Held-out Test Set Real Evaluation Metrics */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1f3056] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-100">
                Empirical Evaluation Benchmark
              </h3>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono">
                Real Data Only
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-cyan-400" />
              <span>
                Labelled: <b className="text-slate-200">Held-out test set, Run 1 (640 px), threshold 0.23</b> | Source: <code className="text-cyan-300">evaluation_metrics.csv</code> &amp; <code className="text-cyan-300">test_evaluation.json</code>
              </span>
            </p>
          </div>

          {/* Subset Selector Tabs */}
          <div className="inline-flex rounded-lg bg-[#16223d] p-1 border border-[#1f3056]">
            {(['overall', 'hand', 'leg'] as const).map((sub) => (
              <button
                key={sub}
                onClick={() => setSelectedSubset(sub)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                  selectedSubset === sub
                    ? 'bg-cyan-600 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* Detailed Metrics Table with Confidence Intervals */}
        {currentMetrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Image Sensitivity with 95% CI */}
            <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/50 p-4 space-y-1.5">
              <div className="text-xs text-slate-400 font-medium">Image-Level Sensitivity</div>
              <div className="text-2xl font-bold font-mono text-cyan-300">
                {currentMetrics.image_sensitivity !== undefined
                  ? `${(currentMetrics.image_sensitivity * 100).toFixed(1)}%`
                  : 'N/A'}
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                95% CI: [{currentMetrics.sensitivity_CI95_low !== undefined ? (currentMetrics.sensitivity_CI95_low * 100).toFixed(1) : '-'}%,{' '}
                {currentMetrics.sensitivity_CI95_high !== undefined ? (currentMetrics.sensitivity_CI95_high * 100).toFixed(1) : '-'}%]
              </div>
            </div>

            {/* Image Specificity with 95% CI */}
            <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/50 p-4 space-y-1.5">
              <div className="text-xs text-slate-400 font-medium">Image-Level Specificity</div>
              <div className="text-2xl font-bold font-mono text-emerald-300">
                {currentMetrics.image_specificity !== undefined
                  ? `${(currentMetrics.image_specificity * 100).toFixed(1)}%`
                  : 'N/A'}
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                95% CI: [{currentMetrics.specificity_CI95_low !== undefined ? (currentMetrics.specificity_CI95_low * 100).toFixed(1) : '-'}%,{' '}
                {currentMetrics.specificity_CI95_high !== undefined ? (currentMetrics.specificity_CI95_high * 100).toFixed(1) : '-'}%]
              </div>
            </div>

            {/* mAP50 & mAP50-95 */}
            <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/50 p-4 space-y-1.5">
              <div className="text-xs text-slate-400 font-medium">Object Detection mAP</div>
              <div className="text-2xl font-bold font-mono text-slate-100">
                {(currentMetrics.mAP50 * 100).toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                mAP@50-95: {(currentMetrics.mAP50_95 * 100).toFixed(1)}% | F1: {(currentMetrics.F1 * 100).toFixed(1)}%
              </div>
            </div>

            {/* Precision & Recall */}
            <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/50 p-4 space-y-1.5">
              <div className="text-xs text-slate-400 font-medium">Precision &amp; Recall</div>
              <div className="text-2xl font-bold font-mono text-slate-100">
                {(currentMetrics.precision * 100).toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                Recall: {(currentMetrics.recall * 100).toFixed(1)}% ({currentMetrics.n_images || 0} test images)
              </div>
            </div>
          </div>
        )}

        {/* Real Performance Comparison Chart */}
        <div className="pt-2">
          <div className="text-xs font-semibold text-slate-300 mb-3">
            Metric Comparison Across Subsets (Overall vs Hand vs Leg) — Values in %
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f3056" vertical={false} />
                <XAxis dataKey="metric" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94a3b8" domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d1527',
                    borderColor: '#1f3056',
                    borderRadius: '8px',
                    color: '#f1f5f9',
                    fontSize: '12px',
                  }}
                  formatter={(val: any) => [`${val}%`]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="Overall" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Hand" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Leg" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Technical Notice Banner */}
        <div className="rounded-lg bg-[#16223d]/80 border border-[#1f3056] p-3 text-xs text-slate-400 flex items-start gap-2 leading-relaxed">
          <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
          <span>
            <b>Statistical interpretation:</b> The model demonstrates high image-level specificity (98.8%), resulting in low false positives on normal radiographs.
            Image-level sensitivity is 64.3% (95% CI: 54.4%–73.1%), meaning approximately one-third of subtle or small fractures may be missed by the model.
          </span>
        </div>
      </div>
    </div>
  );
};
