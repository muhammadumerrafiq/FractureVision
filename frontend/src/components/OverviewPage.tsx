import React from 'react';
import { ArrowRight, Activity, Cpu, Database, ScanLine, ShieldCheck } from 'lucide-react';
import type { ModelInfo } from '../types';

interface OverviewPageProps {
  modelInfo: ModelInfo | null;
  onStartAnalysis: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({ modelInfo, onStartAnalysis }) => {
  const evaluation = modelInfo?.evaluation;
  const modelCards = [
    ['Model', modelInfo?.model_name || 'YOLOv8s'],
    ['Dataset', 'FracAtlas'],
    ['Detection class', 'Fracture'],
    ['Regions', 'Hand & Leg'],
    ['Image size', `${modelInfo?.imgsz || 640} × ${modelInfo?.imgsz || 640}`],
    ['Training', '83 / 100 epochs'],
    ['Confidence', modelInfo?.default_conf?.toFixed(2) || '0.23'],
    ['Batch size', '16'],
  ];

  const overall = evaluation?.overall;
  const hand = evaluation?.hand;
  const leg = evaluation?.leg;
  const pct = (value?: number) => value === undefined ? '—' : `${(value * 100).toFixed(1)}%`;

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <section className="overflow-hidden rounded-2xl border border-[#E2E8E3] bg-white shadow-[0_8px_28px_rgba(32,41,35,0.06)]">
        <div className="grid min-h-[280px] grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(340px,.9fr)]">
          <div className="flex min-w-0 flex-col justify-center p-6 sm:p-8 lg:p-10">
            <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-[#CFE2D7] bg-[#E5F2EB] px-3 py-1.5 text-xs font-semibold text-[#26735B]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Academic research prototype
            </div>
            <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight text-[#202923] sm:text-4xl">
              FractureVision
            </h1>
            <h2 className="mt-2 max-w-3xl text-lg font-semibold text-[#477C70]">
              Region-Aware Bone Fracture Detection Using Computer Vision
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#758078]">
              Detect candidate fracture regions in Hand and Leg X-rays using a trained YOLOv8s model, with transparent image inspection and agent-assisted regional review.
            </p>
            <button
              onClick={onStartAnalysis}
              className="mt-6 flex h-11 w-fit items-center gap-2 rounded-lg bg-[#26735B] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#477C70]"
            >
              <ScanLine className="h-4 w-4" />
              Start X-ray Analysis
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="flex min-w-0 flex-col gap-3 border-t border-[#E2E8E3] bg-[#F8FAF8] p-4 sm:p-5 md:border-l md:border-t-0">
            <div className="relative flex min-h-[220px] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8E3] bg-[#EEF4F0]">
              <div aria-hidden="true" className="absolute inset-0 opacity-60">
                <span className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#CFE2D7]" />
                <span className="absolute left-1/2 top-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#B8D3C5]" />
                <span className="absolute left-1/2 top-0 h-full border-l border-dashed border-[#D5E4DB]" />
                <span className="absolute left-0 top-1/2 w-full border-t border-dashed border-[#D5E4DB]" />
              </div>
              <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-[#CFE2D7] bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#26735B]">
                <Cpu className="h-3 w-3" />
                Model intelligence
              </div>
              <div className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-[#CFE2D7] bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#26735B]">
                <Activity className="h-3 w-3" />
                Ready for analysis
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 240 190"
                className="relative z-10 h-48 w-60 max-w-[75%] drop-shadow-[0_8px_14px_rgba(38,115,91,0.12)]"
                fill="none"
              >
                <path
                  d="M97 22c-12 2-20 11-19 22 1 8 7 14 15 18 5 3 6 8 4 15l-18 68c-3 12 3 24 14 27 11 3 21-4 24-16l16-68c2-7 5-11 11-13 9-3 15-9 16-18 2-12-7-23-20-25-10-2-19 3-24 11-4 6-10 7-15 2-6-6-14-10-24-8Z"
                  fill="var(--fv-illustration-bone)"
                  stroke="var(--fv-illustration-edge)"
                  strokeWidth="3"
                />
                <path d="m108 60 17 7m-27 31 18 5m-26 20 18 5" stroke="var(--fv-illustration-line)" strokeWidth="3" strokeLinecap="round" />
                <rect x="76" y="52" width="89" height="88" rx="8" stroke="var(--fv-primary)" strokeWidth="2" strokeDasharray="6 5" />
                <path d="M76 66V52h14m75 14V52h-14M76 126v14h14m75-14v14h-14" stroke="var(--fv-primary)" strokeWidth="3" strokeLinecap="round" />
                <circle cx="158" cy="58" r="4" fill="var(--fv-primary)" />
              </svg>
              <span className="absolute bottom-3 left-3 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-[#64736A]">
                Fracture candidate localization
              </span>
              <span className="absolute bottom-3 right-3 rounded-md bg-[#E5F2EB] px-2 py-1 text-[10px] font-bold text-[#26735B]">
                {modelInfo?.model_name || 'YOLOv8s'}
              </span>
            </div>
            <div className="rounded-xl border border-[#E2E8E3] bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#202923]">Model at a glance</h3>
                <span className="text-[10px] text-[#64736A]">FracAtlas · Hand &amp; Leg</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Detection class', 'Fracture'],
                  ['Input size', `${modelInfo?.imgsz || 640} × ${modelInfo?.imgsz || 640}`],
                  ['Confidence', modelInfo?.default_conf?.toFixed(2) || '0.23'],
                  ['Training', '83 / 100 epochs'],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <p className="text-[10px] text-[#64736A]">{label}</p>
                    <p className="mt-0.5 break-words font-semibold text-[#202923]">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#202923]">Key model information</h2>
            <p className="mt-0.5 text-xs text-[#758078]">Training and inference configuration</p>
          </div>
          <Cpu className="h-5 w-5 text-[#26735B]" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {modelCards.map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-xl border border-[#E2E8E3] bg-white p-4 shadow-[0_2px_10px_rgba(32,41,35,0.03)]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#758078]">{label}</p>
              <p className="mt-2 break-words text-base font-bold text-[#202923]">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
        <div className="min-w-0 rounded-2xl border border-[#E2E8E3] bg-white p-5 shadow-[0_2px_10px_rgba(32,41,35,0.03)]">
          <div className="mb-4 flex items-center justify-between border-b border-[#E2E8E3] pb-3">
            <div>
              <h2 className="text-base font-bold text-[#202923]">Held-out test performance</h2>
              <p className="mt-1 text-xs text-[#758078]">Object detection metrics · 522 test images</p>
            </div>
            <Database className="h-5 w-5 text-[#477C70]" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Precision', pct(overall?.precision), 'Positive prediction correctness'],
              ['Recall', pct(overall?.recall), 'Ground-truth fractures detected'],
              ['mAP@50', pct(overall?.mAP50), 'Detection performance at IoU 50'],
              ['mAP@50-95', pct(overall?.mAP50_95), 'Detection across IoU thresholds'],
            ].map(([label, value, description]) => (
              <div key={label} className="min-w-0 rounded-xl border border-[#E2E8E3] bg-[#FAFBF9] p-4">
                <p className="text-xs text-[#758078]">{label}</p>
                <p className="mt-2 text-2xl font-bold text-[#26735B]">{value}</p>
                <p className="mt-2 text-[10px] leading-4 text-[#758078]">{description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-[#E2E8E3] bg-white p-5 shadow-[0_2px_10px_rgba(32,41,35,0.03)]">
          <h2 className="text-base font-bold text-[#202923]">Image-level review</h2>
          <p className="mt-1 text-xs text-[#758078]">Separate from object-detection metrics</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#E5F2EB] p-4">
              <p className="text-xs text-[#758078]">Sensitivity</p>
              <p className="mt-2 text-2xl font-bold text-[#26735B]">{pct(overall?.image_sensitivity)}</p>
            </div>
            <div className="rounded-xl bg-[#EEF1E9] p-4">
              <p className="text-xs text-[#758078]">Specificity</p>
              <p className="mt-2 text-2xl font-bold text-[#477C70]">{pct(overall?.image_specificity)}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#E2E8E3] bg-white p-5 shadow-[0_2px_10px_rgba(32,41,35,0.03)]">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[#202923]">Hand vs Leg comparison</h2>
          <p className="mt-1 text-xs text-[#758078]">Actual held-out subset results</p>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[
            ['Hand', hand],
            ['Leg', leg],
          ].map(([label, metrics]) => {
            const subset = metrics as typeof hand;
            return (
              <div key={String(label)} className="grid grid-cols-2 gap-x-5 gap-y-3 rounded-xl border border-[#E2E8E3] bg-[#FAFBF9] p-4 sm:grid-cols-4">
                <p className="col-span-2 text-sm font-bold text-[#202923] sm:col-span-4">{String(label)}</p>
                {[
                  ['Precision', pct(subset?.precision)],
                  ['Recall', pct(subset?.recall)],
                  ['mAP@50', pct(subset?.mAP50)],
                  ['mAP@50-95', pct(subset?.mAP50_95)],
                ].map(([metric, value]) => (
                  <div key={metric}>
                    <p className="text-[10px] text-[#758078]">{metric}</p>
                    <p className="mt-1 font-bold text-[#202923]">{value}</p>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      <p className="rounded-lg border border-[#E2E8E3] bg-white px-4 py-3 text-xs leading-5 text-[#758078]">
        FractureVision is an academic research prototype. It is not clinically validated and must not be used as a medical diagnosis.
      </p>
    </div>
  );
};
