import React, { useState } from 'react';
import { 
  Eye, 
  CheckCircle2, 
  Layers, 
  Hand, 
  Footprints, 
  AlertTriangle,
  ShieldAlert,
  Stethoscope,
  Activity,
  FileCheck
} from 'lucide-react';
import type { BatchItemResult } from '../../types';

interface BatchResultCardProps {
  item: BatchItemResult;
  selected: boolean;
  onToggleSelect: (itemId: string) => void;
  onInspect: (item: BatchItemResult) => void;
  onSendToSim: (item: BatchItemResult) => void;
  isSendingToSim: boolean;
  transferredPatientId?: string;
  operatingThreshold: number;
}

export const BatchResultCard: React.FC<BatchResultCardProps> = ({
  item,
  selected,
  onToggleSelect,
  onInspect,
  onSendToSim: _onSendToSim,
  isSendingToSim: _isSendingToSim,
  transferredPatientId,
  operatingThreshold,
}) => {
  const [showAnnotated, setShowAnnotated] = useState<boolean>(true);
  const res = item.result;

  // Determine category
  const category = item.category || (
    !item.success || !res ? 'failed_analysis' :
    res.detection_count > 0 && (res.highest_confidence || 0) >= operatingThreshold ? 'possible_fracture' :
    res.detection_count === 0 ? 'no_fracture_detected' : 'low_confidence'
  );

  const isCategory1 = category === 'possible_fracture';
  const isCategory2 = category === 'no_fracture_detected';
  const isCategory3 = category === 'low_confidence';
  const isCategory4 = category === 'failed_analysis';

  const categoryColor = 
    isCategory1 ? 'border-[#167D83]/60 bg-[#0d1c24]' :
    isCategory2 ? 'border-amber-500/40 bg-[#191610]' :
    isCategory3 ? 'border-amber-500/50 bg-[#1c140d]' :
    isCategory4 ? 'border-rose-500/50 bg-[#1c0f13]' :
    'border-purple-500/50 bg-[#181122]';

  const badgeColor =
    isCategory1 ? 'bg-[#167D83]/20 text-cyan-300 border-[#167D83]/40' :
    isCategory2 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
    isCategory3 ? 'bg-amber-600/20 text-amber-200 border-amber-600/40' :
    isCategory4 ? 'border-rose-500/40 bg-rose-500/20 text-rose-300' :
    'bg-purple-500/20 text-purple-300 border-purple-500/40';

  const categoryLabel = item.category_label || (
    isCategory1 ? 'Possible Fracture Detected' :
    isCategory2 ? 'No Fracture Detected by Model' :
    isCategory3 ? 'Low-Confidence Detection' :
    isCategory4 ? 'Failed / Invalid Analysis' :
    'Region Verification Required'
  );

  const routingPathway = item.routing_pathway || (
    isCategory1 ? 'AI-Assisted Doctor Review' :
    isCategory2 ? 'Doctor Assessment' :
    isCategory3 ? 'Manual Doctor Review' :
    isCategory4 ? 'Technical / Image Review' :
    'Region Verification / Manual Review'
  );

  const currentImgSrc = (showAnnotated && (item.annotated_image || res?.views.annotated))
    ? (item.annotated_image || res?.views.annotated)
    : (item.original_image || res?.views.original);

  return (
    <div
      className={`rounded-xl border p-3.5 flex flex-col justify-between space-y-3 transition-all ${categoryColor} ${
        selected ? 'ring-2 ring-cyan-400 shadow-lg' : 'hover:border-slate-500'
      }`}
    >
      {/* Card Header with Select Checkbox & Status */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect(item.item_id)}
            className="h-4 w-4 rounded bg-[#16223d] border-[#1f3056] text-[#167D83] focus:ring-[#167D83]/20 cursor-pointer"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-100 truncate" title={item.filename}>
              {item.filename}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono mt-0.5">
              <span className="flex items-center gap-0.5 text-cyan-300">
                {item.region === 'Hand' ? <Hand className="h-3 w-3" /> : <Footprints className="h-3 w-3" />}
                {item.region}
              </span>
              {res && (
                <>
                  <span>•</span>
                  <span>{res.inference_time.toFixed(3)}s</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Category Pill */}
        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${badgeColor}`}>
          {isCategory1 ? 'Cat 1' : isCategory2 ? 'Cat 2' : isCategory3 ? 'Cat 3' : isCategory4 ? 'Cat 4' : 'Cat 5'}
        </span>
      </div>

      {/* Image Preview Thumbnail */}
      <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#070b14] border border-[#1f3056]/80 flex items-center justify-center">
        {currentImgSrc ? (
          <img
            src={currentImgSrc}
            alt={item.filename}
            className="h-full w-full object-contain cursor-pointer"
            onClick={() => onInspect(item)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-500 space-y-1">
            <ShieldAlert className="h-8 w-8 text-rose-400" />
            <span className="text-[10px] font-mono text-rose-300">Image Error</span>
          </div>
        )}

        {/* Overlay toggle for original vs annotated if detections exist */}
        {res && res.detection_count > 0 && res.views.annotated && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowAnnotated(!showAnnotated);
            }}
            className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/75 hover:bg-black text-[10px] text-slate-200 font-mono flex items-center gap-1 border border-slate-700 shadow-sm transition-all"
            title="Toggle between original image and YOLOv8 annotated bounding boxes"
          >
            <Layers className="h-3 w-3 text-cyan-400" />
            <span>{showAnnotated ? 'Annotated' : 'Original'}</span>
          </button>
        )}

        {/* Simulation enqueued badge */}
        {transferredPatientId && (
          <span className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-950/90 text-cyan-300 border border-cyan-500/50 shadow-md">
            <CheckCircle2 className="h-3 w-3 text-cyan-400" />
            <span>Enqueued: {transferredPatientId}</span>
          </span>
        )}
      </div>

      {/* Category Diagnosis / Screening Outcome Banner */}
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-200 text-[11px] flex items-center gap-1">
            {isCategory1 ? <Activity className="h-3 w-3 text-cyan-400" /> :
             isCategory2 ? <FileCheck className="h-3 w-3 text-amber-400" /> :
             isCategory3 ? <AlertTriangle className="h-3 w-3 text-amber-400" /> :
             <AlertTriangle className="h-3 w-3 text-rose-400" />}
            {categoryLabel}
          </span>
          {res && res.detection_count > 0 && (
            <span className="text-[10px] font-mono font-bold text-cyan-300">
              {((res.highest_confidence || 0) * 100).toFixed(1)}% conf
            </span>
          )}
        </div>

        <p className="text-[10px] text-slate-400 leading-snug">
          {item.explanation || (
            isCategory1 ? `YOLOv8s localized ${res?.detection_count} candidate fracture region(s).` :
            isCategory2 ? 'Zero fracture candidates detected by the model. Eligible for doctor assessment.' :
            isCategory3 ? 'Candidate localized below threshold. Flagged for manual review.' :
            item.error_message || 'Image requires manual technical review.'
          )}
        </p>

        {/* Clinical Routing Pathway Destination */}
        <div className="p-1.5 rounded-lg bg-[#090d16] border border-[#1e293b] text-[10px] flex items-center justify-between text-slate-300">
          <span className="text-slate-400 flex items-center gap-1">
            <Stethoscope className="h-2.5 w-2.5 text-cyan-400" />
            Route:
          </span>
          <span className="font-semibold text-cyan-300">{routingPathway}</span>
        </div>
      </div>

      {/* Card Actions */}
      <div className="flex items-center justify-between pt-1 border-t border-[#1f3056]/50">
        <button
          type="button"
          onClick={() => onInspect(item)}
          className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Inspect Case</span>
        </button>

        {transferredPatientId ? (
          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 font-semibold">
            <CheckCircle2 className="h-3 w-3" />
            In ABM
          </span>
        ) : (
          <span className="text-[10px] font-mono text-slate-400">
            Auto-Sync Ready
          </span>
        )}
      </div>
    </div>
  );
};
