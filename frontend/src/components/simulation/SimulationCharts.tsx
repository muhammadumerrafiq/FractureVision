import React from 'react';
import { 
  AreaChart, 
  Area, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend 
} from 'recharts';
import { LineChart as ChartIcon, Activity, TrendingUp, Users } from 'lucide-react';
import type { SimulationTimeSeriesPoint } from '../../types';

interface SimulationChartsProps {
  timeSeries: SimulationTimeSeriesPoint[];
}

export const SimulationCharts: React.FC<SimulationChartsProps> = ({ timeSeries }) => {
  if (!timeSeries || timeSeries.length === 0) {
    return (
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-8 text-center text-slate-500 text-xs">
        Simulation time-series analytics will populate as discrete time steps advance.
      </div>
    );
  }

  // Format data for Recharts
  const chartData = timeSeries.map((pt) => ({
    time: `${pt.timestamp.toFixed(0)}m`,
    arrivals: pt.total_arrivals,
    completed: pt.completed_patients,
    aiQueue: pt.ai_assisted_queue_length,
    manualQueue: pt.manual_queue_length,
    totalWaiting: pt.ai_assisted_queue_length + pt.manual_queue_length,
    doctorUtil: pt.doctor_utilization_pct,
    avgWait: pt.average_wait_time_so_far,
  }));

  return (
    <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-5 shadow-lg space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1f3056] pb-3">
        <div className="flex items-center gap-2">
          <ChartIcon className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-slate-100">
            Real Quantitative Simulation Performance Analytics
          </h3>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Sampled over {timeSeries.length} discrete temporal intervals
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Cumulative Throughput */}
        <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-cyan-400" />
              <span>Patient Throughput (Arrivals vs Discharges)</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400">Cumulative count</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorArrivals" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f3056" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0d1527', borderColor: '#1f3056', borderRadius: '8px', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Area type="monotone" dataKey="arrivals" name="Total Arrivals" stroke="#818cf8" fillOpacity={1} fill="url(#colorArrivals)" />
                <Area type="monotone" dataKey="completed" name="Completed Patients" stroke="#06b6d4" fillOpacity={1} fill="url(#colorCompleted)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Queue Lengths Over Time */}
        <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-amber-400" />
              <span>Queue Congestion (AI-Assisted vs Manual)</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400">Waiting patients</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f3056" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0d1527', borderColor: '#1f3056', borderRadius: '8px', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line type="monotone" dataKey="aiQueue" name="AI-Assisted Queue" stroke="#06b6d4" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="manualQueue" name="Manual Review Queue" stroke="#f59e0b" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="totalWaiting" name="Total Waiting" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Doctor Resource Utilization */}
        <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              <span>Doctor Resource Utilization (%)</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400">Busy % of available capacity</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f3056" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 10 }} unit="%" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0d1527', borderColor: '#1f3056', borderRadius: '8px', fontSize: '11px' }}
                  formatter={(val: any) => [`${val}%`, 'Utilization']}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line type="monotone" dataKey="doctorUtil" name="Doctor Utilization %" stroke="#10b981" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Average Waiting Time Progression */}
        <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-cyan-400" />
              <span>Average Patient Waiting Time (Minutes)</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400">Mean wait per cohort</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f3056" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} unit="m" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0d1527', borderColor: '#1f3056', borderRadius: '8px', fontSize: '11px' }}
                  formatter={(val: any) => [`${val} min`, 'Avg Wait']}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line type="monotone" dataKey="avgWait" name="Average Waiting Time" stroke="#38bdf8" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
