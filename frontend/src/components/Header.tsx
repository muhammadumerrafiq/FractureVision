import React from 'react';
import { ScanLine, ShieldAlert, Cpu, Moon, Sun } from 'lucide-react';
import type { ActiveTab, HealthStatus, ModelInfo, ThemeMode } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onNavigateToAnalysis: () => void;
  health: HealthStatus | null;
  modelInfo: ModelInfo | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const TAB_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Research System Overview',
    subtitle: 'Region-aware bone fracture detection prototype using deep learning computer vision',
  },
  analysis: {
    title: 'X-ray Radiograph Analysis',
    subtitle: 'Upload and analyse radiographic images using the FractureVision YOLOv8 detection model.',
  },
  abm: {
    title: 'Agent Simulation',
    subtitle: 'Four-quadrant regional inspection using actual YOLO detection results',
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
  theme,
  onToggleTheme,
}) => {
  const current = TAB_TITLES[activeTab];

  return (
    <header className="min-w-0 border-b border-[#E2E8E3] bg-white px-4 py-3 sm:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      {/* Title & Subtitle */}
      <div className="min-w-0 flex-1">
        <h1 className="min-w-0 text-base sm:text-lg font-bold text-[#202923] flex items-center gap-2 break-words">
          {current.title}
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">{current.subtitle}</p>
      </div>

      {/* Right Controls & Status */}
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          aria-pressed={theme === 'dark'}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-[#E2E8E3] bg-[#F8FAF8] px-3 text-xs font-semibold text-[#64736A] transition-colors hover:bg-[#E5F2EB] hover:text-[#26735B]"
        >
          {theme === 'light'
            ? <Moon className="h-4 w-4 transition-transform duration-300" />
            : <Sun className="h-4 w-4 transition-transform duration-300" />}
          <span className="hidden sm:inline">{theme === 'light' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        {/* Operational Pill */}
        <div className="hidden shrink-0 items-center gap-2 rounded-full border border-[#E2E8E3] bg-[#F8FAF8] px-3 py-1.5 text-xs xl:flex">
          <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="whitespace-nowrap text-[#64736A]">
            {modelInfo ? `Conf: ${modelInfo.default_conf} | IoU: ${modelInfo.default_iou}` : 'Loading...'}
          </span>
          <span className="whitespace-nowrap text-[#2b4170]">|</span>
          <span className="flex items-center gap-1 whitespace-nowrap text-cyan-400">
            <Cpu className="h-3 w-3" />
            {health?.device?.toUpperCase() || 'CPU'}
          </span>
        </div>

        {/* Action Button if not on analysis page */}
        {activeTab !== 'analysis' && (
          <button
            onClick={onNavigateToAnalysis}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#26735B] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#477C70]"
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Analyze X-ray</span>
          </button>
        )}

        {/* Disclaimer Warning Badge */}
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
          <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
          <span>Research Prototype — Not Clinically Validated</span>
        </div>
      </div>
    </header>
  );
};
