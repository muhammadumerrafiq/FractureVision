import React, { useRef, useState } from 'react';
import { 
  Hand, 
  Footprints, 
  Upload, 
  Trash2, 
  AlertCircle, 
  Sparkles,
  Image as ImageIcon,
  AlertTriangle
} from 'lucide-react';
import type { Region } from '../../types';

export interface DualUploadItem {
  id: string;
  file: File;
  previewUrl: string;
  filename: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  region: Region;
  isValid: boolean;
  validationError?: string;
  isDuplicate?: boolean;
}

interface DualRegionUploadSectionProps {
  handItems: DualUploadItem[];
  legItems: DualUploadItem[];
  onAddFiles: (files: FileList | File[], targetRegion: Region) => void;
  onRemoveItem: (id: string) => void;
  onClearSection: (region: Region) => void;
  onClearAll: () => void;
  onAnalyzeAll: () => void;
  isAnalyzing: boolean;
}

export const DualRegionUploadSection: React.FC<DualRegionUploadSectionProps> = ({
  handItems,
  legItems,
  onAddFiles,
  onRemoveItem,
  onClearSection,
  onClearAll,
  onAnalyzeAll,
  isAnalyzing,
}) => {
  const [handDragOver, setHandDragOver] = useState<boolean>(false);
  const [legDragOver, setLegDragOver] = useState<boolean>(false);

  const handInputRef = useRef<HTMLInputElement>(null);
  const legInputRef = useRef<HTMLInputElement>(null);

  const totalCount = handItems.length + legItems.length;
  const totalValid = handItems.filter((i) => i.isValid).length + legItems.filter((i) => i.isValid).length;
  const hasDuplicates = [...handItems, ...legItems].some((i) => i.isDuplicate);

  const handleDrag = (e: React.DragEvent, region: Region, isOver: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    if (region === 'Hand') setHandDragOver(isOver);
    else setLegDragOver(isOver);
  };

  const handleDrop = (e: React.DragEvent, region: Region) => {
    e.preventDefault();
    e.stopPropagation();
    if (region === 'Hand') setHandDragOver(false);
    else setLegDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files, region);
    }
  };

  const renderGalleryCard = (item: DualUploadItem) => {
    const sizeMb = (item.sizeBytes / (1024 * 1024)).toFixed(1);

    return (
      <div
        key={item.id}
        className={`relative rounded-xl border p-2.5 bg-white flex flex-col justify-between transition-all group ${
          !item.isValid
            ? 'border-[#E9C0C0] bg-[#FCEDEC] shadow-sm'
            : item.isDuplicate
            ? 'border-[#E9D2BA] bg-[#FFF4E9]'
            : 'border-[#E2E8E3] hover:border-[#26735B]/60 hover:shadow-md'
        }`}
      >
        {/* Preview Thumbnail */}
        <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#F8FAF8] border border-[#E2E8E3] flex items-center justify-center">
          {item.previewUrl ? (
            <img
              src={item.previewUrl}
              alt={item.filename}
              className="h-full w-full object-contain transition-transform group-hover:scale-105 duration-300"
            />
          ) : (
            <ImageIcon className="h-6 w-6 text-slate-600" />
          )}

          {/* Individual Remove Button */}
          <button
            type="button"
            onClick={() => onRemoveItem(item.id)}
            disabled={isAnalyzing}
            className="absolute right-1.5 top-1.5 rounded-md bg-black/70 p-1 text-white transition-colors hover:bg-rose-600 hover:text-white disabled:opacity-50"
            title="Remove image"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          {/* Region tag badge */}
          <span
            className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider backdrop-blur-md ${
              item.region === 'Hand'
                ? 'bg-[#167D83]/80 text-white'
                : 'border border-[#CFE2D7] bg-white/95 text-[#26735B]'
            }`}
          >
            {item.region}
          </span>
        </div>

        {/* File Metadata */}
        <div className="mt-2 space-y-1">
          <p className="text-[11px] font-semibold text-[#202923] truncate" title={item.filename}>
            {item.filename}
          </p>
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span>{sizeMb} MB</span>
            {item.width && item.height && (
              <span>{item.width}×{item.height}</span>
            )}
          </div>

          {/* Validation Warnings */}
          {!item.isValid && (
            <div className="p-1 rounded bg-rose-500/20 text-rose-300 text-[10px] flex items-center gap-1 leading-tight">
              <AlertCircle className="h-3 w-3 shrink-0" />
              <span className="truncate">{item.validationError}</span>
            </div>
          )}

          {item.isDuplicate && (
            <div className="p-1 rounded bg-amber-500/20 text-amber-300 text-[10px] flex items-center gap-1 leading-tight">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span className="truncate">Duplicate filename</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Dual Upload Sections: Hand (A) & Leg (B) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ========================================================= */}
        {/* SECTION A: HAND X-RAYS                                   */}
        {/* ========================================================= */}
        <div className="rounded-2xl border border-[#E2E8E3] bg-white p-5 shadow-[0_2px_10px_rgba(32,41,35,0.03)] flex flex-col justify-between space-y-4">
          {/* Section Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8E3]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#E5F2EB] border border-[#CFE2D7] flex items-center justify-center text-[#26735B]">
                <Hand className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#202923] flex items-center gap-2">
                  <span>A. Hand X-rays</span>
                  <span className="rounded-full border border-[#CFE2D7] bg-[#F8FAF8] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#26735B]">
                    {handItems.length} selected
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Carpal, metacarpal, phalanges & wrist radiograph cohort
                </p>
              </div>
            </div>

            {handItems.length > 0 && (
              <button
                type="button"
                onClick={() => onClearSection('Hand')}
                disabled={isAnalyzing}
                className="text-[11px] text-slate-400 hover:text-rose-400 font-medium transition-colors"
              >
                Clear Hand
              </button>
            )}
          </div>

          {/* Hand Drag & Drop Area */}
          <div
            onDragEnter={(e) => handleDrag(e, 'Hand', true)}
            onDragOver={(e) => handleDrag(e, 'Hand', true)}
            onDragLeave={(e) => handleDrag(e, 'Hand', false)}
            onDrop={(e) => handleDrop(e, 'Hand')}
            onClick={() => handInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
              handDragOver
                ? 'border-[#26735B] bg-[#E5F2EB] scale-[1.01]'
                : 'border-[#E2E8E3] hover:border-[#26735B]/50 bg-[#F8FAF8] hover:bg-white'
            }`}
          >
            <input
              ref={handInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={(e) => e.target.files && onAddFiles(e.target.files, 'Hand')}
              className="hidden"
            />
            <div className="flex flex-col items-center justify-center space-y-2">
              <div className="h-10 w-10 rounded-full bg-[#E5F2EB] text-[#26735B] flex items-center justify-center">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-200">
                  Drop Hand radiographs here, or <span className="text-[#167D83] underline">browse files</span>
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Multi-file select supported • PNG, JPG up to 15 MB each
                </p>
              </div>
            </div>
          </div>

          {/* Hand Preview Gallery */}
          {handItems.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Hand Gallery ({handItems.length} images)</span>
                <span>{handItems.filter((i) => i.isValid).length} ready</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto p-1 rounded-xl bg-[#F8FAF8] border border-[#E2E8E3]">
                {handItems.map((item) => renderGalleryCard(item))}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-slate-600 text-xs italic">
              No Hand X-rays added yet
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* SECTION B: LEG X-RAYS                                    */}
        {/* ========================================================= */}
        <div className="rounded-2xl border border-[#E2E8E3] bg-white p-5 shadow-[0_2px_10px_rgba(32,41,35,0.03)] flex flex-col justify-between space-y-4">
          {/* Section Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8E3]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#E5F2EB] border border-[#CFE2D7] flex items-center justify-center text-[#26735B]">
                <Footprints className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#202923] flex items-center gap-2">
                  <span>B. Leg X-rays</span>
                  <span className="rounded-full border border-[#CFE2D7] bg-[#F8FAF8] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#26735B]">
                    {legItems.length} selected
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Femur, tibia, fibula, patella & ankle radiograph cohort
                </p>
              </div>
            </div>

            {legItems.length > 0 && (
              <button
                type="button"
                onClick={() => onClearSection('Leg')}
                disabled={isAnalyzing}
                className="text-[11px] text-slate-400 hover:text-rose-400 font-medium transition-colors"
              >
                Clear Leg
              </button>
            )}
          </div>

          {/* Leg Drag & Drop Area */}
          <div
            onDragEnter={(e) => handleDrag(e, 'Leg', true)}
            onDragOver={(e) => handleDrag(e, 'Leg', true)}
            onDragLeave={(e) => handleDrag(e, 'Leg', false)}
            onDrop={(e) => handleDrop(e, 'Leg')}
            onClick={() => legInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
              legDragOver
                ? 'border-cyan-500 bg-cyan-500/10 scale-[1.01]'
                : 'border-[#E2E8E3] hover:border-[#26735B]/50 bg-[#F8FAF8] hover:bg-white'
            }`}
          >
            <input
              ref={legInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={(e) => e.target.files && onAddFiles(e.target.files, 'Leg')}
              className="hidden"
            />
            <div className="flex flex-col items-center justify-center space-y-2">
              <div className="h-10 w-10 rounded-full bg-[#E5F2EB] text-[#26735B] border border-[#CFE2D7] flex items-center justify-center">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#202923]">
                  Drop Leg radiographs here, or <span className="text-[#26735B] underline">browse files</span>
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Multi-file select supported • PNG, JPG up to 15 MB each
                </p>
              </div>
            </div>
          </div>

          {/* Leg Preview Gallery */}
          {legItems.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Leg Gallery ({legItems.length} images)</span>
                <span>{legItems.filter((i) => i.isValid).length} ready</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto p-1 rounded-xl bg-[#F8FAF8] border border-[#E2E8E3]">
                {legItems.map((item) => renderGalleryCard(item))}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-slate-600 text-xs italic">
              No Leg X-rays added yet
            </div>
          )}
        </div>
      </div>

      {/* Batch Control Action Bar */}
      <div className="rounded-2xl border border-[#E2E8E3] bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[0_2px_10px_rgba(32,41,35,0.03)]">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Batch Queue:</span>
            <span className="font-mono font-bold text-slate-100 text-sm">
              {totalCount} Total
            </span>
            <span className="text-slate-400 text-[11px]">
              ({handItems.length} Hand, {legItems.length} Leg)
            </span>
          </div>

          {hasDuplicates && (
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              Duplicate filenames detected
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {totalCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              disabled={isAnalyzing}
              className="rounded-xl border border-[#E2E8E3] px-3 py-2 text-xs font-semibold text-[#64736A] transition-colors hover:border-[#26735B] hover:bg-[#F8FAF8] hover:text-[#202923]"
            >
              Clear All
            </button>
          )}

          <button
            type="button"
            onClick={onAnalyzeAll}
            disabled={totalValid === 0 || isAnalyzing}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#167D83] hover:bg-[#12686e] text-white font-bold text-xs shadow-lg shadow-[#167D83]/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <Sparkles className="h-4 w-4" />
            <span>Analyze All X-rays ({totalValid})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
