import React from 'react';
import type { DetectionItem } from '../types';
import { AlertCircle, ScanLine } from 'lucide-react';

interface DetectionTableProps {
  detections: DetectionItem[];
}

export const DetectionTable: React.FC<DetectionTableProps> = ({ detections }) => {
  if (detections.length === 0) {
    return (
      <div className="rounded-xl border border-[#E2E8E3] bg-white p-8 text-center space-y-2">
        <ScanLine className="mx-auto h-8 w-8 text-[#758078]" />
        <h4 className="text-sm font-semibold text-[#202923]">
          No fracture candidate was detected at the selected confidence threshold.
        </h4>
        <p className="mx-auto max-w-md text-xs text-[#64736A]">
          This is a model output and does not establish that the radiograph is fracture-free.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E2E8E3] bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E2E8E3] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-[#9A542D]" />
          <h4 className="text-xs font-bold text-[#202923] uppercase tracking-wider">
            Detected Candidate Regions ({detections.length})
          </h4>
        </div>
        <span className="text-[11px] font-mono text-[#64736A]">
          Coordinates: Original Pixel Space [x1, y1, x2, y2]
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FAF8] text-[#64736A] font-semibold border-b border-[#E2E8E3]">
            <tr>
              <th className="px-4 py-2.5 w-16">#</th>
              <th className="px-4 py-2.5">Class</th>
              <th className="px-4 py-2.5">Confidence</th>
              <th className="px-4 py-2.5">Box [x1, y1, x2, y2]</th>
              <th className="px-4 py-2.5">Dimensions (W x H)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8E3] font-mono text-[#202923]">
            {detections.map((det) => {
              const [x1, y1, x2, y2] = det.box_int;
              const boxW = Math.max(0, x2 - x1);
              const boxH = Math.max(0, y2 - y1);
              return (
                <tr key={det.box_id} className="transition-colors hover:bg-[#F8FAF8]">
                  <td className="px-4 py-2.5 font-bold text-[#64736A]">
                    #{det.box_id}
                  </td>
                  <td className="px-4 py-2.5 font-sans font-semibold text-[#26735B]">
                    {det.class_name}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center rounded border border-[#CFE2D7] bg-[#E5F2EB] px-2 py-0.5 font-semibold text-[#26735B]">
                      {(det.confidence * 100).toFixed(2)}%
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[#202923]">
                    [{x1}, {y1}, {x2}, {y2}]
                  </td>
                  <td className="px-4 py-2.5 text-[#64736A]">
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
