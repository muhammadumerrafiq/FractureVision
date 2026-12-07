from typing import Dict, List
from .base_agent import BaseAgent


class ConsensusAgent(BaseAgent):
    def __init__(self):
        super().__init__("AGT-008", "Consensus Agent", "Consolidate verified detections and produce the aggregate result")

    def run(self, region_results: List[Dict], verification: Dict, total_received: int) -> Dict:
        self.status = "running"
        valid = verification["valid_detections"]
        confidences = [d["confidence"] for d in valid]
        regions = sum(1 for r in region_results if r["candidate_count"] > 0)
        invalid_count = verification["invalid_detection_count"]

        if valid:
            status = "candidate_regions_detected"
            summary = "Candidate fracture detections were identified by YOLO and passed the simulation verification checks."
        elif total_received > 0 and invalid_count == total_received:
            status = "inconclusive"
            summary = "All submitted detections were invalid or inconsistent; technical review is required."
        else:
            status = "no_candidate_detections"
            summary = "YOLO returned no candidate detections above the selected threshold."

        self.input = {"region_results": region_results, "verification": verification}
        self.output = {
            "status": status,
            "summary": summary,
            "total_received": total_received,
            "valid_detections": len(valid),
            "invalid_detections": invalid_count,
            "regions_with_candidates": regions,
            "highest_actual_confidence": max(confidences) if confidences else None,
        }
        self.execution_result = "Aggregated actual CV detections using deterministic verification rules."
        self.status = "completed"
        return self.output
