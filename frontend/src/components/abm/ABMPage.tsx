import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Pause, Play, RotateCcw, StepForward, Workflow } from 'lucide-react';
import type { AnalyzeResponse, ABMRunResponse, ABMRegionResult } from '../../types';
import { runFractureABM } from '../../services/api';

interface ABMPageProps {
  cvResult: AnalyzeResponse | null;
}

const regionIds = ['TL', 'TR', 'BL', 'BR'] as const;
const regionNames: Record<string, string> = {
  TL: 'Top-Left',
  TR: 'Top-Right',
  BL: 'Bottom-Left',
  BR: 'Bottom-Right',
};

export const ABMPage: React.FC<ABMPageProps> = ({ cvResult }) => {
  const [simulation, setSimulation] = useState<ABMRunResponse | null>(null);
  const [visibleEvents, setVisibleEvents] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isPlaying || !simulation) return;
    if (visibleEvents >= simulation.event_timeline.length) return;
    const timer = window.setTimeout(() => {
      const nextCount = visibleEvents + 1;
      setVisibleEvents(nextCount);
      if (nextCount >= simulation.event_timeline.length) setIsPlaying(false);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [isPlaying, visibleEvents, simulation]);

  const runSimulation = async () => {
    if (!cvResult) return;
    setIsRunning(true);
    setError(null);
    setSimulation(null);
    setVisibleEvents(0);
    try {
      const result = await runFractureABM({
        image_id: cvResult.abm_payload.image_id,
        filename: cvResult.image_info.filename,
        anatomical_region: cvResult.region,
        image_width: cvResult.image_info.width,
        image_height: cvResult.image_info.height,
        detection_count: cvResult.detection_count,
        detections: cvResult.detections,
        highest_confidence: cvResult.highest_confidence,
        average_confidence: cvResult.average_confidence,
        inference_time: cvResult.inference_time,
        confidence_threshold: cvResult.confidence_threshold,
      });
      setSimulation(result);
      setIsPlaying(true);
    } catch (err: any) {
      setError(err.message || 'Agent simulation could not be completed.');
    } finally {
      setIsRunning(false);
    }
  };

  if (!cvResult) {
    return (
      <div className="mx-auto max-w-5xl rounded-2xl border border-[#E2E8E3] bg-white min-h-[420px] flex flex-col items-center justify-center p-8 text-center shadow-[0_8px_28px_rgba(32,41,35,0.05)]">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#E5F2EB] text-[#26735B]">
          <Workflow className="h-7 w-7" />
        </div>
        <h2 className="mt-5 text-xl font-bold text-[#202923]">No X-ray analysis selected</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-[#758078]">
          Run a radiograph analysis, then open Agent Simulation to inspect the actual YOLO detections.
        </p>
      </div>
    );
  }

  const activeRegionIndex = visibleEvents >= 4 && visibleEvents <= 7 ? visibleEvents - 4 : -1;
  const activeRegionId = activeRegionIndex >= 0 ? regionIds[activeRegionIndex] : null;

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#26735B]">Four-quadrant region analysis</p>
          <h1 className="mt-1 text-2xl font-bold text-[#202923]">Multi-Agent Fracture Region Inspection</h1>
          <p className="mt-1 text-sm text-[#758078]">Regional organisation and verification of existing YOLO detection outputs.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={runSimulation} disabled={isRunning} className="flex h-10 items-center gap-2 rounded-lg bg-[#26735B] px-4 text-sm font-bold text-white disabled:opacity-60">
            {isRunning ? <Activity className="h-4 w-4 animate-pulse" /> : <Play className="h-4 w-4" />}
            Run Simulation
          </button>
          <button onClick={() => simulation && setIsPlaying((value) => !value)} disabled={!simulation} className="flex h-10 items-center gap-2 rounded-lg border border-[#E2E8E3] bg-white px-3 text-sm font-semibold text-[#477C70] disabled:opacity-40">
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button onClick={() => setVisibleEvents((count) => Math.min(count + 1, simulation?.event_timeline.length || 0))} disabled={!simulation || visibleEvents >= (simulation?.event_timeline.length || 0)} className="flex h-10 items-center gap-2 rounded-lg border border-[#E2E8E3] bg-white px-3 text-sm font-semibold text-[#477C70] disabled:opacity-40">
            <StepForward className="h-4 w-4" /> Step
          </button>
          <button onClick={() => { setVisibleEvents(0); setIsPlaying(false); }} disabled={!simulation} className="flex h-10 items-center gap-2 rounded-lg border border-[#E2E8E3] bg-white px-3 text-sm font-semibold text-[#477C70] disabled:opacity-40">
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-[#E7C3B5] bg-[#FFF4EF] px-4 py-3 text-sm text-[#9A4F35]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(460px,1.25fr)_minmax(300px,.75fr)]">
        <section className="min-w-0 rounded-2xl border border-[#E2E8E3] bg-white p-4 shadow-[0_2px_10px_rgba(32,41,35,0.03)]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#202923]">X-ray region map</h2>
              <p className="mt-0.5 truncate text-xs text-[#758078]">{cvResult.image_info.filename} · {cvResult.region} · {cvResult.image_info.width} × {cvResult.image_info.height}</p>
            </div>
            <span className="shrink-0 rounded-md border border-[#CFE2D7] bg-[#E5F2EB] px-2 py-1 text-[10px] font-bold text-[#26735B]">Actual CV output</span>
          </div>
          <div className="relative mx-auto aspect-[4/3] max-h-[590px] overflow-hidden rounded-xl border border-[#DDE5DF] bg-[#1D251F]">
            <img src={cvResult.views.annotated} alt="Analyzed radiograph" className="h-full w-full object-contain" />
            <div className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-2">
              {regionIds.map((id) => (
                <div key={id} className={`relative border border-white/55 transition-all duration-300 ${activeRegionId === id ? 'bg-[#26735B]/18 ring-2 ring-inset ring-[#26735B]' : 'bg-white/[0.02]'}`}>
                  <span className={`absolute left-2 top-2 rounded-md px-2 py-1 text-[10px] font-bold ${activeRegionId === id ? 'bg-[#26735B] text-white' : 'bg-white/90 text-[#477C70]'}`}>
                    {regionNames[id]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              ['YOLO detections', cvResult.detection_count.toString()],
              ['Highest confidence', cvResult.highest_confidence !== undefined ? `${(cvResult.highest_confidence * 100).toFixed(1)}%` : 'N/A'],
              ['Inference time', `${cvResult.inference_time.toFixed(3)} ms`],
              ['Confidence threshold', cvResult.confidence_threshold.toFixed(2)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-[#E2E8E3] bg-white p-4">
                <p className="text-[11px] text-[#758078]">{label}</p>
                <p className="mt-2 text-xl font-bold text-[#202923]">{value}</p>
              </div>
            ))}
          </div>

          {simulation && (
            <div className="rounded-xl border border-[#CFE2D7] bg-[#F3F8F5] p-4">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#26735B]" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#26735B]">Final summary</p>
                  <p className="mt-1 text-sm font-semibold leading-5 text-[#202923]">{simulation.final_summary}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#758078]">
                    <span>Valid detections <b className="text-[#202923]">{simulation.consensus.valid_detections}</b></span>
                    <span>Regions <b className="text-[#202923]">{simulation.consensus.regions_with_candidates}</b></span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-[#E2E8E3] bg-white p-4">
            <h2 className="text-sm font-bold text-[#202923]">Live Region Activity</h2>
            {activeRegionId ? (
              <div className="mt-3">
                <p className="text-sm font-semibold text-[#26735B]">{regionNames[activeRegionId]} Agent</p>
                <p className="mt-1 text-xs text-[#758078]">Processing assigned quadrant</p>
                <p className="mt-2 text-lg font-bold text-[#202923]">
                  {simulation?.region_results.find((region) => region.region_id === activeRegionId)?.candidate_count || 0} detections
                </p>
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#758078]">{simulation ? 'Activity complete' : 'Waiting for simulation to start'}</p>
            )}
          </div>
        </aside>
      </div>

      <section className="rounded-2xl border border-[#E2E8E3] bg-white p-4">
        <h2 className="text-sm font-bold text-[#202923]">Region agents</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {regionIds.map((id, index) => {
            const result = simulation?.region_results.find((region) => region.region_id === id);
            const eventSequence = index + 4;
            const active = activeRegionId === id;
            const completed = visibleEvents > eventSequence;
            const status = active ? 'Processing' : completed ? 'Completed' : 'Waiting';
            return (
              <div key={id} className={`min-w-0 rounded-xl border p-4 transition-all ${active ? 'border-[#26735B] bg-[#F3F8F5]' : 'border-[#E2E8E3] bg-[#FAFBF9]'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-[#758078]">{id} · Region Agent</p>
                    <p className="mt-1 truncate text-sm font-bold text-[#202923]">{regionNames[id]}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${completed ? 'bg-[#E5F2EB] text-[#26735B]' : active ? 'bg-[#26735B] text-white' : 'bg-[#EEF1E9] text-[#758078]'}`}>{status}</span>
                </div>
                <p className="mt-3 text-xs text-[#758078]">{result ? `${result.candidate_count} YOLO candidate(s)` : 'Awaiting simulation'}</p>
                {result?.highest_confidence !== undefined && (
                  <p className="mt-1 text-xs text-[#758078]">Highest: <b className="text-[#202923]">{(result.highest_confidence * 100).toFixed(1)}%</b></p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {simulation && (
        <section className="rounded-2xl border border-[#E2E8E3] bg-white p-4">
          <h2 className="text-sm font-bold text-[#202923]">Regional findings</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {simulation.region_results.map((region: ABMRegionResult) => (
              <div key={region.region_id} className="rounded-xl border border-[#E2E8E3] bg-[#FAFBF9] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#202923]">{region.region_name}</p>
                  <span className="text-sm font-bold text-[#26735B]">{region.candidate_count}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-[#758078]">{region.message}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="rounded-lg border border-[#E2E8E3] bg-white px-4 py-3 text-xs text-[#758078]">
        FractureVision is an academic research prototype. It is not clinically validated and must not be used as a medical diagnosis.
      </p>
    </div>
  );
};
