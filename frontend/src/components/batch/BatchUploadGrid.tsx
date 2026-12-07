import React from 'react';
import { Trash2, AlertCircle, Hand, Footprints, Image as ImageIcon } from 'lucide-react';
import type { Region } from '../../types';

export interface UploadedBatchItem {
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
}

interface BatchUploadGridProps {
  items: UploadedBatchItem[];
  onRemoveItem: (id: string) => void;
  onUpdateRegion: (id: string, region: Region) => void;
}

export const BatchUploadGrid: React.FC<BatchUploadGridProps> = ({
  items,
  onRemoveItem,
  onUpdateRegion,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {items.map((item) => {
        const sizeMb = (item.sizeBytes / (1024 * 1024)).toFixed(1);

        return (
          <div
            key={item.id}
            className={`rounded-xl border p-3 bg-[#16223d]/60 relative flex flex-col justify-between group transition-all ${
              item.isValid ? 'border-[#1f3056] hover:border-cyan-500/50' : 'border-rose-500/50 bg-rose-950/20'
            }`}
          >
            {/* Thumbnail */}
            <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#0d1527] border border-[#1f3056]/80 flex items-center justify-center">
              {item.previewUrl ? (
                <img
                  src={item.previewUrl}
                  alt={item.filename}
                  className="h-full w-full object-contain"
                />
              ) : (
                <ImageIcon className="h-8 w-8 text-slate-600" />
              )}

              {/* Remove button overlay */}
              <button
                type="button"
                onClick={() => onRemoveItem(item.id)}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors"
                title="Remove image from batch"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Info and Region selector */}
            <div className="mt-2.5 space-y-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate" title={item.filename}>
                  {item.filename}
                </p>
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-0.5">
                  <span>{sizeMb} MB</span>
                  {item.width && item.height && (
                    <span>{item.width}×{item.height}</span>
                  )}
                </div>
              </div>

              {/* Validation Warning if invalid */}
              {!item.isValid && (
                <div className="p-1.5 rounded bg-rose-500/20 border border-rose-500/30 text-[10px] text-rose-300 flex items-center gap-1 leading-tight">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span className="truncate">{item.validationError}</span>
                </div>
              )}

              {/* Per-Image Anatomical Region Override */}
              <div className="flex items-center justify-between pt-1 border-t border-[#1f3056]/60">
                <span className="text-[10px] text-slate-400 font-medium">Region:</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateRegion(item.id, 'Hand')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                      item.region === 'Hand'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'bg-[#0d1527] text-slate-400 hover:text-slate-200 border border-[#1f3056]'
                    }`}
                  >
                    <Hand className="h-2.5 w-2.5" />
                    <span>Hand</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateRegion(item.id, 'Leg')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                      item.region === 'Leg'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'bg-[#0d1527] text-slate-400 hover:text-slate-200 border border-[#1f3056]'
                    }`}
                  >
                    <Footprints className="h-2.5 w-2.5" />
                    <span>Leg</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
