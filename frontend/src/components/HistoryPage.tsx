import React from 'react';
import type { AnalysisHistoryRecord } from '../types';
import { 
  History, 
  Trash2, 
  AlertCircle, 
  Clock,
  Eye
} from 'lucide-react';

interface HistoryPageProps {
  history: AnalysisHistoryRecord[];
  onSelectRecord: (record: AnalysisHistoryRecord) => void;
  onClearHistory: () => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  history,
  onSelectRecord,
  onClearHistory,
}) => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-cyan-400" />
            <h2 className="text-xl font-bold text-slate-100">
              Session Analysis History
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Records of radiographs analyzed during the current browser session ({history.length} records).
          </p>
        </div>

        {history.length > 0 && (
          <button
            onClick={onClearHistory}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 text-xs font-semibold transition-colors self-start sm:self-auto"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear Session History</span>
          </button>
        )}
      </div>

      {/* Session Cleared on Refresh Notice */}
      <div className="rounded-lg border border-[#1f3056] bg-[#16223d]/50 p-3 text-xs text-slate-400 flex items-center gap-2">
        <AlertCircle className="h-4 w-4 text-cyan-400 shrink-0" />
        <span>
          <b className="text-slate-200">Session-only memory:</b> No external database is used. Analysis history exists in browser memory only and will be cleared when the page is reloaded or closed.
        </span>
      </div>

      {/* History Table or Empty State */}
      {history.length === 0 ? (
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-12 text-center space-y-3">
          <Clock className="h-10 w-10 text-slate-500 mx-auto" />
          <h3 className="text-base font-semibold text-slate-200">
            No analyses recorded yet
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Uploaded radiographs analyzed in the "X-ray Analysis" tab will appear here during this session.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#16223d] text-slate-400 font-semibold border-b border-[#1f3056]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Filename</th>
                  <th className="px-4 py-3">Region</th>
                  <th className="px-4 py-3">Finding Status</th>
                  <th className="px-4 py-3">Detections</th>
                  <th className="px-4 py-3">Max Confidence</th>
                  <th className="px-4 py-3">Inference Time</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f3056]/60 text-slate-300 font-mono">
                {history.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#16223d]/40 transition-colors">
                    <td className="px-4 py-3 text-slate-400 text-[11px]">
                      {rec.timestamp}
                    </td>
                    <td className="px-4 py-3 font-sans font-semibold text-slate-100 max-w-[180px] truncate">
                      {rec.filename}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-[#16223d] border border-[#1f3056] text-[11px] text-cyan-300">
                        {rec.region}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-sans">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold ${
                          rec.detection_count > 0
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            : 'bg-slate-700/40 text-slate-300 border border-slate-600'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            rec.detection_count > 0 ? 'bg-cyan-400' : 'bg-slate-400'
                          }`}
                        />
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-100">
                      {rec.detection_count}
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      {rec.highest_confidence !== undefined && rec.highest_confidence !== null
                        ? `${(rec.highest_confidence * 100).toFixed(1)}%`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {rec.inference_time.toFixed(3)}s
                    </td>
                    <td className="px-4 py-3 text-right font-sans">
                      <button
                        onClick={() => onSelectRecord(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#16223d] hover:bg-cyan-600 hover:text-slate-950 border border-[#1f3056] text-xs font-medium text-cyan-300 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Result</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
