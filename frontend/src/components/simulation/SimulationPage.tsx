import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  FastForward, 
  BarChart3, 
  SlidersHorizontal, 
  Loader2, 
  Clock, 
  Zap,
  AlertTriangle,
  Sparkles,
  Users,
  Stethoscope,
  Activity,
  FileText
} from 'lucide-react';
import type { 
  SimulationStatusResponse, 
  SimulationConfig, 
  ScenarioType, 
  PatientModel 
} from '../../types';
import { 
  getSimulationStatus, 
  getSimulationPatients, 
  startSimulation, 
  pauseSimulation, 
  resumeSimulation, 
  resetSimulation, 
  stepSimulation, 
  runSimulation 
} from '../../services/api';

import { ClinicCanvas } from './ClinicCanvas';
import { AgentMonitor } from './AgentMonitor';
import { PatientQueueTable } from './PatientQueueTable';
import { DoctorWorkloadPanel } from './DoctorWorkloadPanel';
import { RecommendationsPanel } from './RecommendationsPanel';
import { SimulationCharts } from './SimulationCharts';
import { ScenarioComparisonModal } from './ScenarioComparisonModal';
import { SimulationConfigDrawer } from './SimulationConfigDrawer';
import { PresentationModeOverlay } from './PresentationModeOverlay';

export const SimulationPage: React.FC = () => {
  // Primary State
  const [status, setStatus] = useState<SimulationStatusResponse | null>(null);
  const [patients, setPatients] = useState<PatientModel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Active View Tab on Simulation Page (Default to Virtual Clinic Floorplan)
  const [activeViewMode, setActiveViewMode] = useState<'canvas' | 'doctors' | 'patients' | 'agents' | 'analytics' | 'recommendations'>('canvas');

  // Presentation Mode Toggle
  const [isPresentationOpen, setIsPresentationOpen] = useState<boolean>(false);

  // Config State
  const [config, setConfig] = useState<SimulationConfig>({
    scenario: 'AI-Assisted',
    num_patients: 30,
    num_doctors: 3,
    arrival_rate: 6.0,
    simulation_duration: 480.0,
    ai_confidence_threshold: 0.23,
    ai_assisted_review_duration: 8.0,
    manual_review_duration: 16.0,
    doctor_consultation_duration: 10.0,
    followup_duration: 3.0,
    queue_priority_policy: 'Priority-First',
    random_seed: 42,
    step_size: 1.0,
  });

  // Modal / Drawer controls
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);

  // Auto-play interval & Speed control
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [playSpeed, setPlaySpeed] = useState<number>(1); // 1x = 1000ms, 2x = 500ms, 5x = 200ms
  const timerRef = useRef<any>(null);

  // Fetch initial status and patients
  const fetchState = async () => {
    try {
      const [st, pt] = await Promise.all([getSimulationStatus(), getSimulationPatients()]);
      setStatus(st);
      setPatients(pt);
      setConfig((prev) => ({ ...prev, scenario: st.scenario }));
    } catch (err: any) {
      console.error('Failed to load simulation status:', err);
      setError(err.message || 'Could not connect to simulation server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  // Auto-stepping loop when playing
  useEffect(() => {
    if (autoPlay && status?.is_running && !status?.is_paused && !status?.is_completed) {
      const intervalMs = Math.max(100, Math.round(1000 / playSpeed));
      timerRef.current = setInterval(async () => {
        try {
          const updated = await stepSimulation(1);
          setStatus(updated);
          const pts = await getSimulationPatients();
          setPatients(pts);
          if (updated.is_completed) {
            setAutoPlay(false);
          }
        } catch (err) {
          console.error('Error during auto-stepping:', err);
          setAutoPlay(false);
        }
      }, intervalMs);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [autoPlay, status?.is_running, status?.is_paused, status?.is_completed, playSpeed]);

  // Controls Handlers
  const handleStart = async () => {
    setActionLoading(true);
    try {
      const updated = await startSimulation();
      setStatus(updated);
      setAutoPlay(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePause = async () => {
    setAutoPlay(false);
    setActionLoading(true);
    try {
      const updated = await pauseSimulation();
      setStatus(updated);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleResume = async () => {
    setActionLoading(true);
    try {
      const updated = await resumeSimulation();
      setStatus(updated);
      setAutoPlay(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStep = async (steps: number) => {
    setActionLoading(true);
    try {
      const updated = await stepSimulation(steps);
      setStatus(updated);
      const pts = await getSimulationPatients();
      setPatients(pts);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRunToCompletion = async () => {
    setAutoPlay(false);
    setActionLoading(true);
    try {
      const updated = await runSimulation();
      setStatus(updated);
      const pts = await getSimulationPatients();
      setPatients(pts);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReset = async (newConfig?: SimulationConfig) => {
    setAutoPlay(false);
    setActionLoading(true);
    const targetConfig = newConfig || config;
    try {
      const updated = await resetSimulation(targetConfig);
      setStatus(updated);
      const pts = await getSimulationPatients();
      setPatients(pts);
      if (newConfig) setConfig(newConfig);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSelectScenario = async (sc: ScenarioType) => {
    if (sc === config.scenario) return;
    const newConfig = { ...config, scenario: sc };
    await handleReset(newConfig);
  };

  // Reset Demo to Standard Presentation Cohort
  const handleResetDemo = async () => {
    const demoConfig: SimulationConfig = {
      scenario: 'AI-Assisted',
      num_patients: 25,
      num_doctors: 3,
      arrival_rate: 6.0,
      simulation_duration: 360.0,
      ai_confidence_threshold: 0.23,
      ai_assisted_review_duration: 8.0,
      manual_review_duration: 16.0,
      doctor_consultation_duration: 10.0,
      followup_duration: 3.0,
      queue_priority_policy: 'Priority-First',
      random_seed: 42,
      step_size: 1.0,
    };
    await handleReset(demoConfig);
  };

  if (loading && !status) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-8 w-8 text-[#167D83] animate-spin" />
        <p className="text-sm text-slate-300 font-medium">
          Loading Virtual Orthopedic Clinic Simulation...
        </p>
      </div>
    );
  }

  const isRunning = status?.is_running && !status?.is_paused && !status?.is_completed;
  const isPaused = status?.is_paused;
  const isCompleted = status?.is_completed;
  const latestEvent = status?.recent_events && status.recent_events.length > 0 ? status.recent_events[0] : undefined;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* Top Academic & Presentation Banner */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0c1322] p-5 text-xs text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-[#167D83]/20 border border-[#167D83]/40 text-[#167D83] shrink-0 mt-0.5">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span>FractureVision Orthopedic Workflow Simulation (ABM)</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#18324B] text-cyan-200 border border-cyan-500/30">
                Discrete-Event Multi-Agent
              </span>
            </h2>
            <p className="text-slate-400 text-xs mt-1 leading-relaxed">
              Virtual orthopedic hospital environment simulating patient movement, YOLOv8s radiological screening triage, doctor consultations, and queue dynamics.
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsPresentationOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#167D83] hover:bg-[#12686e] text-white font-bold text-xs transition-all shadow-md hover:scale-105"
          >
            <Sparkles className="h-4 w-4" />
            <span>Class Presentation Mode</span>
          </button>

          <button
            onClick={() => setIsCompareOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#16223d] hover:bg-[#1e293b] border border-[#1e293b] text-slate-200 font-semibold text-xs transition-all"
          >
            <BarChart3 className="h-4 w-4 text-cyan-400" />
            <span>Compare 3 Scenarios</span>
          </button>
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-3 text-xs text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="underline text-[11px]">Dismiss</button>
        </div>
      )}

      {/* SCENARIO SELECTOR BAR */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0c1322] p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
            Clinic Operational Scenario:
          </span>
          <span className="text-xs font-bold text-slate-200">
            {config.scenario === 'Traditional Manual' && 'All radiographs manually evaluated by orthopedic doctors without AI screening.'}
            {config.scenario === 'AI-Assisted' && 'YOLOv8s confidence screening separates high-confidence candidates into expedited review.'}
            {config.scenario === 'AI-Assisted + Dynamic Management' && 'AI-assisted routing with dynamic doctor workload rebalancing & wait escalation.'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => handleSelectScenario('Traditional Manual')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              config.scenario === 'Traditional Manual'
                ? 'bg-slate-700 text-white border border-slate-500 shadow-sm ring-1 ring-slate-400'
                : 'bg-[#16223d]/70 text-slate-400 hover:text-slate-200 border border-[#1e293b]'
            }`}
          >
            Scenario 1: Traditional Manual
          </button>
          <button
            onClick={() => handleSelectScenario('AI-Assisted')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              config.scenario === 'AI-Assisted'
                ? 'bg-[#167D83] text-white border border-[#167D83] shadow-md ring-1 ring-[#167D83]/60'
                : 'bg-[#16223d]/70 text-slate-400 hover:text-slate-200 border border-[#1e293b]'
            }`}
          >
            Scenario 2: AI-Assisted Clinic
          </button>
          <button
            onClick={() => handleSelectScenario('AI-Assisted + Dynamic Management')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              config.scenario === 'AI-Assisted + Dynamic Management'
                ? 'bg-[#18324B] text-cyan-200 border border-cyan-500 shadow-sm ring-1 ring-cyan-500/40'
                : 'bg-[#16223d]/70 text-slate-400 hover:text-slate-200 border border-[#1e293b]'
            }`}
          >
            Scenario 3: Dynamic Management
          </button>
        </div>
      </div>

      {/* SIMULATION TIMELINE & PLAYBACK CONTROLS */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0c1322] p-5 shadow-lg space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Clock & State Badges */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#16223d] border border-[#1e293b]">
              <Clock className="h-4 w-4 text-[#167D83]" />
              <div className="flex items-baseline gap-1.5 font-mono">
                <span className="text-base font-bold text-slate-100">
                  {status?.current_time.toFixed(1)}m
                </span>
                <span className="text-[11px] text-slate-400">
                  / {status?.max_duration.toFixed(0)}m ({(status?.max_duration ? (status.current_time / status.max_duration * 100).toFixed(0) : 0)}%)
                </span>
              </div>
            </div>

            {/* Run state pill */}
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-mono font-semibold border flex items-center gap-1.5 ${
                isCompleted
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : isPaused
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : isRunning
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-700/30 text-slate-400 border-slate-600'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isRunning ? 'bg-emerald-400 animate-ping' : isPaused ? 'bg-amber-400' : 'bg-slate-400'
                }`}
              />
              <span>
                {isCompleted ? 'Simulation Completed' : isPaused ? 'Paused' : isRunning ? 'Simulating' : 'Ready'}
              </span>
            </span>

            {/* Speed Selector */}
            <div className="flex items-center gap-1 bg-[#16223d] border border-[#1e293b] rounded-xl p-1 text-[11px] font-mono">
              <span className="text-slate-400 px-1 text-[10px]">Speed:</span>
              {[1, 2, 5, 10].map((s) => (
                <button
                  key={s}
                  onClick={() => setPlaySpeed(s)}
                  className={`px-2 py-0.5 rounded-lg ${
                    playSpeed === s
                      ? 'bg-[#167D83] text-white font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {!isRunning ? (
              <button
                disabled={actionLoading || isCompleted}
                onClick={isPaused ? handleResume : handleStart}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors shadow-sm disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isPaused ? 'Resume Simulation' : 'Start Simulation'}</span>
              </button>
            ) : (
              <button
                disabled={actionLoading}
                onClick={handlePause}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
              >
                <Pause className="h-3.5 w-3.5 fill-current" />
                <span>Pause</span>
              </button>
            )}

            {/* Discrete Step Buttons */}
            <button
              disabled={actionLoading || isCompleted}
              onClick={() => handleStep(1)}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#16223d] hover:bg-[#1e293b] border border-[#1e293b] text-xs font-medium text-slate-200 transition-colors disabled:opacity-50"
              title="Advance discrete clock by 1 simulated minute"
            >
              <span>+1m</span>
            </button>
            <button
              disabled={actionLoading || isCompleted}
              onClick={() => handleStep(5)}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#16223d] hover:bg-[#1e293b] border border-[#1e293b] text-xs font-medium text-slate-200 transition-colors disabled:opacity-50"
              title="Advance discrete clock by 5 simulated minutes"
            >
              <span>+5m</span>
            </button>

            {/* Run to End */}
            <button
              disabled={actionLoading || isCompleted}
              onClick={handleRunToCompletion}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16223d] hover:bg-[#1e293b] border border-[#1e293b] text-xs font-medium text-cyan-300 transition-colors disabled:opacity-50"
              title="Simulate all steps to completion immediately"
            >
              <FastForward className="h-3.5 w-3.5 text-[#167D83]" />
              <span>Run to End</span>
            </button>

            {/* Reset Demo / Reset */}
            <button
              disabled={actionLoading}
              onClick={handleResetDemo}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#1e293b] bg-[#16223d] text-xs font-medium text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
              title="Reset to default presentation cohort"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
              <span>Reset Demo</span>
            </button>

            {/* Configuration Drawer Button */}
            <button
              onClick={() => setIsConfigOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#1e293b] bg-[#16223d] text-xs font-medium text-slate-300 hover:text-white hover:border-[#167D83]/50 transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#167D83]" />
              <span>Parameters</span>
            </button>
          </div>
        </div>

        {/* Real-time Progress Bar */}
        <div className="space-y-1">
          <div className="w-full bg-[#16223d] h-2 rounded-full overflow-hidden border border-[#1e293b]">
            <div
              className="bg-gradient-to-r from-[#18324B] to-[#167D83] h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, status?.max_duration ? (status.current_time / status.max_duration) * 100 : 0)}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* COMPACT REAL-TIME OVERVIEW KPIS (8 METRICS) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="rounded-xl border border-[#1e293b] bg-[#0c1322] p-3 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Arrivals</span>
          <div className="text-base font-bold text-slate-100 font-mono">{status?.total_arrivals ?? 0}</div>
          <span className="text-[10px] text-cyan-300">{status?.real_cv_cases_count ?? 0} CV / {status?.synthetic_cases_count ?? 0} Synth</span>
        </div>

        <div className="rounded-xl border border-[#1e293b] bg-[#0c1322] p-3 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Waiting</span>
          <div className="text-base font-bold text-amber-300 font-mono">{status?.waiting_in_queue ?? 0}</div>
          <span className="text-[10px] text-slate-400">{status?.ai_assisted_queue ?? 0} AI / {status?.manual_review_queue ?? 0} Man</span>
        </div>

        <div className="rounded-xl border border-[#1e293b] bg-[#0c1322] p-3 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Consulting</span>
          <div className="text-base font-bold text-cyan-300 font-mono">{status?.under_consultation ?? 0}</div>
          <span className="text-[10px] text-slate-400">{status?.busy_doctors ?? 0} Busy Docs</span>
        </div>

        <div className="rounded-xl border border-[#1e293b] bg-[#0c1322] p-3 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Completed</span>
          <div className="text-base font-bold text-emerald-300 font-mono">{status?.completed_patients ?? 0}</div>
          <span className="text-[10px] text-slate-400">{status?.analytics.completion_rate_pct ?? 0}% Rate</span>
        </div>

        <div className="rounded-xl border border-[#1e293b] bg-[#0c1322] p-3 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Avg Wait</span>
          <div className="text-base font-bold text-slate-100 font-mono">{status?.analytics.average_waiting_time?.toFixed(1) ?? '0.0'}m</div>
          <span className="text-[10px] text-slate-400">Max: {status?.analytics.max_waiting_time?.toFixed(1) ?? '0.0'}m</span>
        </div>

        <div className="rounded-xl border border-[#1e293b] bg-[#0c1322] p-3 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Clinic Stay</span>
          <div className="text-base font-bold text-slate-100 font-mono">{status?.analytics.average_time_in_clinic?.toFixed(1) ?? '0.0'}m</div>
          <span className="text-[10px] text-slate-400">Throughput Time</span>
        </div>

        <div className="rounded-xl border border-[#1e293b] bg-[#0c1322] p-3 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Utilization</span>
          <div className="text-base font-bold text-slate-100 font-mono">{status?.analytics.doctor_utilization_pct?.toFixed(1) ?? '0.0'}%</div>
          <span className="text-[10px] text-slate-400">{status?.active_doctors_count ?? 0} Doctors</span>
        </div>

        <div className="rounded-xl border border-[#1e293b] bg-[#0c1322] p-3 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Follow-up</span>
          <div className="text-base font-bold text-slate-100 font-mono">{status?.pending_followup ?? 0}</div>
          <span className="text-[10px] text-slate-400">{status?.analytics.completed_followups ?? 0} Scheduled</span>
        </div>
      </div>

      {/* VIEW MODE TABS: Clinic Floorplan is Centerpiece */}
      <div className="border-b border-[#1e293b] flex items-center justify-between gap-4 overflow-x-auto pb-1">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveViewMode('canvas')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeViewMode === 'canvas'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
            }`}
          >
            <Activity className="h-4 w-4" />
            <span>Virtual Clinic Floorplan</span>
          </button>

          <button
            onClick={() => setActiveViewMode('doctors')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeViewMode === 'doctors'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
            }`}
          >
            <Stethoscope className="h-4 w-4" />
            <span>Doctor Suites & Workload</span>
          </button>

          <button
            onClick={() => setActiveViewMode('patients')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeViewMode === 'patients'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Patient Roster & Case Files</span>
          </button>

          <button
            onClick={() => setActiveViewMode('agents')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeViewMode === 'agents'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Six Agents Monitor</span>
          </button>

          <button
            onClick={() => setActiveViewMode('analytics')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeViewMode === 'analytics'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Operational Analytics</span>
          </button>

          <button
            onClick={() => setActiveViewMode('recommendations')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeViewMode === 'recommendations'
                ? 'bg-[#167D83] text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#16223d]'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Recommendations</span>
          </button>
        </div>
      </div>

      {/* ACTIVE VIEW CONTENT AREA */}
      <div>
        {activeViewMode === 'canvas' && (
          <ClinicCanvas 
            status={status} 
            patients={patients} 
            activePresentationDept={isPresentationOpen ? latestEvent?.target_agent?.toString() : undefined}
          />
        )}

        {activeViewMode === 'doctors' && (
          <DoctorWorkloadPanel doctors={status?.doctors || []} currentTime={status?.current_time ?? 0} />
        )}

        {activeViewMode === 'patients' && (
          <PatientQueueTable patients={patients} />
        )}

        {activeViewMode === 'agents' && (
          <AgentMonitor 
            agents={status?.agents || []} 
            doctors={status?.doctors || []}
            events={status?.recent_events || []} 
            scenario={status?.scenario || config.scenario}
          />
        )}

        {activeViewMode === 'analytics' && status && (
          <SimulationCharts timeSeries={status.analytics.time_series} />
        )}

        {activeViewMode === 'recommendations' && (
          <RecommendationsPanel suggestions={status?.active_suggestions || []} />
        )}
      </div>

      {/* Class Presentation Mode Overlay */}
      <PresentationModeOverlay
        isOpen={isPresentationOpen}
        onClose={() => setIsPresentationOpen(false)}
        isRunning={isRunning || false}
        isPaused={isPaused || false}
        onPlay={isPaused ? handleResume : handleStart}
        onPause={handlePause}
        onNextEvent={() => handleStep(1)}
        onResetDemo={handleResetDemo}
        scenario={config.scenario}
        currentTime={status?.current_time ?? 0}
        latestEvent={latestEvent}
        totalPatients={patients.length}
        completedPatients={status?.completed_patients ?? 0}
      />

      {/* 3-Scenario Comparison Modal */}
      <ScenarioComparisonModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        config={config}
      />

      {/* Configuration Drawer */}
      <SimulationConfigDrawer
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        config={config}
        onApplyConfig={(newCfg) => {
          setConfig(newCfg);
          handleReset(newCfg);
        }}
      />
    </div>
  );
};
