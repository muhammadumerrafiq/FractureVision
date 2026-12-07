import React from 'react';
import { 
  Activity, 
  ScanLine, 
  History, 
  Cpu, 
  Info, 
  ChevronLeft, 
  ChevronRight, 
  ShieldAlert,
  Server,
  Workflow
} from 'lucide-react';
import type { ActiveTab, HealthStatus } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  health: HealthStatus | null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  collapsed,
  onToggleCollapse,
  health,
}) => {
  const navItems = [
    { id: 'overview' as ActiveTab, label: 'Overview', icon: Activity },
    { id: 'analysis' as ActiveTab, label: 'X-ray Analysis', icon: ScanLine },
    { id: 'simulation' as ActiveTab, label: 'Orthopedic Simulation', icon: Workflow },
    { id: 'history' as ActiveTab, label: 'Analysis History', icon: History },
    { id: 'model-info' as ActiveTab, label: 'Model Information', icon: Cpu },
    { id: 'about' as ActiveTab, label: 'About Project', icon: Info },
  ];

  return (
    <aside
      className={`relative flex flex-col justify-between border-r border-[#1f3056] bg-[#0d1527] transition-all duration-300 ease-in-out select-none ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div>
        <div className="flex h-16 items-center justify-between px-4 border-b border-[#1f3056]">
          {!collapsed ? (
            <div className="flex items-center space-x-3 overflow-hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <ScanLine className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-sm text-slate-100 tracking-tight whitespace-nowrap">
                  FractureVision
                </span>
                <span className="text-[10px] text-[#167D83] font-mono tracking-wider uppercase font-bold">
                  Orthopedic AI & ABM
                </span>
              </div>
            </div>
          ) : (
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <ScanLine className="h-5 w-5" />
            </div>
          )}

          <button
            onClick={onToggleCollapse}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1f3056] text-slate-400 hover:text-slate-200 hover:bg-[#16223d]"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="mt-4 px-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`group flex w-full items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:bg-[#16223d] hover:text-slate-200 border border-transparent'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 transition-colors ${
                    isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                {!collapsed && (
                  <span className="ml-3 truncate">{item.label}</span>
                )}
                {!collapsed && item.id === 'analysis' && (
                  <span className="ml-auto rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-mono text-cyan-300 border border-cyan-500/30">
                    Core
                  </span>
                )}
                {!collapsed && item.id === 'simulation' && (
                  <span className="ml-auto rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-mono text-purple-300 border border-purple-500/30">
                    ABM
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Model Status & Disclaimer Footnote */}
      <div className="p-3 border-t border-[#1f3056] bg-[#0a0f1d]/50 space-y-3">
        {/* Backend & Model Status Indicator */}
        <div className="flex items-center space-x-2 px-2 py-1.5 rounded-md bg-[#16223d]/60 border border-[#1f3056]">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              health?.model_loaded
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]'
                : 'bg-rose-400 animate-pulse'
            }`}
          />
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-medium text-slate-200 truncate">
                {health?.model_loaded ? 'YOLOv8s Loaded' : 'Model Offline'}
              </span>
              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                <Server className="h-2.5 w-2.5" />
                {health?.device ? health.device.toUpperCase() : 'Detecting...'}
              </span>
            </div>
          )}
        </div>

        {/* Prototype Warning */}
        {!collapsed && (
          <div className="rounded-md bg-amber-500/10 border border-amber-500/20 p-2 text-[10px] text-amber-300/90 leading-tight flex items-start space-x-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
            <span>Research Prototype only. Not for clinical diagnosis.</span>
          </div>
        )}
      </div>
    </aside>
  );
};
