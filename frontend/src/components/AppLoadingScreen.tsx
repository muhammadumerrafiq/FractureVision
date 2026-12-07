import React from 'react';

interface AppLoadingScreenProps {
  message?: string;
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({
  message = "Initializing Orthopedic Medical Imaging & Simulation Platform...",
}) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070b14] text-slate-100 p-6 select-none font-sans">
      <div className="relative flex flex-col items-center max-w-sm w-full space-y-6 text-center">
        {/* Skeletal Radiograph Visual with Scanning Line */}
        <div className="relative aspect-square w-44 rounded-2xl overflow-hidden bg-[#0c1424] border-2 border-[#167D83]/60 p-4 shadow-2xl shadow-cyan-950/80 flex items-center justify-center">
          {/* Subtle skeletal SVG line illustration */}
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full text-[#167D83]/40 stroke-current fill-none stroke-2 stroke-linecap-round stroke-linejoin-round"
          >
            {/* Hand skeletal outline representation */}
            <path d="M 50,85 L 50,65 M 40,82 L 42,65 M 60,82 L 58,65" />
            <path d="M 42,65 L 30,50 L 25,38" />
            <path d="M 46,65 L 42,45 L 40,30" />
            <path d="M 50,65 L 50,42 L 50,25" />
            <path d="M 54,65 L 58,45 L 60,30" />
            <path d="M 58,65 L 70,52 L 75,42" />
            {/* Joint nodes */}
            <circle cx="50" cy="65" r="3" className="fill-[#167D83]/60" />
            <circle cx="42" cy="65" r="2.5" className="fill-[#167D83]/60" />
            <circle cx="58" cy="65" r="2.5" className="fill-[#167D83]/60" />
            <circle cx="50" cy="42" r="2" className="fill-[#167D83]/60" />
            <circle cx="42" cy="45" r="2" className="fill-[#167D83]/60" />
            <circle cx="58" cy="45" r="2" className="fill-[#167D83]/60" />
          </svg>

          {/* Animated Medical Scanning Laser Line */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div 
              className="w-full h-1 bg-gradient-to-r from-transparent via-[#167D83] to-transparent shadow-[0_0_12px_#167D83]"
              style={{
                animation: 'appScanline 2.2s ease-in-out infinite alternate',
              }}
            />
          </div>

          {/* Orthopedic Cross Icon */}
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#18324B]/90 text-cyan-200 border border-cyan-500/30">
            X-RAY
          </span>
        </div>

        {/* Branding & Subtitle */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#167D83] animate-ping" />
            <h1 className="text-xl font-bold tracking-tight text-slate-100">
              FractureVision
            </h1>
          </div>
          <p className="text-xs font-mono uppercase tracking-wider text-cyan-300">
            Orthopedic AI & ABM Simulation System
          </p>
        </div>

        {/* Stepped Loading Text */}
        <div className="space-y-2 w-full">
          <p className="text-xs text-slate-400 font-medium animate-pulse">
            {message}
          </p>
          <div className="w-full bg-[#16223d] h-1.5 rounded-full overflow-hidden border border-[#1e293b]">
            <div 
              className="bg-gradient-to-r from-[#18324B] to-[#167D83] h-full rounded-full"
              style={{ animation: 'appProgress 2s ease-in-out infinite' }}
            />
          </div>
        </div>
      </div>

      <style>{`
        @keyframes appScanline {
          0% { transform: translateY(0); }
          100% { transform: translateY(160px); }
        }
        @keyframes appProgress {
          0% { width: 10%; margin-left: 0; }
          50% { width: 70%; margin-left: 15%; }
          100% { width: 30%; margin-left: 70%; }
        }
      `}</style>
    </div>
  );
};
