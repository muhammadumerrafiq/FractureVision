import React, { useState, useRef } from 'react';
import { 
  Upload, 
  Hand, 
  Footprints, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  Download, 
  Loader2, 
  X, 
  ShieldAlert, 
  SlidersHorizontal,
  Info
} from 'lucide-react';
import type { Region, AnalyzeResponse, ViewType } from '../types';
import { analyzeXray, downloadPdfReport, downloadJsonReport } from '../services/api';
import { ImageViewer } from './ImageViewer';
import { CVViewsTabs } from './CVViewsTabs';
import { DetectionTable } from './DetectionTable';

interface XRayAnalysisPageProps {
  onAnalysisSuccess: (result: AnalyzeResponse, filename: string) => void;
  activeConfidence: number;
  activeIoU: number;
  onUpdateThresholds: (conf: number, iou: number) => void;
  initialResult?: AnalyzeResponse | null;
}

export const XRayAnalysisPage: React.FC<XRayAnalysisPageProps> = ({
  onAnalysisSuccess,
  activeConfidence,
  activeIoU,
  onUpdateThresholds,
  initialResult = null,
}) => {
  // Step 1: Selected anatomical region (Metadata only)
  const [selectedRegion, setSelectedRegion] = useState<Region>('Hand');

  // Step 2 & 3: File state & Image preview
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{ width: number; height: number } | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Threshold controls (collapsible panel)
  const [showThresholdSettings, setShowThresholdSettings] = useState<boolean>(false);

  // Step 4: Loading & Error handling
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Result state
  const [result, setResult] = useState<AnalyzeResponse | null>(initialResult);
  const [activeView, setActiveView] = useState<ViewType>('annotated');
  const [isAnnotatedActive, setIsAnnotatedActive] = useState<boolean>(true);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [isDownloadingJson, setIsDownloadingJson] = useState<boolean>(false);

  // Handle file selection & client-side validation
  const handleSelectFile = (selected: File) => {
    setErrorMessage(null);
    setResult(null);

    // Validate type
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(selected.type) && !selected.name.match(/\.(jpg|jpeg|png)$/i)) {
      setErrorMessage("Unsupported file format. Please upload a standard JPG, JPEG, or PNG radiograph image.");
      return;
    }

    // Validate size (15 MB)
    if (selected.size > 15 * 1024 * 1024) {
      setErrorMessage(`File is too large (${(selected.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 15 MB.`);
      return;
    }

    setFile(selected);
    const objectUrl = URL.createObjectURL(selected);
    setPreviewUrl(objectUrl);

    // Read dimensions
    const img = new Image();
    img.onload = () => {
      setImgDims({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = objectUrl;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleSelectFile(e.dataTransfer.files[0]);
    }
  };

  const handleClearImage = () => {
    setFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setImgDims(null);
    setErrorMessage(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Run real analysis
  const handleAnalyze = async () => {
    if (!file) {
      setErrorMessage("Please upload an X-ray image before running analysis.");
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const res = await analyzeXray(file, selectedRegion, activeConfidence, activeIoU);
      setResult(res);
      setActiveView('annotated');
      setIsAnnotatedActive(true);
      onAnalysisSuccess(res, file.name);
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!result) return;
    setIsDownloadingPdf(true);
    try {
      await downloadPdfReport(result);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to download PDF report.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadJson = async () => {
    if (!result) return;
    setIsDownloadingJson(true);
    try {
      await downloadJsonReport(result);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to download JSON data.");
    } finally {
      setIsDownloadingJson(false);
    }
  };

  // Download annotated image directly
  const handleDownloadAnnotatedImage = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.views.annotated;
    a.download = `annotated_${result.image_info.filename.split('.')[0]}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Permanent Mandatory Clinical Disclaimer */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200/90 flex items-start gap-3 shadow-sm">
        <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-amber-300">
            MANDATORY RESEARCH DISCLAIMER
          </p>
          <p className="leading-relaxed">
            Research prototype trained on FracAtlas only. Not clinically validated. Not a medical diagnosis.
            Performance on X-rays from other sources is not guaranteed. Do not make diagnostic or treatment decisions based on this system.
          </p>
        </div>
      </div>

      {/* Input Configuration Panel (Steps 1 to 4) */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-6 shadow-md space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f3056] pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span>X-ray Radiograph Intake &amp; Inference Pipeline</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select anatomical metadata, provide radiograph, and run single-class YOLOv8s detection
            </p>
          </div>

          {/* Inference Thresholds Quick-Toggle */}
          <button
            onClick={() => setShowThresholdSettings(!showThresholdSettings)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#1f3056] bg-[#16223d] text-xs font-mono text-slate-300 hover:text-white hover:border-cyan-500/50 transition-colors"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-400" />
            <span>Conf: {activeConfidence.toFixed(2)} | IoU: {activeIoU.toFixed(2)}</span>
          </button>
        </div>

        {/* Collapsible Threshold Adjuster */}
        {showThresholdSettings && (
          <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/60 p-4 grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">Operating Confidence Threshold:</span>
                <span className="font-mono text-cyan-300 font-bold">{activeConfidence.toFixed(2)}</span>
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
                <span>0.05 (High Recall)</span>
                <span className="text-cyan-400">Default: 0.23 (Trained)</span>
                <span>0.95 (High Precision)</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">NMS IoU Threshold:</span>
                <span className="font-mono text-cyan-300 font-bold">{activeIoU.toFixed(2)}</span>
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
        )}

        {/* STEP 1: Choose Anatomical Region */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300 font-mono text-[11px]">
              1
            </span>
            <span>Target Anatomical Region (Metadata Selection)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            {/* Hand Card */}
            <button
              type="button"
              onClick={() => setSelectedRegion('Hand')}
              className={`flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
                selectedRegion === 'Hand'
                  ? 'bg-cyan-500/15 border-cyan-500 text-slate-100 shadow-sm ring-1 ring-cyan-500/30'
                  : 'bg-[#16223d]/60 border-[#1f3056] text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
              }`}
            >
              <div className={`p-3 rounded-lg ${selectedRegion === 'Hand' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-[#0d1527] text-slate-400'}`}>
                <Hand className="h-6 w-6" />
              </div>
              <div>
                <div className="font-bold text-sm text-slate-100">Hand Region</div>
                <div className="text-xs text-slate-400 mt-0.5">Wrist, Metacarpal, Phalanges X-rays</div>
              </div>
            </button>

            {/* Leg Card */}
            <button
              type="button"
              onClick={() => setSelectedRegion('Leg')}
              className={`flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
                selectedRegion === 'Leg'
                  ? 'bg-cyan-500/15 border-cyan-500 text-slate-100 shadow-sm ring-1 ring-cyan-500/30'
                  : 'bg-[#16223d]/60 border-[#1f3056] text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
              }`}
            >
              <div className={`p-3 rounded-lg ${selectedRegion === 'Leg' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-[#0d1527] text-slate-400'}`}>
                <Footprints className="h-6 w-6" />
              </div>
              <div>
                <div className="font-bold text-sm text-slate-100">Leg Region</div>
                <div className="text-xs text-slate-400 mt-0.5">Femur, Tibia, Fibula, Ankle X-rays</div>
              </div>
            </button>
          </div>
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-cyan-400" />
            <span>Region selection is passed as metadata only. The model has one class (<code className="text-cyan-300">fracture</code>) for all regions.</span>
          </p>
        </div>

        {/* STEP 2: Drag and Drop Upload Area */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300 font-mono text-[11px]">
                2
              </span>
              <span>Upload Radiograph File</span>
            </div>
            {file && (
              <button
                onClick={handleClearImage}
                className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
              >
                <X className="h-3.5 w-3.5" />
                <span>Remove File</span>
              </button>
            )}
          </div>

          {!file ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                dragOver
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-[#1f3056] hover:border-cyan-500/50 bg-[#16223d]/30 hover:bg-[#16223d]/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleSelectFile(e.target.files[0]);
                  }
                }}
              />
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="p-3.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                  <Upload className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-200">
                    Drag and drop your bone X-ray radiograph here, or <span className="text-cyan-400 underline underline-offset-2">browse files</span>
                  </p>
                  <p className="text-xs text-slate-400">
                    Supports JPG, JPEG, and PNG (Grayscale X-rays, min 200px, max 15 MB)
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 3: Preview Details Panel */
            <div className="rounded-xl border border-[#1f3056] bg-[#16223d]/50 p-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {previewUrl && (
                  <div className="h-16 w-16 shrink-0 rounded-lg overflow-hidden border border-[#1f3056] bg-black">
                    <img src={previewUrl} alt="Thumbnail preview" className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="min-w-0 space-y-1">
                  <div className="font-semibold text-sm text-slate-100 truncate">
                    {file.name}
                  </div>
                  <div className="text-xs text-slate-400 font-mono flex flex-wrap items-center gap-3">
                    <span>Size: {(file.size / 1024).toFixed(1)} KB</span>
                    {imgDims && (
                      <span>Resolution: {imgDims.width} x {imgDims.height} px</span>
                    )}
                    <span className="text-cyan-400">Region: {selectedRegion}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg border border-[#1f3056] text-xs text-slate-300 hover:bg-[#16223d]"
                >
                  Change Image
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleSelectFile(e.target.files[0]);
                    }
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Error Validation Alert */}
        {errorMessage && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">Validation or Processing Notice:</p>
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* STEP 4: Prominent Analyze Button */}
        <div>
          <button
            type="button"
            disabled={!file || isAnalyzing}
            onClick={handleAnalyze}
            className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all shadow-md ${
              !file || isAnalyzing
                ? 'bg-[#1f3056] text-slate-500 cursor-not-allowed'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 active:scale-[0.99] shadow-cyan-500/20'
            }`}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Running YOLOv8s Inference (640 px)...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-5 w-5" />
                <span>Analyze X-ray Radiograph</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ANALYSIS RESULTS SECTION */}
      {result && (
        <div className="space-y-6 pt-2">
          {/* Finding Status Alert Banner */}
          <div
            className={`rounded-xl border p-5 shadow-lg ${
              result.detection_count > 0
                ? 'border-cyan-500/50 bg-[#0d1f33]'
                : 'border-slate-700 bg-[#0d1527]'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-3 w-3 rounded-full ${
                      result.detection_count > 0 ? 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]' : 'bg-slate-400'
                    }`}
                  />
                  <h3 className="text-lg font-bold text-slate-100">
                    Finding: {result.status}
                  </h3>
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-semibold bg-[#16223d] border border-[#1f3056] text-cyan-300">
                    {result.detection_count} {result.detection_count === 1 ? 'Detection' : 'Detections'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 max-w-4xl leading-relaxed">
                  {result.status_note}
                </p>
              </div>

              {/* Action Buttons: Downloads */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleDownloadAnnotatedImage}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#16223d] hover:bg-[#1f3056] border border-[#1f3056] text-xs font-medium text-slate-200 transition-colors"
                  title="Download Annotated Image (PNG)"
                >
                  <Download className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Annotated Image</span>
                </button>
                <button
                  disabled={isDownloadingPdf}
                  onClick={handleDownloadPdf}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-slate-950 transition-colors shadow-sm"
                  title="Download Medical Research PDF Report"
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" />
                  )}
                  <span>PDF Report</span>
                </button>
                <button
                  disabled={isDownloadingJson}
                  onClick={handleDownloadJson}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#16223d] hover:bg-[#1f3056] border border-[#1f3056] text-xs font-medium text-slate-200 transition-colors"
                  title="Download Full Analysis JSON"
                >
                  {isDownloadingJson ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>JSON</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quantitative Real Metrics Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-3 space-y-1">
              <span className="text-[11px] text-slate-400">Target Region</span>
              <div className="text-base font-bold text-slate-100">{result.region}</div>
            </div>
            <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-3 space-y-1">
              <span className="text-[11px] text-slate-400">Detections Count</span>
              <div className="text-base font-bold text-cyan-300 font-mono">{result.detection_count}</div>
            </div>
            <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-3 space-y-1">
              <span className="text-[11px] text-slate-400">Max Confidence</span>
              <div className="text-base font-bold text-slate-100 font-mono">
                {result.highest_confidence !== undefined && result.highest_confidence !== null
                  ? `${(result.highest_confidence * 100).toFixed(1)}%`
                  : 'N/A'}
              </div>
            </div>
            <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-3 space-y-1">
              <span className="text-[11px] text-slate-400">Avg Confidence</span>
              <div className="text-base font-bold text-slate-100 font-mono">
                {result.average_confidence !== undefined && result.average_confidence !== null
                  ? `${(result.average_confidence * 100).toFixed(1)}%`
                  : 'N/A'}
              </div>
            </div>
            <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-3 space-y-1">
              <span className="text-[11px] text-slate-400">Inference Time</span>
              <div className="text-base font-bold text-slate-100 font-mono">
                {result.inference_time.toFixed(3)}s
              </div>
            </div>
            <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-3 space-y-1">
              <span className="text-[11px] text-slate-400">Source Resolution</span>
              <div className="text-base font-bold text-slate-100 font-mono">
                {result.image_info.width}x{result.image_info.height}
              </div>
            </div>
          </div>

          {/* Computer Vision Processing Views Selector */}
          <CVViewsTabs
            activeView={activeView}
            onSelectView={(v) => {
              setActiveView(v);
              setIsAnnotatedActive(v === 'annotated');
            }}
            views={result.views}
          />

          {/* Interactive Image Viewer */}
          <ImageViewer
            currentSrc={result.views[activeView]}
            originalSrc={result.views.original}
            annotatedSrc={result.views.annotated}
            altText={`X-ray view: ${activeView}`}
            filename={result.image_info.filename}
            isAnnotatedActive={isAnnotatedActive}
            onToggleAnnotated={() => setIsAnnotatedActive(!isAnnotatedActive)}
          />

          {/* Detection Details Table */}
          <DetectionTable detections={result.detections} />
        </div>
      )}
    </div>
  );
};
