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
    { id: 'abm' as ActiveTab, label: 'Agent Simulation', icon: Workflow },
    { id: 'simulation' as ActiveTab, label: 'Clinic Simulation', icon: Workflow },
    { id: 'history' as ActiveTab, label: 'Analysis History', icon: History },
    { id: 'model-info' as ActiveTab, label: 'Model Information', icon: Cpu },
    { id: 'about' as ActiveTab, label: 'About Project', icon: Info },
  ];

  return (
    <aside
      className={`relative flex shrink-0 flex-col justify-between border-r border-[#E2E8E3] bg-white transition-all duration-300 ease-in-out select-none ${
        collapsed ? 'w-[68px]' : 'w-[230px] max-sm:absolute max-sm:z-30 max-sm:h-full'
      }`}
    >
      {/* Brand Header */}
      <div>
        <div className="flex h-16 items-center justify-between px-3 border-b border-[#E2E8E3]">
          {!collapsed ? (
            <div className="flex items-center space-x-3 overflow-hidden">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E5F2EB] text-[#26735B]">
                <ScanLine className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-sm text-[#202923] tracking-tight whitespace-nowrap">
                  FractureVision
                </span>
                <span className="text-[10px] text-[#758078] uppercase font-bold">
                  Orthopedic AI & ABM
                </span>
              </div>
            </div>
          ) : (
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#E5F2EB] text-[#26735B]">
              <ScanLine className="h-5 w-5" />
            </div>
          )}

          <button
            onClick={onToggleCollapse}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E2E8E3] text-[#758078] hover:bg-[#F5F7F4]"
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
                  ? 'bg-[#E5F2EB] text-[#26735B] border border-[#CFE2D7]'
                  : 'text-[#758078] hover:bg-[#F5F7F4] hover:text-[#202923] border border-transparent'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 transition-colors ${
                    isActive ? 'text-[#26735B]' : 'text-[#758078] group-hover:text-[#202923]'
                  }`}
                />
                {!collapsed && (
                  <span className="ml-3 truncate">{item.label}</span>
                )}
                {!collapsed && item.id === 'analysis' && (
                  <span className="ml-auto rounded bg-[#E5F2EB] px-1.5 py-0.5 text-[10px] text-[#26735B]">
                    Core
                  </span>
                )}
                {!collapsed && item.id === 'abm' && (
                  <span className="ml-auto rounded bg-[#EEF1E9] px-1.5 py-0.5 text-[10px] text-[#477C70]">
                    ABM
                  </span>
                )}
                {!collapsed && item.id === 'simulation' && (
                  <span className="ml-auto rounded bg-[#EEF1E9] px-1.5 py-0.5 text-[10px] text-[#477C70]">
                    Clinic
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Model Status & Disclaimer Footnote */}
      <div className="p-3 border-t border-[#E2E8E3] bg-[#FAFBF9] space-y-3">
        {/* Backend & Model Status Indicator */}
        <div className="flex items-center space-x-2 px-2 py-1.5 rounded-md bg-white border border-[#E2E8E3]">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              health?.model_loaded
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]'
                : 'bg-rose-400 animate-pulse'
            }`}
          />
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-medium text-[#202923] truncate">
                {health?.model_loaded ? 'YOLOv8s Loaded' : 'Model Offline'}
              </span>
              <span className="text-[10px] text-[#64736A] flex items-center gap-1">
                <Server className="h-2.5 w-2.5" />
                {health?.device ? health.device.toUpperCase() : 'Detecting...'}
              </span>
            </div>
          )}
        </div>

        {/* Prototype Warning */}
        {!collapsed && (
          <div className="rounded-md bg-[#FFF4E9] border border-[#E9D2BA] p-2 text-[10px] text-[#9A542D] leading-tight flex items-start space-x-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
            <span>Research Prototype only. Not for clinical diagnosis.</span>
          </div>
        )}
      </div>
    </aside>
  );
};
