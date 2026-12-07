import React, { useState, useRef } from 'react';
import { 
  Upload, 
  Hand, 
  Footprints, 
  FileText, 
  Download, 
  Loader2, 
  SlidersHorizontal,
  Workflow,
  Layers,
  Sparkles,
  Activity,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  ArrowRight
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
  onNavigateToABM?: () => void;
  onNavigateToSimulation?: () => void;
}

export const XRayAnalysisPage: React.FC<XRayAnalysisPageProps> = ({
  onAnalysisSuccess,
  activeConfidence,
  activeIoU,
  onUpdateThresholds,
  initialResult = null,
  onNavigateToABM,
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
  const [itemSimTransfers, setItemSimTransfers] = useState<Record<string, string>>({});
  const [batchTransferSuccessMessage, setBatchTransferSuccessMessage] = useState<string | null>(null);
  const [isSendingToSim, setIsSendingToSim] = useState<boolean>(false);
  const [simSuccessPatientId, setSimSuccessPatientId] = useState<string | null>(null);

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

      // Automatically enqueue processed cases into the Live Orthopedic Clinic Simulation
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

    if (previewUrl) URL.revokeObjectURL(previewUrl);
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

  const handleSendSingleToABM = () => {
    if (!result) return;
    onNavigateToABM?.();
  };

  const handleQueueSingleToSimulation = async () => {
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
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8E3] pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-[#202923] flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-full bg-[#167D83] shadow-[0_0_8px_#167D83]" />
            <span>X-ray Radiograph Analysis</span>
          </h2>
          <p className="mt-1 text-xs text-[#64736A]">
            Upload and analyse radiographic images using the FractureVision YOLOv8 detection model.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex rounded-xl bg-white p-1 border border-[#E2E8E3] text-xs self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('batch')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold transition-all ${
              activeTab === 'batch'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-[#64736A] hover:bg-[#F8FAF8] hover:text-[#202923]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Dual Hand & Leg Batch</span>
            <span className="rounded-full border border-[#CFE2D7] bg-[#E5F2EB] px-1.5 py-0.5 text-[9px] font-bold text-[#26735B]">
              Primary
            </span>
          </button>
          <button
            onClick={() => setActiveTab('single')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold transition-all ${
              activeTab === 'single'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-[#64736A] hover:bg-[#F8FAF8] hover:text-[#202923]'
            }`}
          >
            <span>Single X-Ray Inspector</span>
          </button>
        </div>
      </div>

      {/* Threshold Calibration Bar */}
      <div className="p-3.5 rounded-xl border border-[#E2E8E3] bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#167D83]" />
          <span className="font-semibold text-[#202923]">Operational Calibration:</span>
          <span className="rounded border border-[#CFE2D7] bg-[#E5F2EB] px-2 py-0.5 font-mono font-bold text-[#26735B]">
            {(activeConfidence * 100).toFixed(0)}% Conf
          </span>
          <span className="rounded border border-[#E2E8E3] bg-[#F8FAF8] px-2 py-0.5 font-mono text-[#64736A]">
            {(activeIoU * 100).toFixed(0)}% IoU
          </span>
        </div>

        <button
          onClick={() => setShowThresholdSettings(!showThresholdSettings)}
          className="flex items-center gap-1 text-[11px] font-medium text-[#64736A] hover:text-[#26735B]"
        >
          <span>{showThresholdSettings ? 'Hide Calibration Sliders' : 'Adjust Model Thresholds'}</span>
        </button>
      </div>

      {showThresholdSettings && (
        <div className="p-4 rounded-xl border border-[#CFE2D7] bg-[#F8FAF8] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#202923]">Confidence Threshold</span>
                <span className="font-mono font-bold text-[#26735B]">{(activeConfidence * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.95"
                step="0.05"
                value={activeConfidence}
                onChange={(e) => onUpdateThresholds(parseFloat(e.target.value), activeIoU)}
                className="h-1.5 w-full cursor-pointer rounded-lg bg-[#E2E8E3] accent-[#26735B]"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#202923]">NMS IoU Overlap</span>
                <span className="font-mono font-bold text-[#26735B]">{(activeIoU * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.90"
                step="0.05"
                value={activeIoU}
                onChange={(e) => onUpdateThresholds(activeConfidence, parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer rounded-lg bg-[#E2E8E3] accent-[#26735B]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Global Error Banner if any */}
      {batchError && (
        <div className="flex items-center justify-between rounded-xl border border-[#E9C0C0] bg-[#FCEDEC] p-3.5 text-xs text-[#A83232]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{batchError}</span>
          </div>
          <button onClick={() => setBatchError(null)} className="text-[11px] underline">Dismiss</button>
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

          {/* Batch Results Section */}
          {batchResponse && (
            <div className="space-y-5">
              {/* Batch Summary Header Cards */}
              <div className="rounded-2xl border border-[#E2E8E3] bg-white p-5 shadow-[0_2px_10px_rgba(32,41,35,0.03)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8E3]">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#202923]">
                    <Activity className="h-4 w-4 text-[#167D83]" />
                    <span>Batch Analysis Results ({batchResponse.summary.total_images} Images Processed)</span>
                  </h3>
                  <div className="font-mono text-[11px] text-[#64736A]">
                    Total Model Time: <strong className="text-[#26735B]">{batchResponse.summary.total_batch_inference_time}s</strong>
                  </div>
                </div>

                {batchTransferSuccessMessage && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CFE2D7] bg-[#E5F2EB] px-4 py-2.5 text-xs text-[#26735B]">
                    <span className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {batchTransferSuccessMessage}
                    </span>
                    {onNavigateToSimulation && (
                      <button
                        onClick={onNavigateToSimulation}
                        className="flex items-center gap-1 font-semibold underline hover:opacity-80"
                      >
                        <span>View in Clinic</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {/* 5-Category Summary KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  {/* Cat 1 */}
                  <div className="rounded-xl border border-[#CFE2D7] bg-[#F3F8F5] p-3 space-y-1">
                    <span className="block font-mono text-[10px] uppercase text-[#64736A]">Cat 1: Detected</span>
                    <div className="font-mono text-base font-bold text-[#26735B]">
                      {batchResponse.summary.detected_fracture_count}
                    </div>
                    <span className="text-[10px] text-[#64736A]">AI-Assisted Doctor Review</span>
                  </div>

                  {/* Cat 2 */}
                  <div className="rounded-xl border border-[#E9D2BA] bg-[#FFF4E9] p-3 space-y-1">
                    <span className="block font-mono text-[10px] uppercase text-[#64736A]">Cat 2: No Detection</span>
                    <div className="font-mono text-base font-bold text-[#9A542D]">
                      {batchResponse.summary.no_detection_count}
                    </div>
                    <span className="text-[10px] text-[#64736A]">Doctor Assessment</span>
                  </div>

                  {/* Cat 3 */}
                  <div className="rounded-xl border border-[#E9D2BA] bg-[#FFF4E9] p-3 space-y-1">
                    <span className="block font-mono text-[10px] uppercase text-[#64736A]">Cat 3: Low Conf</span>
                    <div className="font-mono text-base font-bold text-[#9A542D]">
                      {batchResponse.summary.low_confidence_count}
                    </div>
                    <span className="text-[10px] text-[#64736A]">Manual Doctor Review</span>
                  </div>

                  {/* Cat 4 */}
                  <div className="rounded-xl border border-[#E9C0C0] bg-[#FCEDEC] p-3 space-y-1">
                    <span className="block font-mono text-[10px] uppercase text-[#64736A]">Cat 4: Failed / Error</span>
                    <div className="font-mono text-base font-bold text-[#A83232]">
                      {batchResponse.summary.failed_analysis_count || batchResponse.summary.failed_count}
                    </div>
                    <span className="text-[10px] text-[#64736A]">Technical Image Review</span>
                  </div>

                  {/* Cat 5 */}
                  <div className="rounded-xl border border-[#E2E8E3] bg-[#F8FAF8] p-3 space-y-1">
                    <span className="block font-mono text-[10px] uppercase text-[#64736A]">Cat 5: Out of Scope</span>
                    <div className="font-mono text-base font-bold text-[#477C70]">
                      {batchResponse.summary.out_of_scope_count || 0}
                    </div>
                    <span className="text-[10px] text-[#64736A]">Region Verification</span>
                  </div>
                </div>

                {/* Category Filters Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="mr-1 text-[11px] text-[#64736A]">Filter:</span>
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
                            ? 'bg-[#26735B] text-white font-bold'
                            : 'bg-[#F8FAF8] text-[#64736A] hover:text-[#202923]'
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
                    onSendToSim={(item) => {
                      if (item.result) {
                        onAnalysisSuccess(item.result, item.filename);
                        setInspectingItem(null);
                        onNavigateToSimulation?.();
                      }
                    }}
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
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8E3] bg-white p-3">
                <span className="text-xs font-semibold text-[#202923]">Target Region:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRegion('Hand')}
                    aria-pressed={selectedRegion === 'Hand'}
                    className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      selectedRegion === 'Hand' ? 'border-[#26735B] bg-[#26735B] text-white' : 'border-[#E2E8E3] bg-[#F8FAF8] text-[#64736A] hover:bg-[#E5F2EB]'
                    }`}
                  >
                    <Hand className="h-3 w-3" /> Hand
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRegion('Leg')}
                    aria-pressed={selectedRegion === 'Leg'}
                    className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      selectedRegion === 'Leg' ? 'border-[#26735B] bg-[#26735B] text-white' : 'border-[#E2E8E3] bg-[#F8FAF8] text-[#64736A] hover:bg-[#E5F2EB]'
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
                className={`flex min-h-[270px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-5 text-center sm:p-6 ${
                  dragOver ? 'border-[#26735B] bg-[#E5F2EB]' : 'border-[#CFE2D7] bg-[#F8FAF8]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleSelectFile(e.target.files[0]);
                    e.currentTarget.value = '';
                  }}
                />
                {previewUrl ? (
                  <div className="flex w-full min-w-0 flex-col items-center gap-3 sm:flex-row sm:items-center sm:text-left">
                    <img
                      src={previewUrl}
                      alt={`Preview of ${file?.name || 'selected radiograph'}`}
                      className="h-32 w-full shrink-0 rounded-lg border border-[#E2E8E3] bg-[#202923] object-contain sm:w-32"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="break-all text-sm font-semibold text-[#202923]">{file?.name}</p>
                      <p className="mt-1 text-xs text-[#64736A]">
                        {imgDims ? `${imgDims.width} × ${imgDims.height} px · ` : ''}{file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : ''}
                      </p>
                      <p className="mt-2 text-[11px] text-[#64736A]">Image ready for {selectedRegion.toLowerCase()} analysis.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#CFE2D7] bg-[#E5F2EB]">
                      <Upload className="h-5 w-5 text-[#26735B]" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#202923]">Drag and drop a radiograph here</p>
                      <p className="mt-1 text-xs text-[#64736A]">Or browse your device to select one image</p>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#26735B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#477C70]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Browse Files
                </button>
                <p className="text-[11px] text-[#64736A]">Supported formats: PNG, JPG, JPEG · Maximum 15 MB</p>
              </div>

              {file && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleClearSingleImage}
                    className="flex items-center gap-1 text-xs text-[#64736A] hover:text-[#202923]"
                  >
                    <RotateCcw className="h-3 w-3" /> Clear Image
                  </button>
                </div>
              )}

              {errorMessage && (
                <div className="rounded-xl border border-[#E9C0C0] bg-[#FCEDEC] p-3 text-xs text-[#A83232]">
                  {errorMessage}
                </div>
              )}

              <button
                disabled={!file || isAnalyzing}
                onClick={handleAnalyzeSingle}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#26735B] py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#477C70] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>{isAnalyzing ? "Processing..." : "Analyse X-ray"}</span>
              </button>
            </div>

            {/* Single Preview & Findings */}
            <div className="lg:col-span-7">
              {result ? (
                <div className="space-y-4 rounded-2xl border border-[#E2E8E3] bg-white p-5 shadow-[0_2px_10px_rgba(32,41,35,0.03)]">
                  <div className={`rounded-xl border p-4 ${
                    result.detection_count > 0
                      ? 'border-[#E9D2BA] bg-[#FFF4E9]'
                      : 'border-[#E2E8E3] bg-[#F8FAF8]'
                  }`}>
                    <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                            result.detection_count > 0 ? 'bg-[#C46B37]' : 'bg-[#758078]'
                          }`} />
                          <h3 className="break-words text-base font-bold text-[#202923]">
                            {result.detection_count > 0 ? 'Possible Fracture Region Detected' : 'No Candidate Detected'}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-[#64736A]">
                          {result.detection_count > 0
                            ? `${result.detection_count} candidate region${result.detection_count === 1 ? '' : 's'} returned by the model. This is a model-generated finding, not a medical diagnosis.`
                            : 'No fracture candidate was detected at the selected confidence threshold. This does not establish that the radiograph is fracture-free.'}
                        </p>
                      </div>
                      <span className={`w-fit shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        result.detection_count > 0
                          ? 'border-[#E9D2BA] bg-white text-[#9A542D]'
                          : 'border-[#E2E8E3] bg-white text-[#64736A]'
                      }`}>
                        {result.detection_count > 0 ? 'Candidate output' : 'No candidates returned'}
                      </span>
                    </div>
                    {result.status_note && (
                      <p className="mt-2 break-words text-[11px] leading-5 text-[#64736A]">{result.status_note}</p>
                    )}
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {[
                        ['Candidates', String(result.detection_count)],
                        ['Highest confidence', result.detection_count > 0 && result.highest_confidence !== undefined ? `${(result.highest_confidence * 100).toFixed(1)}%` : '—'],
                        ['Processing time', `${result.inference_time.toFixed(3)} s`],
                        ['Image dimensions', `${result.image_info.width} × ${result.image_info.height}`],
                      ].map(([label, value]) => (
                        <div key={label} className="min-w-0 rounded-lg border border-[#E2E8E3] bg-white px-2.5 py-2">
                          <p className="text-[10px] leading-4 text-[#64736A]">{label}</p>
                          <p className="mt-1 break-words text-sm font-bold text-[#202923]">{value}</p>
                        </div>
                      ))}
                    </div>
                    {result.detections.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-[11px] font-semibold text-[#202923]">Candidate details</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {result.detections.slice(0, 4).map((detection) => {
                            const [x1, y1, x2, y2] = detection.box_int;
                            return (
                              <div key={detection.box_id} className="min-w-0 rounded-lg border border-[#E9D2BA] bg-white px-3 py-2 text-[11px]">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <span className="font-semibold text-[#202923]">Region #{detection.box_id} · {detection.class_name}</span>
                                  <span className="font-bold text-[#9A542D]">{(detection.confidence * 100).toFixed(1)}%</span>
                                </div>
                                <p className="mt-1 break-words font-mono text-[10px] text-[#64736A]">
                                  Box [{x1}, {y1}, {x2}, {y2}] · {Math.max(0, x2 - x1)} × {Math.max(0, y2 - y1)} px
                                </p>
                              </div>
                            );
                          })}
                        </div>
                        {result.detections.length > 4 && (
                          <p className="text-[10px] text-[#64736A]">Showing 4 of {result.detections.length} candidates; see the full table below.</p>
                        )}
                      </div>
                    )}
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

                  <div className="flex flex-wrap gap-2 border-t border-[#E2E8E3] pt-2">
                    <button
                      onClick={handleDownloadPdf}
                      disabled={isDownloadingPdf}
                      className="flex items-center gap-1.5 rounded-lg bg-[#26735B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#477C70]"
                    >
                      {isDownloadingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
                      <span>PDF Report</span>
                    </button>
                    <button
                      onClick={handleDownloadJson}
                      disabled={isDownloadingJson}
                      className="flex items-center gap-1.5 rounded-lg border border-[#E2E8E3] bg-white px-3 py-2 text-xs font-semibold text-[#26735B] hover:bg-[#F8FAF8]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>JSON Export</span>
                    </button>
                    <button
                      onClick={handleSendSingleToABM}
                      disabled={false}
                      className="ml-auto flex items-center gap-1.5 rounded-lg bg-[#477C70] px-3 py-2 text-xs font-semibold text-white hover:bg-[#26735B]"
                    >
                      <Workflow className="h-3.5 w-3.5" />
                      <span>Run Agent Simulation</span>
                    </button>
                    {simSuccessPatientId ? (
                      <button
                        onClick={() => onNavigateToSimulation?.()}
                        className="flex items-center gap-1.5 rounded-lg border border-[#CFE2D7] bg-[#E5F2EB] px-3 py-2 text-xs font-semibold text-[#26735B] hover:bg-[#d7ebe0]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>View in Clinic ({simSuccessPatientId})</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={handleQueueSingleToSimulation}
                        disabled={isSendingToSim}
                        className="flex items-center gap-1.5 rounded-lg border border-[#E2E8E3] bg-white px-3 py-2 text-xs font-semibold text-[#26735B] hover:bg-[#F8FAF8] disabled:opacity-50"
                      >
                        {isSendingToSim ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Workflow className="h-3.5 w-3.5" />}
                        <span>Queue to Clinic</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[300px] rounded-2xl border border-[#E2E8E3] bg-white flex flex-col items-center justify-center p-8 text-center text-[#758078]">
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
        onSendToSim={async (item) => {
          if (!item.result) return;
          setIsSendingToSim(true);
          try {
            const r = item.result;
            const payload: AddCVCaseRequest = {
              image_id: r.abm_payload?.image_id || `img_${item.item_id}`,
              filename: item.filename,
              anatomical_region: item.region,
              detection_count: item.detection_count || r.detection_count || 0,
              highest_confidence: item.highest_confidence ?? r.highest_confidence ?? undefined,
              average_confidence: r.average_confidence ?? undefined,
              inference_time: item.inference_time || r.inference_time || 0.0,
              detections: (item.boxes || r.detections || []).map((d) => ({
                box_id: d.box_id,
                class_name: d.class_name,
                confidence: d.confidence,
                box: d.box,
              })),
              original_image: item.original_image || r.views?.original,
              annotated_image: item.annotated_image || r.views?.annotated,
              category: item.category,
              category_label: item.category_label,
              routing_pathway: item.routing_pathway,
            };
            const res = await addCVCaseToSimulation(payload);
            setItemSimTransfers((prev) => ({
              ...prev,
              [payload.image_id]: res.patient_id,
            }));
          } catch (err: any) {
            setBatchError(err.message || 'Failed to queue case to clinic simulation.');
          } finally {
            setIsSendingToSim(false);
          }
        }}
        isSendingToSim={isSendingToSim}
        transferredPatientId={inspectingItem ? itemSimTransfers[inspectingItem.result?.abm_payload?.image_id || `img_${inspectingItem.item_id}`] : undefined}
        onNavigateToSimulation={onNavigateToSimulation}
      />
    </div>
  );
};
