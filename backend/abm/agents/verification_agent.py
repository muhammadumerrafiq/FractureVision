import math
from typing import Dict, List
from .base_agent import BaseAgent


class VerificationAgent(BaseAgent):
    def __init__(self):
        super().__init__("AGT-007", "Verification Agent", "Validate structure and consistency of submitted YOLO detections")

    def run(self, detections: List[Dict], width: int, height: int) -> Dict:
        self.status = "running"
        valid = []
        invalid = []
        issues = []
        for detection in detections:
            detection_issues = []
            box = detection.get("box")
            confidence = detection.get("confidence")
            box_id = detection.get("box_id")
            if not isinstance(box, (list, tuple)) or len(box) != 4:
                detection_issues.append(("invalid_coordinates", "Bounding box must contain exactly four coordinates."))
            else:
                x1, y1, x2, y2 = box
                numeric = all(isinstance(v, (int, float)) and math.isfinite(float(v)) for v in box)
                if not numeric:
                    detection_issues.append(("invalid_coordinates", "Bounding-box coordinates must be finite numbers."))
                else:
                    if x1 < 0 or y1 < 0 or x2 > width or y2 > height:
                        detection_issues.append(("out_of_bounds", "Bounding box exceeds image dimensions."))
                    if x2 <= x1 or y2 <= y1:
                        detection_issues.append(("invalid_dimensions", "Bounding box has invalid width or height."))
            if not isinstance(confidence, (int, float)) or not math.isfinite(float(confidence)) or not 0 <= confidence <= 1:
                detection_issues.append(("invalid_confidence", "Confidence must be a finite value from 0 to 1."))
            if detection.get("class_name") != "fracture":
                detection_issues.append(("invalid_class", "Detection class must be fracture."))

            if detection_issues:
                invalid.append(detection)
                for code, message in detection_issues:
                    issues.append({"box_id": box_id, "code": code, "message": message})
            else:
                valid.append(detection)

        status = "no_detections" if not detections else ("invalid_records" if not valid and invalid else "verified")
        self.input = {"detection_count": len(detections), "image_width": width, "image_height": height}
        self.output = {
            "valid_detection_count": len(valid),
            "invalid_detection_count": len(invalid),
            "valid_detections": valid,
            "invalid_detections": invalid,
            "issues": issues,
            "status": status,
        }
        self.execution_result = f"Verified {len(valid)} valid and {len(invalid)} invalid record(s)."
        self.status = "completed"
        return self.output
