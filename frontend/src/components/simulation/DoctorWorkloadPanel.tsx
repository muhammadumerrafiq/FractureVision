import React from 'react';
import { Stethoscope, User } from 'lucide-react';
import type { DoctorModel } from '../../types';

interface DoctorWorkloadPanelProps {
  doctors: DoctorModel[];
  currentTime: number;
  simulationDuration?: number;
}

export const DoctorWorkloadPanel: React.FC<DoctorWorkloadPanelProps> = ({
  doctors,
  currentTime,
}) => {
  return (
    <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 shadow-lg space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1f3056] pb-3">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-slate-100">
            Orthopedic Doctor Agents Workload &amp; Utilization
          </h3>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Individual doctor scheduling, active patient consultations, and review modality splits
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 pt-1">
        {doctors.map((doctor) => {
          const isBusy = doctor.status === 'Busy';
          const elapsed = Math.max(1, currentTime);
          const utilPct = Math.min(100, Math.round((doctor.total_busy_minutes / elapsed) * 100));

          return (
            <div
              key={doctor.doctor_id}
              className={`rounded-xl border p-4 space-y-3 transition-all ${
                isBusy
                  ? 'border-emerald-500/40 bg-[#0e1d2c] shadow-sm'
                  : 'border-[#1f3056] bg-[#16223d]/50'
              }`}
            >
              {/* Doctor Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-slate-200">
                      {doctor.doctor_id}
                    </span>
                    <span className="text-xs font-semibold text-slate-100">
                      {doctor.name}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {doctor.specialty}
                  </span>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                    isBusy
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse'
                      : 'bg-slate-700/30 text-slate-400 border-slate-600'
                  }`}
                >
                  {doctor.status}
                </span>
              </div>

              {/* Current Activity Box */}
              <div className="rounded-lg p-2.5 bg-[#0d1527] border border-[#1f3056] text-[11px] space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>Current Task:</span>
                  {isBusy && (
                    <span className="text-emerald-300 font-bold">
                      {doctor.current_consultation_time_remaining.toFixed(1)}m remaining
                    </span>
                  )}
                </div>
                <p className="text-slate-200 font-medium leading-snug">
                  {doctor.current_activity}
                </p>
                {doctor.current_patient_id && (
                  <div className="pt-1 text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                    <User className="h-3 w-3 text-cyan-400" />
                    <span>Patient: <strong className="text-cyan-300">{doctor.current_patient_id}</strong></span>
                  </div>
                )}
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                <div className="rounded p-1.5 bg-[#0d1527]/70 border border-[#1f3056]/50">
                  <span className="text-[10px] text-slate-400 block">Completed</span>
                  <span className="font-mono font-bold text-slate-100 text-sm">
                    {doctor.completed_consultations}
                  </span>
                </div>
                <div className="rounded p-1.5 bg-[#0d1527]/70 border border-[#1f3056]/50">
                  <span className="text-[10px] text-slate-400 block">Avg Duration</span>
                  <span className="font-mono font-bold text-slate-100 text-sm">
                    {doctor.average_consultation_duration.toFixed(1)}m
                  </span>
                </div>
              </div>

              {/* Review Type Split */}
              <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between pt-0.5">
                <span>AI-Assisted: <strong className="text-cyan-300">{doctor.ai_assisted_reviews_completed}</strong></span>
                <span>Manual: <strong className="text-amber-300">{doctor.manual_reviews_completed}</strong></span>
              </div>

              {/* Utilization Bar */}
              <div className="space-y-1 pt-1 border-t border-[#1f3056]/60">
                <div className="flex justify-between text-[10px] font-mono">
                  <span className="text-slate-400">Doctor Utilization:</span>
                  <span className="text-emerald-300 font-bold">{utilPct}%</span>
                </div>
                <div className="w-full bg-[#0d1527] h-1.5 rounded-full overflow-hidden border border-[#1f3056]">
                  <div
                    className="bg-emerald-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${utilPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
