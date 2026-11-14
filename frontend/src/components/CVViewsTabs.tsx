import React from 'react';
import type { ViewType, ProcessedViews } from '../types';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Contrast, 
  Sliders, 
  Filter, 
  Grid 
} from 'lucide-react';

interface CVViewsTabsProps {
  activeView: ViewType;
  onSelectView: (view: ViewType) => void;
  views: ProcessedViews;
}

export const CVViewsTabs: React.FC<CVViewsTabsProps> = ({
  activeView,
  onSelectView,
  views,
}) => {
  const tabs = [
    {
      id: 'annotated' as ViewType,
      label: 'YOLO Detection',
      icon: Sparkles,
      desc: 'Original with bounding boxes & confidence tags',
      src: views.annotated,
    },
    {
      id: 'original' as ViewType,
      label: 'Original Radiograph',
      icon: ImageIcon,
      desc: 'Exact radiograph with EXIF orientation',
      src: views.original,
    },
    {
      id: 'grayscale' as ViewType,
      label: 'Grayscale',
      icon: Contrast,
      desc: 'Standardized single-channel intensity',
      src: views.grayscale,
    },
    {
      id: 'clahe' as ViewType,
      label: 'CLAHE Enhanced',
      icon: Sliders,
      desc: 'Adaptive histogram equalization (clip=2.0, 8x8 tile)',
      src: views.clahe,
    },
    {
      id: 'denoised' as ViewType,
      label: 'Noise Filtered',
      icon: Filter,
      desc: 'Median blur 3x3 filter for high-frequency artifacts',
      src: views.denoised,
    },
    {
      id: 'canny' as ViewType,
      label: 'Canny Edges',
      icon: Grid,
      desc: 'Structural cortical bone boundaries (50, 150)',
      src: views.canny,
    },
  ];

  return (
    <div className="space-y-3">
      {/* View Selector Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectView(tab.id)}
              className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-all ${
                isActive
                  ? 'bg-cyan-500/15 border-cyan-500/50 shadow-sm text-cyan-300'
                  : 'bg-[#0d1527] border-[#1f3056] text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
              }`}
            >
              <div className="flex items-center gap-1.5 w-full">
                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span className="text-xs font-semibold truncate">{tab.label}</span>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 line-clamp-1 leading-tight">
                {tab.desc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Methodology Clarification Notice */}
      <div className="text-[11px] text-slate-400 px-3 py-1.5 rounded-md bg-[#0a0f1d] border border-[#1f3056]/60 flex items-center justify-between">
        <span>
          <b className="text-slate-300">Modular CV Pipeline:</b> YOLOv8s runs strictly on the original radiograph. Image processing views are computed via OpenCV for visualization only.
        </span>
        <span className="text-cyan-400 font-mono text-[10px]">OpenCV 5.0</span>
      </div>
    </div>
  );
};
