import React from 'react';
import { Scan, Activity } from 'lucide-react';
import type { Region } from '../../types';

interface BatchAnalysisLoadingModalProps {
  isOpen: boolean;
  currentIndex: number;
  totalImages: number;
  currentFilename?: string;
  currentRegion?: Region;
  currentPreviewUrl?: string;
  stepMessage?: string;
}

export const BatchAnalysisLoadingModal: React.FC<BatchAnalysisLoadingModalProps> = ({
  isOpen,
  currentIndex,
  totalImages,
  currentFilename,
  currentRegion = 'Hand',
  currentPreviewUrl,
  stepMessage = 'Detecting candidate regions with YOLOv8s...',
}) => {
  if (!isOpen) return null;

  const progressPct = totalImages > 0 ? Math.round((currentIndex / totalImages) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl border border-[#167D83]/60 bg-[#0d1627] p-6 shadow-2xl shadow-cyan-950/70 space-y-5 text-center">
        {/* Radiology Scanning View */}
        <div className="relative mx-auto aspect-square w-48 rounded-xl overflow-hidden bg-[#070b14] border border-[#1e293b] flex items-center justify-center">
          {currentPreviewUrl ? (
            <img
              src={currentPreviewUrl}
              alt="Analyzing X-ray"
              className="h-full w-full object-contain filter contrast-125"
            />
          ) : (
            <div className="flex flex-col items-center text-slate-500 space-y-1">
              <Scan className="h-10 w-10 text-[#167D83] animate-pulse" />
              <span className="text-[10px] font-mono">Radiograph Buffer</span>
            </div>
          )}

          {/* Animated Medical Scanning Laser Line */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div 
              className="w-full h-1 bg-gradient-to-r from-transparent via-[#167D83] to-transparent shadow-[0_0_12px_#167D83] animate-pulse"
              style={{
                animation: 'scanline 2s ease-in-out infinite alternate',
              }}
            />
          </div>

          {/* Anatomical Region Tag */}
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-[#18324B]/90 text-cyan-200 border border-cyan-500/30">
            {currentRegion} Radiograph
          </span>
        </div>

        {/* Status Messages */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2 text-slate-100 font-bold text-sm">
            <Activity className="h-4 w-4 text-[#167D83] animate-pulse" />
            <span>Analyzing Radiograph {currentIndex} of {totalImages}</span>
          </div>
          <p className="text-xs text-[#167D83] font-medium animate-pulse">
            {stepMessage}
          </p>
          {currentFilename && (
            <p className="text-[11px] text-slate-400 font-mono truncate max-w-xs mx-auto">
              {currentFilename}
            </p>
          )}
        </div>

        {/* Progress Bar & Percentage */}
        <div className="space-y-1">
          <div className="w-full bg-[#16223d] h-2.5 rounded-full overflow-hidden border border-[#1e293b]">
            <div
              className="bg-gradient-to-r from-[#18324B] to-[#167D83] h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono px-0.5">
            <span>Overall Batch Progress</span>
            <span className="font-bold text-cyan-300">{progressPct}%</span>
          </div>
        </div>

        <p className="text-[10px] text-slate-500 italic">
          Controlled inference execution preserving image metadata and memory safety.
        </p>
      </div>

      <style>{`
        @keyframes scanline {
          0% { transform: translateY(0); }
          100% { transform: translateY(180px); }
        }
      `}</style>
    </div>
  );
};
