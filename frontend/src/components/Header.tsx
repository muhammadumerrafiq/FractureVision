import React from 'react';
import { ScanLine, ShieldAlert, Cpu } from 'lucide-react';
import type { ActiveTab, HealthStatus, ModelInfo } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onNavigateToAnalysis: () => void;
  health: HealthStatus | null;
  modelInfo: ModelInfo | null;
}

const TAB_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Research System Overview',
    subtitle: 'Region-aware bone fracture detection prototype using deep learning computer vision',
  },
  analysis: {
    title: 'X-ray Radiograph Analysis',
    subtitle: 'Upload and inspect Hand and Leg radiographs with real YOLOv8s inference & CV visualizations',
  },
  simulation: {
    title: 'Orthopedic Workflow Simulation (ABM)',
    subtitle: 'Multi-agent simulation of AI-assisted orthopedic clinic screening, queue triage, and doctor allocation',
  },
  history: {
    title: 'Session Analysis History',
    subtitle: 'Inspection log of radiographs analyzed during current browser session',
  },
  'model-info': {
    title: 'Model Architecture & Benchmark Metrics',
    subtitle: 'Verified YOLOv8s configuration and empirical evaluation metrics on held-out test data',
  },
  about: {
    title: 'About FractureVision Prototype',
    subtitle: 'Methodology, FracAtlas dataset characteristics, and scientific scope boundaries',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onNavigateToAnalysis,
  health,
  modelInfo,
}) => {
  const current = TAB_TITLES[activeTab];

  return (
    <header className="border-b border-[#1f3056] bg-[#0d1527]/90 backdrop-blur px-6 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-lg font-bold text-slate-100 flex items-center gap-2">
          {current.title}
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">{current.subtitle}</p>
      </div>

      {/* Right Controls & Status */}
      <div className="flex items-center gap-3">
        {/* Operational Pill */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#16223d] border border-[#1f3056] text-xs font-mono">
          <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-slate-300">
            {modelInfo ? `Conf: ${modelInfo.default_conf} | IoU: ${modelInfo.default_iou}` : 'Loading...'}
          </span>
          <span className="text-[#2b4170]">|</span>
          <span className="text-cyan-400 flex items-center gap-1">
            <Cpu className="h-3 w-3" />
            {health?.device?.toUpperCase() || 'CPU'}
          </span>
        </div>

        {/* Action Button if not on analysis page */}
        {activeTab !== 'analysis' && (
          <button
            onClick={onNavigateToAnalysis}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold text-xs transition-colors shadow-sm"
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span>Analyze X-ray</span>
          </button>
        )}

        {/* Disclaimer Warning Badge */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
          <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
          <span>Research Prototype — Not Clinically Validated</span>
        </div>
      </div>
    </header>
  );
};
