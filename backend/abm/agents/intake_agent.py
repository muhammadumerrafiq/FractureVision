from typing import Dict, List
from .base_agent import BaseAgent


class XRayIntakeAgent(BaseAgent):
    def __init__(self):
        super().__init__("AGT-001", "X-ray Intake Agent", "Receive and distribute the actual structured CV output")

    def run(self, request) -> Dict:
        self.status = "running"
        detections = [d.model_dump() for d in request.detections]
        self.input = request.model_dump()
        self.output = {
            "image_width": request.image_width,
            "image_height": request.image_height,
            "anatomical_region": request.anatomical_region,
            "detection_count": request.detection_count,
            "detections": detections,
        }
        self.execution_result = "Accepted existing CV output without running YOLO inference."
        self.status = "completed"
        return self.output
