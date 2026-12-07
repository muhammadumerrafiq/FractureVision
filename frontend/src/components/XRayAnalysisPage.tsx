import React, { useState, useRef } from 'react';
import { 
  Upload, 
  Hand, 
  Footprints, 
  CheckCircle2, 
  FileText, 
  Download, 
  Loader2, 
  SlidersHorizontal,
  Workflow,
  ArrowRight,
  Layers,
  Sparkles,
  Activity,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import type { 
  Region, 
  AnalyzeResponse, 
  ViewType, 
  AddCVCaseRequest, 
  BatchAnalyzeResponse, 
  BatchItemResult 
} from '../types';
import { 
  analyzeXray, 
  analyzeXrayBatch, 
  downloadPdfReport, 
  downloadJsonReport, 
  addCVCaseToSimulation, 
  addCVCasesBatchToSimulation 
} from '../services/api';
import { ImageViewer } from './ImageViewer';
import { CVViewsTabs } from './CVViewsTabs';
import { DetectionTable } from './DetectionTable';
import { DualRegionUploadSection, type DualUploadItem } from './batch/DualRegionUploadSection';
import { BatchResultCard } from './batch/BatchResultCard';
import { BatchResultModal } from './batch/BatchResultModal';
import { BatchAnalysisLoadingModal } from './batch/BatchAnalysisLoadingModal';

interface XRayAnalysisPageProps {
  onAnalysisSuccess: (result: AnalyzeResponse, filename: string) => void;
  activeConfidence: number;
  activeIoU: number;
  onUpdateThresholds: (conf: number, iou: number) => void;
  initialResult?: AnalyzeResponse | null;
  onNavigateToSimulation?: () => void;
}

export const XRayAnalysisPage: React.FC<XRayAnalysisPageProps> = ({
  onAnalysisSuccess,
  activeConfidence,
  activeIoU,
  onUpdateThresholds,
  initialResult = null,
  onNavigateToSimulation,
}) => {
  // Mode selection: Default to Dual-Region Batch as primary
  const [activeTab, setActiveTab] = useState<'batch' | 'single'>('batch');

  // ==========================================
  // DUAL-REGION BATCH STATE
  // ==========================================
  const [handUploads, setHandUploads] = useState<DualUploadItem[]>([]);
  const [legUploads, setLegUploads] = useState<DualUploadItem[]>([]);
  const [isBatchAnalyzing, setIsBatchAnalyzing] = useState<boolean>(false);
  const [batchLoadingIndex, setBatchLoadingIndex] = useState<number>(0);
  const [batchLoadingFilename, setBatchLoadingFilename] = useState<string>('');
  const [batchLoadingRegion, setBatchLoadingRegion] = useState<Region>('Hand');
  const [batchLoadingMessage, setBatchLoadingMessage] = useState<string>('');
  const [batchResponse, setBatchResponse] = useState<BatchAnalyzeResponse | null>(null);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchTransferSuccessMessage, setBatchTransferSuccessMessage] = useState<string | null>(null);
  const [_transferredCount, setTransferredCount] = useState<number>(0);
  const [itemSimTransfers, setItemSimTransfers] = useState<Record<string, string>>({});

  // Batch Result Filters & Selection
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'possible_fracture' | 'no_fracture_detected' | 'low_confidence' | 'failed_analysis' | 'out_of_scope'>('all');
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [inspectingItem, setInspectingItem] = useState<BatchItemResult | null>(null);

  // ==========================================
  // SINGLE IMAGE MODE STATE (PRESERVED)
  // ==========================================
  const [selectedRegion, setSelectedRegion] = useState<Region>('Hand');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{ width: number; height: number } | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showThresholdSettings, setShowThresholdSettings] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [result, setResult] = useState<AnalyzeResponse | null>(initialResult);
  const [activeView, setActiveView] = useState<ViewType>('annotated');
  const [isAnnotatedActive, setIsAnnotatedActive] = useState<boolean>(true);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [isDownloadingJson, setIsDownloadingJson] = useState<boolean>(false);
  const [isSendingToSim, setIsSendingToSim] = useState<boolean>(false);
  const [simSuccessPatientId, setSimSuccessPatientId] = useState<string | null>(null);

  // ------------------------------------------
  // BATCH MODE FILE HANDLERS
  // ------------------------------------------
  const handleAddBatchFiles = (newFiles: FileList | File[], targetRegion: Region) => {
    setBatchError(null);
    const addedItems: DualUploadItem[] = [];
    const existingNames = new Set([
      ...handUploads.map((i) => i.filename.toLowerCase()),
      ...legUploads.map((i) => i.filename.toLowerCase()),
    ]);

    Array.from(newFiles).forEach((f, idx) => {
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
      const hasValidExt = f.name.match(/\.(jpg|jpeg|png)$/i);
      const isFormatOk = validTypes.includes(f.type) || !!hasValidExt;
      const isSizeOk = f.size <= 15 * 1024 * 1024;
      const isDuplicate = existingNames.has(f.name.toLowerCase());

      let isValid = true;
      let validationError: string | undefined = undefined;

      if (!isFormatOk) {
        isValid = false;
        validationError = 'Unsupported format (PNG/JPG only)';
      } else if (!isSizeOk) {
        isValid = false;
        validationError = 'File exceeds 15 MB';
      }

      const preview = URL.createObjectURL(f);
      const item: DualUploadItem = {
        id: `upload_${targetRegion}_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        file: f,
        previewUrl: preview,
        filename: f.name,
        sizeBytes: f.size,
        region: targetRegion,
        isValid,
        validationError,
        isDuplicate,
      };

      // Load dimensions asynchronously
      const img = new Image();
      img.onload = () => {
        if (targetRegion === 'Hand') {
          setHandUploads((prev) =>
            prev.map((it) => (it.id === item.id ? { ...it, width: img.naturalWidth, height: img.naturalHeight } : it))
          );
        } else {
          setLegUploads((prev) =>
            prev.map((it) => (it.id === item.id ? { ...it, width: img.naturalWidth, height: img.naturalHeight } : it))
          );
        }
      };
      img.src = preview;

      addedItems.push(item);
    });

    if (targetRegion === 'Hand') {
      setHandUploads((prev) => [...prev, ...addedItems]);
    } else {
      setLegUploads((prev) => [...prev, ...addedItems]);
    }
  };

  const handleRemoveBatchItem = (id: string) => {
    setHandUploads((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
    setLegUploads((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleClearSection = (region: Region) => {
    if (region === 'Hand') {
      handUploads.forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl));
      setHandUploads([]);
    } else {
      legUploads.forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl));
      setLegUploads([]);
    }
  };

  const handleClearAll = () => {
    [...handUploads, ...legUploads].forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl));
    setHandUploads([]);
    setLegUploads([]);
    setBatchResponse(null);
    setSelectedItemIds(new Set());
    setBatchError(null);
    setBatchTransferSuccessMessage(null);
    setTransferredCount(0);
  };

  // ------------------------------------------
  // ONE-CLICK BATCH ANALYSIS + AUTOMATIC ABM ENQUEUE
  // ------------------------------------------
  const handleAnalyzeAll = async () => {
    const validHand = handUploads.filter((i) => i.isValid);
    const validLeg = legUploads.filter((i) => i.isValid);
    const allValid = [...validHand, ...validLeg];

    if (allValid.length === 0) {
      setBatchError("No valid radiograph images in Hand or Leg sections to analyze.");
      return;
    }

    setIsBatchAnalyzing(true);
    setBatchError(null);
    setBatchTransferSuccessMessage(null);
    setBatchLoadingIndex(1);
    setBatchLoadingFilename(allValid[0].filename);
    setBatchLoadingRegion(allValid[0].region);
    setBatchLoadingMessage("Initializing YOLOv8s inference engine...");

    try {
      // Simulate real progressive loading messages for the user
      const progressTimer = setInterval(() => {
        setBatchLoadingIndex((prev) => {
          const next = Math.min(prev + 1, allValid.length);
          if (allValid[next - 1]) {
            setBatchLoadingFilename(allValid[next - 1].filename);
            setBatchLoadingRegion(allValid[next - 1].region);
          }
          return next;
        });
        const msgs = [
          "Processing radiograph features...",
          "Detecting candidate fracture regions...",
          "Validating NMS bounding box IoU thresholds...",
          "Extracting OpenCV multi-view representations...",
          "Preparing structured analysis results..."
        ];
        setBatchLoadingMessage(msgs[Math.floor(Math.random() * msgs.length)]);
      }, 700);

      // Perform batch analysis via backend endpoint
      const res = await analyzeXrayBatch({
        handFiles: validHand.map((i) => i.file),
        legFiles: validLeg.map((i) => i.file),
      }, undefined, 'Hand', activeConfidence, activeIoU);

      clearInterval(progressTimer);
      setBatchResponse(res);

      // Automatically select all items
      const allIds = new Set<string>();
      res.items.forEach((item) => allIds.add(item.item_id));
      setSelectedItemIds(allIds);

      // ========================================================
      // AUTOMATIC TRANSFER FROM CV TO ABM SIMULATION
      // Every processed case is automatically enqueued into ABM!
      // ========================================================
      const simPayloads: AddCVCaseRequest[] = res.items.map((item) => {
        const r = item.result;
        return {
          image_id: r?.abm_payload?.image_id || `img_${item.item_id}`,
          filename: item.filename,
          anatomical_region: item.region,
          detection_count: item.detection_count || r?.detection_count || 0,
          highest_confidence: item.highest_confidence ?? r?.highest_confidence ?? undefined,
          average_confidence: r?.average_confidence ?? undefined,
          inference_time: item.inference_time || r?.inference_time || 0.0,
          detections: (item.boxes || r?.detections || []).map((d) => ({
            box_id: d.box_id,
            class_name: d.class_name,
            confidence: d.confidence,
            box: d.box,
          })),
          original_image: item.original_image || r?.views?.original,
          annotated_image: item.annotated_image || r?.views?.annotated,
          category: item.category,
          category_label: item.category_label,
          routing_pathway: item.routing_pathway,
          is_failed: !item.success,
          error_message: item.error_message,
        };
      });

      if (simPayloads.length > 0) {
        try {
          const simRes = await addCVCasesBatchToSimulation(simPayloads);
          const newTransfers: Record<string, string> = {};
          simRes.patients.forEach((p) => {
            if (p.case_id) newTransfers[p.case_id] = p.patient_id;
          });
          setItemSimTransfers(newTransfers);
          setTransferredCount(simRes.transferred_count);
          setBatchTransferSuccessMessage(
            `Successfully transferred all ${simRes.transferred_count} X-ray case${simRes.transferred_count > 1 ? 's' : ''} directly into the Live Orthopedic Clinic Simulation cohort (${simRes.duplicates_skipped} deduplicated).`
          );
        } catch (simErr: any) {
          console.error("Auto simulation enqueue note:", simErr);
        }
      }

    } catch (err: any) {
      setBatchError(err.message || "Failed to complete batch analysis.");
    } finally {
      setIsBatchAnalyzing(false);
    }
  };

  // ------------------------------------------
  // SINGLE IMAGE HANDLERS (PRESERVED)
  // ------------------------------------------
  const handleSelectFile = (selected: File) => {
    setErrorMessage(null);
    setResult(null);

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(selected.type) && !selected.name.match(/\.(jpg|jpeg|png)$/i)) {
      setErrorMessage("Unsupported file format. Please upload a standard JPG, JPEG, or PNG radiograph image.");
      return;
    }

    if (selected.size > 15 * 1024 * 1024) {
      setErrorMessage(`File is too large (${(selected.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 15 MB.`);
      return;
    }

    setFile(selected);
    const objectUrl = URL.createObjectURL(selected);
    setPreviewUrl(objectUrl);

    const img = new Image();
    img.onload = () => {
      setImgDims({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = objectUrl;
  };

  const handleClearSingleImage = () => {
    setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setImgDims(null);
    setErrorMessage(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyzeSingle = async () => {
    if (!file) {
      setErrorMessage("Please upload an X-ray image first.");
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);
    setSimSuccessPatientId(null);

    try {
      const res = await analyzeXray(file, selectedRegion, activeConfidence, activeIoU);
      setResult(res);
      onAnalysisSuccess(res, file.name);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to analyze radiograph.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!result) return;
    setIsDownloadingPdf(true);
    try {
      await downloadPdfReport(result);
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to download PDF report.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadJson = async () => {
    if (!result) return;
    setIsDownloadingJson(true);
    try {
      await downloadJsonReport(result);
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to download JSON report.");
    } finally {
      setIsDownloadingJson(false);
    }
  };

  const handleSendSingleToSimulation = async () => {
    if (!result) return;
    setIsSendingToSim(true);
    setErrorMessage(null);
    try {
      const payload: AddCVCaseRequest = {
        image_id: result.abm_payload?.image_id || `img_${Date.now()}`,
        filename: result.image_info.filename,
        anatomical_region: result.region,
        detection_count: result.detection_count,
        highest_confidence: result.highest_confidence,
        average_confidence: result.average_confidence,
        inference_time: result.inference_time,
        detections: result.detections.map((d) => ({
          box_id: d.box_id,
          class_name: d.class_name,
          confidence: d.confidence,
          box: d.box,
        })),
        original_image: result.views.original,
        annotated_image: result.views.annotated,
        category: result.detection_count > 0 ? 'possible_fracture' : 'no_fracture_detected',
        category_label: result.detection_count > 0 ? 'Possible Fracture Detected' : 'No Fracture Detected by Model',
        routing_pathway: result.detection_count > 0 ? 'AI-Assisted Doctor Review' : 'Doctor Assessment',
      };
      const res = await addCVCaseToSimulation(payload);
      setSimSuccessPatientId(res.patient_id);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to transfer case to simulation.');
    } finally {
      setIsSendingToSim(false);
    }
  };

  // Filter batch items
  const filteredBatchItems = (batchResponse?.items || []).filter((item) => {
    if (categoryFilter === 'all') return true;
    return item.category === categoryFilter;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* Top Header & Mode Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-full bg-[#167D83] shadow-[0_0_8px_#167D83]" />
            <span>Orthopedic Radiograph Analysis & CV Inference</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            YOLOv8s fracture candidate localization with dual Hand & Leg batch analysis and automated ABM clinic transfer.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex rounded-xl bg-[#0c1322] p-1 border border-[#1e293b] text-xs self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('batch')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold transition-all ${
              activeTab === 'batch'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Dual Hand & Leg Batch</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#18324B] text-cyan-200 border border-cyan-500/40">
              Primary
            </span>
          </button>
          <button
            onClick={() => setActiveTab('single')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold transition-all ${
              activeTab === 'single'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Single X-Ray Inspector</span>
          </button>
        </div>
      </div>

      {/* Threshold Calibration Bar */}
      <div className="p-3.5 rounded-xl border border-[#1e293b] bg-[#0c1322] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#167D83]" />
          <span className="text-slate-300 font-semibold">Operational Calibration:</span>
          <span className="font-mono text-cyan-300 font-bold bg-[#18324B]/50 px-2 py-0.5 rounded border border-cyan-500/30">
            {(activeConfidence * 100).toFixed(0)}% Conf
          </span>
          <span className="font-mono text-slate-300 bg-[#16223d] px-2 py-0.5 rounded border border-[#1e293b]">
            {(activeIoU * 100).toFixed(0)}% IoU
          </span>
        </div>

        <button
          onClick={() => setShowThresholdSettings(!showThresholdSettings)}
          className="text-slate-400 hover:text-cyan-300 text-[11px] font-medium flex items-center gap-1"
        >
          <span>{showThresholdSettings ? 'Hide Calibration Sliders' : 'Adjust Model Thresholds'}</span>
        </button>
      </div>

      {showThresholdSettings && (
        <div className="p-4 rounded-xl border border-[#167D83]/40 bg-[#090e1a] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Confidence Threshold</span>
                <span className="font-mono text-cyan-300 font-bold">{(activeConfidence * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.95"
                step="0.05"
                value={activeConfidence}
                onChange={(e) => onUpdateThresholds(parseFloat(e.target.value), activeIoU)}
                className="w-full accent-[#167D83] bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">NMS IoU Overlap</span>
                <span className="font-mono text-cyan-300 font-bold">{(activeIoU * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.90"
                step="0.05"
                value={activeIoU}
                onChange={(e) => onUpdateThresholds(activeConfidence, parseFloat(e.target.value))}
                className="w-full accent-[#167D83] bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Global Error Banner if any */}
      {batchError && (
        <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-950/20 text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{batchError}</span>
          </div>
          <button onClick={() => setBatchError(null)} className="underline text-[11px]">Dismiss</button>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODE 1: DUAL-REGION BATCH (PRIMARY REDESIGNED)          */}
      {/* ======================================================== */}
      {activeTab === 'batch' && (
        <div className="space-y-6">
          {/* Dual Upload Section Component */}
          <DualRegionUploadSection
            handItems={handUploads}
            legItems={legUploads}
            onAddFiles={handleAddBatchFiles}
            onRemoveItem={handleRemoveBatchItem}
            onClearSection={handleClearSection}
            onClearAll={handleClearAll}
            onAnalyzeAll={handleAnalyzeAll}
            isAnalyzing={isBatchAnalyzing}
          />

          {/* Automatic Transfer Confirmation Banner with prominent Open ABM button */}
          {batchTransferSuccessMessage && (
            <div className="p-4 rounded-2xl border border-emerald-500/50 bg-[#0c2420] flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-emerald-200">
                    Batch Analysis Complete & Cases Automatically Transferred to ABM!
                  </h4>
                  <p className="text-xs text-emerald-300/80 mt-0.5">
                    {batchTransferSuccessMessage}
                  </p>
                </div>
              </div>

              {onNavigateToSimulation && (
                <button
                  type="button"
                  onClick={onNavigateToSimulation}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 shrink-0 transition-transform hover:scale-105"
                >
                  <Workflow className="h-4 w-4" />
                  <span>Open Live Clinic Simulation</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {/* Batch Results Section */}
          {batchResponse && (
            <div className="space-y-5">
              {/* Batch Summary Header Cards */}
              <div className="rounded-2xl border border-[#1e293b] bg-[#0c1322] p-5 shadow-lg space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1e293b]">
                  <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#167D83]" />
                    <span>Batch Analysis Results ({batchResponse.summary.total_images} Images Processed)</span>
                  </h3>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Total Model Time: <strong className="text-cyan-300">{batchResponse.summary.total_batch_inference_time}s</strong>
                  </div>
                </div>

                {/* 5-Category Summary KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  {/* Cat 1 */}
                  <div className="rounded-xl border border-[#167D83]/40 bg-[#0d1c24] p-3 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Cat 1: Detected</span>
                    <div className="text-base font-bold text-cyan-300 font-mono">
                      {batchResponse.summary.detected_fracture_count}
                    </div>
                    <span className="text-[10px] text-slate-400">AI-Assisted Doctor Review</span>
                  </div>

                  {/* Cat 2 */}
                  <div className="rounded-xl border border-amber-500/40 bg-[#191610] p-3 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Cat 2: No Detection</span>
                    <div className="text-base font-bold text-amber-300 font-mono">
                      {batchResponse.summary.no_detection_count}
                    </div>
                    <span className="text-[10px] text-slate-400">Doctor Assessment</span>
                  </div>

                  {/* Cat 3 */}
                  <div className="rounded-xl border border-amber-600/40 bg-[#1c140d] p-3 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Cat 3: Low Conf</span>
                    <div className="text-base font-bold text-amber-200 font-mono">
                      {batchResponse.summary.low_confidence_count}
                    </div>
                    <span className="text-[10px] text-slate-400">Manual Doctor Review</span>
                  </div>

                  {/* Cat 4 */}
                  <div className="rounded-xl border border-rose-500/40 bg-[#1c0f13] p-3 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Cat 4: Failed / Error</span>
                    <div className="text-base font-bold text-rose-300 font-mono">
                      {batchResponse.summary.failed_analysis_count || batchResponse.summary.failed_count}
                    </div>
                    <span className="text-[10px] text-slate-400">Technical Image Review</span>
                  </div>

                  {/* Cat 5 */}
                  <div className="rounded-xl border border-purple-500/40 bg-[#181122] p-3 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Cat 5: Out of Scope</span>
                    <div className="text-base font-bold text-purple-300 font-mono">
                      {batchResponse.summary.out_of_scope_count || 0}
                    </div>
                    <span className="text-[10px] text-slate-400">Region Verification</span>
                  </div>
                </div>

                {/* Category Filters Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-400 text-[11px] mr-1">Filter:</span>
                    {[
                      { key: 'all', label: `All (${batchResponse.items.length})` },
                      { key: 'possible_fracture', label: `Possible Fracture (${batchResponse.summary.detected_fracture_count})` },
                      { key: 'no_fracture_detected', label: `No Detection (${batchResponse.summary.no_detection_count})` },
                      { key: 'low_confidence', label: `Low Confidence (${batchResponse.summary.low_confidence_count})` },
                      { key: 'failed_analysis', label: `Failed/Errors (${batchResponse.summary.failed_analysis_count || batchResponse.summary.failed_count})` },
                    ].map((f) => (
                      <button
                        key={f.key}
                        onClick={() => setCategoryFilter(f.key as any)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${
                          categoryFilter === f.key
                            ? 'bg-[#167D83] text-white font-bold'
                            : 'bg-[#16223d]/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Result Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredBatchItems.map((item) => (
                  <BatchResultCard
                    key={item.item_id}
                    item={item}
                    selected={selectedItemIds.has(item.item_id)}
                    onToggleSelect={(id) => {
                      setSelectedItemIds((prev) => {
                        const next = new Set(prev);
                        if (next.has(id)) next.delete(id);
                        else next.add(id);
                        return next;
                      });
                    }}
                    onInspect={(it) => setInspectingItem(it)}
                    onSendToSim={() => {}}
                    isSendingToSim={false}
                    transferredPatientId={itemSimTransfers[item.result?.abm_payload?.image_id || `img_${item.item_id}`]}
                    operatingThreshold={activeConfidence}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODE 2: SINGLE X-RAY INSPECTION (PRESERVED)             */}
      {/* ======================================================== */}
      {activeTab === 'single' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Upload Box */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0c1322] border border-[#1e293b]">
                <span className="text-xs font-semibold text-slate-400">Target Region:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRegion('Hand')}
                    className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold ${
                      selectedRegion === 'Hand' ? 'bg-[#167D83] text-white' : 'bg-[#16223d] text-slate-400'
                    }`}
                  >
                    <Hand className="h-3 w-3" /> Hand
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRegion('Leg')}
                    className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold ${
                      selectedRegion === 'Leg' ? 'bg-[#167D83] text-white' : 'bg-[#16223d] text-slate-400'
                    }`}
                  >
                    <Footprints className="h-3 w-3" /> Leg
                  </button>
                </div>
              </div>

              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (e.dataTransfer.files?.[0]) handleSelectFile(e.dataTransfer.files[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer min-h-[220px] flex flex-col items-center justify-center space-y-2 ${
                  dragOver ? 'border-[#167D83] bg-[#167D83]/10' : 'border-[#1e293b] bg-[#0c1322] hover:border-[#167D83]/60'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleSelectFile(e.target.files[0])}
                />
                <Upload className="h-8 w-8 text-[#167D83]" />
                <p className="text-xs font-semibold text-slate-200">
                  {file ? file.name : "Select or drag single radiograph"}
                </p>
                <p className="text-[10px] text-slate-500 font-mono">
                  {imgDims ? `${imgDims.width} × ${imgDims.height} px • ` : ''}PNG, JPG up to 15 MB
                </p>
              </div>

              {file && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleClearSingleImage}
                    className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1"
                  >
                    <RotateCcw className="h-3 w-3" /> Clear Image
                  </button>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-950/20 text-rose-300 text-xs">
                  {errorMessage}
                </div>
              )}

              <button
                disabled={!file || isAnalyzing}
                onClick={handleAnalyzeSingle}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#167D83] hover:bg-[#12686e] text-white font-bold text-xs shadow-lg disabled:opacity-50"
              >
                {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>{isAnalyzing ? "Processing..." : "Analyze Single Radiograph"}</span>
              </button>
            </div>

            {/* Single Preview & Findings */}
            <div className="lg:col-span-7">
              {result ? (
                <div className="space-y-4 rounded-2xl border border-[#1e293b] bg-[#0c1322] p-5 shadow-lg">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
                    <div>
                      <h3 className="text-base font-bold text-slate-100">{result.status}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{result.status_note}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-[#18324B] text-cyan-200 border border-cyan-500/40">
                      {result.detection_count} Detections
                    </span>
                  </div>

                  <CVViewsTabs
                    activeView={activeView}
                    onSelectView={(v) => { setActiveView(v); setIsAnnotatedActive(v === 'annotated'); }}
                    views={result.views}
                  />

                  <ImageViewer
                    currentSrc={result.views[activeView]}
                    originalSrc={result.views.original}
                    annotatedSrc={result.views.annotated}
                    altText={`View: ${activeView}`}
                    filename={result.image_info.filename}
                    isAnnotatedActive={isAnnotatedActive}
                    onToggleAnnotated={() => setIsAnnotatedActive(!isAnnotatedActive)}
                  />

                  <DetectionTable detections={result.detections} />

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#1e293b]">
                    <button
                      onClick={handleDownloadPdf}
                      disabled={isDownloadingPdf}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#167D83] hover:bg-[#12686e] text-xs font-semibold text-white"
                    >
                      {isDownloadingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
                      <span>PDF Report</span>
                    </button>
                    <button
                      onClick={handleDownloadJson}
                      disabled={isDownloadingJson}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#16223d] hover:bg-[#1e293b] text-xs font-semibold text-slate-300"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>JSON Export</span>
                    </button>
                    <button
                      onClick={handleSendSingleToSimulation}
                      disabled={isSendingToSim}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-xs font-semibold text-white ml-auto"
                    >
                      <Workflow className="h-3.5 w-3.5" />
                      <span>{simSuccessPatientId ? `Enqueued (${simSuccessPatientId})` : "Send to Simulation"}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[300px] rounded-2xl border border-[#1e293b] bg-[#0c1322] flex flex-col items-center justify-center p-8 text-center text-slate-600">
                  <Activity className="h-8 w-8 text-slate-700 mb-2" />
                  <p className="text-xs">Upload a radiograph to inspect YOLOv8s predictions & OpenCV enhancements</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Medical Scanning Loading Modal */}
      <BatchAnalysisLoadingModal
        isOpen={isBatchAnalyzing}
        currentIndex={batchLoadingIndex}
        totalImages={handUploads.filter((i) => i.isValid).length + legUploads.filter((i) => i.isValid).length}
        currentFilename={batchLoadingFilename}
        currentRegion={batchLoadingRegion}
        currentPreviewUrl={
          [...handUploads, ...legUploads].find((i) => i.filename === batchLoadingFilename)?.previewUrl
        }
        stepMessage={batchLoadingMessage}
      />

      {/* Modal for detailed inspection of single batch card */}
      <BatchResultModal
        item={inspectingItem}
        isOpen={inspectingItem !== null}
        onClose={() => setInspectingItem(null)}
        onSendToSim={() => {}}
        isSendingToSim={false}
        transferredPatientId={inspectingItem ? itemSimTransfers[inspectingItem.result?.abm_payload?.image_id || `img_${inspectingItem.item_id}`] : undefined}
        onNavigateToSimulation={onNavigateToSimulation}
      />
    </div>
  );
};
