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
        className={`relative rounded-xl border p-2.5 bg-[#0f172a] flex flex-col justify-between transition-all group ${
          !item.isValid
            ? 'border-rose-500/60 bg-rose-950/20 shadow-sm'
            : item.isDuplicate
            ? 'border-amber-500/50 bg-amber-950/20'
            : 'border-[#1e293b] hover:border-[#167D83]/60 hover:shadow-md'
        }`}
      >
        {/* Preview Thumbnail */}
        <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#0a0f1d] border border-[#1e293b] flex items-center justify-center">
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
            className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/70 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
            title="Remove image"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          {/* Region tag badge */}
          <span
            className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider backdrop-blur-md ${
              item.region === 'Hand'
                ? 'bg-[#167D83]/80 text-white'
                : 'bg-[#18324B]/90 text-cyan-200 border border-cyan-500/30'
            }`}
          >
            {item.region}
          </span>
        </div>

        {/* File Metadata */}
        <div className="mt-2 space-y-1">
          <p className="text-[11px] font-semibold text-slate-200 truncate" title={item.filename}>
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
        <div className="rounded-2xl border border-[#1e293b] bg-[#0c1322] p-5 shadow-lg flex flex-col justify-between space-y-4">
          {/* Section Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#167D83]/15 border border-[#167D83]/30 flex items-center justify-center text-[#167D83]">
                <Hand className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <span>A. Hand X-rays</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#167D83]/20 text-cyan-300 border border-[#167D83]/40">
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
                ? 'border-[#167D83] bg-[#167D83]/10 scale-[1.01]'
                : 'border-[#1e293b] hover:border-[#167D83]/50 bg-[#090e1a]/60 hover:bg-[#090e1a]'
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
              <div className="h-10 w-10 rounded-full bg-[#167D83]/15 text-[#167D83] flex items-center justify-center">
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto p-1 rounded-xl bg-[#080d18] border border-[#1e293b]/60">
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
        <div className="rounded-2xl border border-[#1e293b] bg-[#0c1322] p-5 shadow-lg flex flex-col justify-between space-y-4">
          {/* Section Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#18324B]/40 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Footprints className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <span>B. Leg X-rays</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-950/60 text-cyan-300 border border-cyan-700/50">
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
                : 'border-[#1e293b] hover:border-cyan-500/50 bg-[#090e1a]/60 hover:bg-[#090e1a]'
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
              <div className="h-10 w-10 rounded-full bg-cyan-950/50 text-cyan-400 border border-cyan-800 flex items-center justify-center">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-200">
                  Drop Leg radiographs here, or <span className="text-cyan-400 underline">browse files</span>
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto p-1 rounded-xl bg-[#080d18] border border-[#1e293b]/60">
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
      <div className="rounded-2xl border border-[#1e293b] bg-[#0f172a] p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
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
              className="px-3 py-2 rounded-xl border border-[#1e293b] text-xs font-semibold text-slate-400 hover:text-white hover:border-slate-500 transition-colors"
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
