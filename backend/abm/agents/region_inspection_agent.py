from typing import Dict, List
from .base_agent import BaseAgent


class RegionInspectionAgent(BaseAgent):
    def __init__(self, agent_id: str, name: str, region_id: str, bounds: Dict):
        super().__init__(agent_id, name, f"Inspect assigned {region_id} detections")
        self.region_id = region_id
        self.bounds = bounds

    def run(self, detections: List[Dict]) -> Dict:
        self.status = "running"
        assigned = []
        for detection in detections:
            box = detection["box"]
            if len(box) != 4:
                continue
            center_x = (box[0] + box[2]) / 2.0
            center_y = (box[1] + box[3]) / 2.0
            if (self.bounds["x1"] <= center_x < self.bounds["x2"]
                    and self.bounds["y1"] <= center_y < self.bounds["y2"]):
                assigned.append(detection)

        confidences = [d["confidence"] for d in assigned
                       if isinstance(d.get("confidence"), (int, float))]
        self.input = {"detections": detections, "region_bounds": self.bounds}
        self.output = {
            "region_id": self.region_id,
            "region_name": self.name.replace(" Region Agent", ""),
            "bounds": self.bounds,
            "candidate_count": len(assigned),
            "highest_confidence": max(confidences) if confidences else None,
            "average_confidence": sum(confidences) / len(confidences) if confidences else None,
            "detections": assigned,
            "message": ("Actual YOLO candidates assigned to this region."
                        if assigned else
                        "No YOLO candidate detection was returned for this region at the selected threshold."),
        }
        self.execution_result = f"Inspected {len(assigned)} candidate detection(s)."
        self.status = "completed"
        return self.output
