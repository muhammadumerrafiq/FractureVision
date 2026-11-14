import React from 'react';
import type { DetectionItem } from '../types';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface DetectionTableProps {
  detections: DetectionItem[];
}

export const DetectionTable: React.FC<DetectionTableProps> = ({ detections }) => {
  if (detections.length === 0) {
    return (
      <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] p-8 text-center space-y-2">
        <CheckCircle2 className="h-8 w-8 text-slate-500 mx-auto" />
        <h4 className="text-sm font-semibold text-slate-300">
          No Bounding Boxes Detected
        </h4>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          The model did not find candidate fracture regions exceeding the operating confidence threshold.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#1f3056] bg-[#0d1527] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#1f3056] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-cyan-400" />
          <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
            Detected Candidate Regions ({detections.length})
          </h4>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Coordinates: Original Pixel Space [x1, y1, x2, y2]
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#16223d] text-slate-400 font-semibold border-b border-[#1f3056]">
            <tr>
              <th className="px-4 py-2.5 w-16">#</th>
              <th className="px-4 py-2.5">Class</th>
              <th className="px-4 py-2.5">Confidence</th>
              <th className="px-4 py-2.5">Box [x1, y1, x2, y2]</th>
              <th className="px-4 py-2.5">Dimensions (W x H)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1f3056]/60 text-slate-300 font-mono">
            {detections.map((det) => {
              const [x1, y1, x2, y2] = det.box_int;
              const boxW = Math.max(0, x2 - x1);
              const boxH = Math.max(0, y2 - y1);
              return (
                <tr key={det.box_id} className="hover:bg-[#16223d]/50 transition-colors">
                  <td className="px-4 py-2.5 text-slate-400 font-bold">
                    #{det.box_id}
                  </td>
                  <td className="px-4 py-2.5 font-sans font-semibold text-cyan-300">
                    {det.class_name}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {(det.confidence * 100).toFixed(2)}%
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-300">
                    [{x1}, {y1}, {x2}, {y2}]
                  </td>
                  <td className="px-4 py-2.5 text-slate-400">
                    {boxW} x {boxH} px
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
