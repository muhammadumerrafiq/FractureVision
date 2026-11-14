import uuid
import time
from typing import Tuple, Optional
import numpy as np

from backend.schemas.response import (
    AnalyzeResponse,
    ImageInfo,
    ProcessedViews,
    ABMStructuredResult,
    DetectionItem
)
from backend.services.model_service import ModelService
from backend.utils.image_utils import (
    load_image_with_exif,
    validate_image_sanity,
    generate_cv_views,
    draw_detection_annotations,
    numpy_to_base64_data_url
)

DISCLAIMER_TEXT = (
    "Research prototype trained on FracAtlas only. Not clinically validated. "
    "Not a medical diagnosis. Performance on X-rays from other sources is not guaranteed."
)

NEGATIVE_DETECTION_NOTE = (
    "No fracture regions were identified above the operating confidence threshold. "
    "Crucial note: The absence of a detection does not establish that an X-ray is fracture-free "
    "(the model misses roughly a third of fractured images on the held-out test set; subtle and small fractures are missed more often)."
)

POSITIVE_DETECTION_NOTE = (
    "Candidate fracture region(s) identified above the operating confidence threshold. "
    "Note: This is an automated research detection hypothesis and does not confirm a clinical fracture."
)


class AnalysisService:
    def __init__(self, model_service: Optional[ModelService] = None):
        self.model_service = model_service or ModelService.get_instance()

    def analyze_xray(
        self,
        image_bytes: bytes,
        filename: str,
        region: str,
        confidence: Optional[float] = None,
        iou: Optional[float] = None
    ) -> AnalyzeResponse:
        """
        Runs complete analysis pipeline:
        1. Decode image with EXIF orientation
        2. Perform heuristic sanity check
        3. Run YOLO inference on ORIGINAL image
        4. Generate OpenCV transformation views (visualization only)
        5. Draw detection overlay on a copy of original
        6. Return strictly compliant real values and ABM payload
        """
        # Validate Region
        normalized_region = region.capitalize() if region else "Hand"
        if normalized_region not in ["Hand", "Leg"]:
            normalized_region = "Hand"

        # 1. Decode image with EXIF
        try:
            bgr, pil_rgb = load_image_with_exif(image_bytes)
        except Exception as e:
            raise ValueError(f"Failed to read image file: {str(e)}. Please upload a valid PNG, JPG, or JPEG file.")

        # 2. Sanity check
        is_valid, sanity_error = validate_image_sanity(bgr)
        if not is_valid:
            raise ValueError(sanity_error)

        h, w = bgr.shape[:2]
        size_bytes = len(image_bytes)

        # Thresholds
        conf_thresh = confidence if confidence is not None else self.model_service.default_conf
        iou_thresh = iou if iou is not None else self.model_service.default_iou

        # 3. YOLO inference on ORIGINAL image
        detections, inference_time = self.model_service.predict(
            pil_or_bgr_image=pil_rgb,
            conf=conf_thresh,
            iou=iou_thresh
        )

        # 4. Generate OpenCV views
        cv_views = generate_cv_views(bgr)

        # 5. Draw detections on copy of original
        annotated_bgr = draw_detection_annotations(bgr, detections)
        annotated_base64 = numpy_to_base64_data_url(annotated_bgr, "png")

        views = ProcessedViews(
            original=cv_views["original"],
            grayscale=cv_views["grayscale"],
            clahe=cv_views["clahe"],
            denoised=cv_views["denoised"],
            canny=cv_views["canny"],
            annotated=annotated_base64
        )

        # Compute summary metrics
        det_count = len(detections)
        highest_conf: Optional[float] = None
        average_conf: Optional[float] = None

        if det_count > 0:
            confs = [d.confidence for d in detections]
            highest_conf = round(float(max(confs)), 4)
            average_conf = round(float(sum(confs) / det_count), 4)
            status = "Possible Fracture Region Detected"
            status_note = POSITIVE_DETECTION_NOTE
        else:
            status = "No Fracture Region Detected by the Model"
            status_note = NEGATIVE_DETECTION_NOTE

        image_id = f"img_{uuid.uuid4().hex[:10]}"

        # ABM structured payload ready for future phase
        abm_payload = ABMStructuredResult(
            image_id=image_id,
            anatomical_region=normalized_region.lower(),
            detected_class="fracture",
            detection_count=det_count,
            highest_confidence=highest_conf,
            average_confidence=average_conf,
            inference_time=inference_time,
            detections=detections
        )

        image_info = ImageInfo(
            filename=filename,
            width=w,
            height=h,
            channels=3,
            size_bytes=size_bytes
        )

        return AnalyzeResponse(
            status=status,
            status_note=status_note,
            region=normalized_region,
            confidence_threshold=conf_thresh,
            iou_threshold=iou_thresh,
            detection_count=det_count,
            highest_confidence=highest_conf,
            average_confidence=average_conf,
            inference_time=inference_time,
            image_info=image_info,
            detections=detections,
            views=views,
            abm_payload=abm_payload,
            disclaimer=DISCLAIMER_TEXT
        )

