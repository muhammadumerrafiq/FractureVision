import React, { useState } from 'react';
import { 
  X, 
  Download, 
  FileText, 
  Workflow, 
  Layers, 
  Hand, 
  Footprints, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  Clock, 
  SlidersHorizontal,
  Loader2
} from 'lucide-react';
import type { BatchItemResult, ViewType } from '../../types';
import { downloadPdfReport, downloadJsonReport } from '../../services/api';
import { DetectionTable } from '../DetectionTable';

interface BatchResultModalProps {
  item: BatchItemResult | null;
  isOpen: boolean;
  onClose: () => void;
  onSendToSim: (item: BatchItemResult) => void;
  isSendingToSim: boolean;
  transferredPatientId?: string;
  onNavigateToSimulation?: () => void;
}

export const BatchResultModal: React.FC<BatchResultModalProps> = ({
  item,
  isOpen,
  onClose,
  onSendToSim,
  isSendingToSim,
  transferredPatientId,
  onNavigateToSimulation,
}) => {
  const [activeView, setActiveView] = useState<ViewType>('annotated');
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingJson, setIsDownloadingJson] = useState(false);

  if (!isOpen || !item || !item.result) return null;

  const res = item.result;
  const highestConf = res.highest_confidence ?? 0;
  const avgConf = res.average_confidence ?? 0;
  const isAmbiguous = res.detection_count > 0 && highestConf < 0.50;
  const hasFracture = res.detection_count > 0;

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      await downloadPdfReport(res);
    } catch (e) {
      console.error("PDF download failed", e);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadJson = async () => {
    setIsDownloadingJson(true);
    try {
      await downloadJsonReport(res);
    } catch (e) {
      console.error("JSON download failed", e);
    } finally {
      setIsDownloadingJson(false);
    }
  };

  const handleDownloadAnnotated = () => {
    const a = document.createElement('a');
    a.href = res.views[activeView] || res.views.annotated;
    a.download = `${activeView}_${res.image_info.filename}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const viewLabels: { key: ViewType; label: string }[] = [
    { key: 'annotated', label: 'AI Detection' },
    { key: 'original', label: 'Original' },
    { key: 'clahe', label: 'CLAHE Enhanced' },
    { key: 'grayscale', label: 'Grayscale' },
    { key: 'denoised', label: 'Denoised' },
    { key: 'canny', label: 'Canny Edges' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#0f172a] border border-cyan-500/30 rounded-2xl shadow-2xl shadow-cyan-950/50 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-[#0c1322] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${hasFracture ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'}`}>
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-100">{item.filename}</h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                  {item.region === 'Hand' ? <Hand className="w-3 h-3 text-cyan-400" /> : <Footprints className="w-3 h-3 text-teal-400" />}
                  {item.region} Region
                </span>
                {isAmbiguous ? (
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Ambiguous Case
                  </span>
                ) : hasFracture ? (
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {res.detection_count} Fracture{res.detection_count > 1 ? 's' : ''} Detected
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> No Fracture Detected
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Resolution: {res.image_info.width}x{res.image_info.height}px | Inference: {res.inference_time.toFixed(1)} ms | Max Confidence: {(highestConf * 100).toFixed(1)}%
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

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Main Visual Display */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Image View & Transforms */}
            <div className="lg:col-span-7 flex flex-col space-y-3">
              {/* Transform Tabs */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-900/80 rounded-xl border border-slate-800 overflow-x-auto">
                {viewLabels.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveView(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                      activeView === tab.key
                        ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm shadow-cyan-500/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Image Frame */}
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-black/60 border border-slate-800 flex items-center justify-center group">
                <img 
                  src={res.views[activeView] || res.views.annotated} 
                  alt={activeView}
                  className="max-h-full max-w-full object-contain"
                />
                <button
                  onClick={handleDownloadAnnotated}
                  title="Download Current View"
                  className="absolute bottom-3 right-3 p-2 bg-slate-900/80 hover:bg-cyan-600 text-white rounded-lg border border-slate-700 opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1.5 text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save View
                </button>
              </div>

              {/* Metrics strip */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Detections</span>
                  <span className="text-base font-bold text-cyan-300">{res.detection_count}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Top Confidence</span>
                  <span className="text-base font-bold text-amber-300">{(highestConf * 100).toFixed(1)}%</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Avg Confidence</span>
                  <span className="text-base font-bold text-slate-200">{(avgConf * 100).toFixed(1)}%</span>
                </div>
              </div>
            </div>

            {/* Right: Detailed Detections & Clinical Next Step Guidance */}
            <div className="lg:col-span-5 flex flex-col space-y-4">
              {/* Detection Table */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-col">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
                  Detected Fracture Regions
                </h4>
                <div className="max-h-56 overflow-y-auto">
                  <DetectionTable detections={res.detections} />
                </div>
              </div>

              {/* Clinical Next-Step Guidance */}
              <div className={`p-4 rounded-xl border ${
                isAmbiguous
                  ? 'bg-amber-950/30 border-amber-500/40'
                  : hasFracture
                  ? 'bg-rose-950/30 border-rose-500/40'
                  : 'bg-emerald-950/30 border-emerald-500/40'
              }`}>
                <h5 className="text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  {isAmbiguous ? (
                    <span className="text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Next Step: Manual Clinical Review Required
                    </span>
                  ) : hasFracture ? (
                    <span className="text-rose-400 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Next Step: Orthopedic Urgent Consultation
                    </span>
                  ) : (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Next Step: Negative Routine Follow-up
                    </span>
                  )}
                </h5>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {isAmbiguous 
                    ? "Confidence is borderline (< 50%). Automated triage routes this case to the Manual Review Station for senior radiologist evaluation before doctor consult."
                    : hasFracture
                    ? "Definite fracture signs detected. Automated triage prioritizes urgent consultation with an available Orthopedic Specialist."
                    : "No high-confidence fracture identified. Case routed to normal discharge queue or conservative observation."}
                </p>
              </div>

              {/* Simulation Transfer Status */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Workflow className="w-3.5 h-3.5 text-cyan-400" />
                    ABM Clinic Status
                  </span>
                  {transferredPatientId ? (
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      ID: {transferredPatientId}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">Not queued in simulation</span>
                  )}
                </div>

                {transferredPatientId ? (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Case queued in live clinic simulation
                    </span>
                    {onNavigateToSimulation && (
                      <button
                        onClick={() => {
                          onClose();
                          onNavigateToSimulation();
                        }}
                        className="text-xs text-cyan-400 hover:text-cyan-300 underline font-medium"
                      >
                        View in Clinic &rarr;
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => onSendToSim(item)}
                    disabled={isSendingToSim}
                    className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white flex items-center justify-center gap-2 shadow-md shadow-cyan-900/30 transition-all disabled:opacity-50"
                  >
                    {isSendingToSim ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Queueing Case...
                      </>
                    ) : (
                      <>
                        <Workflow className="w-3.5 h-3.5" />
                        Queue into Orthopedic Clinic Simulation
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3 border-t border-slate-800 bg-[#0c1322] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>AI YOLOv8s Model inference verified</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadJson}
              disabled={isDownloadingJson}
              className="py-1.5 px-3 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {isDownloadingJson ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5 text-cyan-400" />}
              Export JSON
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="py-1.5 px-3 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {isDownloadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5 text-emerald-400" />}
              Medical PDF Report
            </button>

            <button
              onClick={onClose}
              className="py-1.5 px-4 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
