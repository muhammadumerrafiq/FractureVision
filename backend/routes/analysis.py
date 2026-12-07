import io
import json
import uuid
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Response
from fastapi.responses import StreamingResponse
from typing import Optional, List, Dict

from backend.schemas.response import (
    HealthResponse,
    ModelInfoResponse,
    AnalyzeResponse,
    ProcessImageResponse,
    BatchAnalyzeResponse,
    BatchItemResult,
    BatchAnalyzeSummary
)
from backend.services.model_service import ModelService
from backend.services.image_processing import ImageProcessingService
from backend.services.analysis_service import AnalysisService, DISCLAIMER_TEXT
from backend.utils.report_generator import generate_pdf_report

router = APIRouter(prefix="/api", tags=["Analysis & Model"])

MAX_FILE_SIZE = 15 * 1024 * 1024  # 15 MB
ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/jpg"]
ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"]


def check_file_extension(filename: str):
    lower = filename.lower() if filename else ""
    if not any(lower.endswith(ext) for ext in ALLOWED_EXTENSIONS):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Only JPG, JPEG, and PNG images are supported. Received '{filename}'."
        )


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Returns live server and model loading status."""
    service = ModelService.get_instance()
    return HealthResponse(
        status="healthy",
        model_loaded=service.is_loaded,
        device=service.device,
        cuda_available=(service.device == "cuda")
    )


@router.get("/model-info", response_model=ModelInfoResponse)
async def get_model_info():
    """Returns verified model parameters, thresholds, and real held-out test evaluation numbers."""
    service = ModelService.get_instance()
    if not service.is_loaded:
        raise HTTPException(status_code=503, detail="Model is not yet initialized.")

    return ModelInfoResponse(
        model_name="YOLOv8s",
        weights_file="best.pt",
        class_names=service.class_names,
        classes_count=len(service.class_names),
        supported_regions=service.supported_regions,
        default_conf=service.default_conf,
        default_iou=service.default_iou,
        imgsz=service.imgsz,
        device=service.device,
        model_loaded=service.is_loaded,
        evaluation=service.evaluation_data,
        disclaimer=DISCLAIMER_TEXT
    )


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_xray(
    file: UploadFile = File(...),
    region: str = Form("Hand"),
    confidence: Optional[float] = Form(None),
    iou: Optional[float] = Form(None)
):
    """
    Analyzes an X-ray radiograph:
    - Performs sanity validation
    - Runs YOLOv8s inference on original image
    - Computes OpenCV visualization views
    - Returns structured detections, metrics, and ABM payload
    """
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No image file was uploaded.")

    check_file_extension(file.filename)

    try:
        contents = await file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read uploaded stream: {str(e)}")

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"Uploaded file exceeds 15 MB limit (file size: {len(contents) / (1024 * 1024):.1f} MB)."
        )

    if confidence is not None and not (0.01 <= confidence <= 0.99):
        raise HTTPException(status_code=400, detail="Confidence threshold must be between 0.01 and 0.99.")

    if iou is not None and not (0.01 <= iou <= 0.99):
        raise HTTPException(status_code=400, detail="IoU threshold must be between 0.01 and 0.99.")

    try:
        analysis_service = AnalysisService()
        result = analysis_service.analyze_xray(
            image_bytes=contents,
            filename=file.filename,
            region=region,
            confidence=confidence,
            iou=iou
        )
        return result
    except ValueError as ve:
        # Sanity check or validation failure
        raise HTTPException(status_code=422, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")


@router.post("/analyze/batch", response_model=BatchAnalyzeResponse)
async def analyze_xray_batch(
    files: Optional[List[UploadFile]] = File(default=None),
    hand_files: Optional[List[UploadFile]] = File(default=None),
    leg_files: Optional[List[UploadFile]] = File(default=None),
    regions_json: Optional[str] = Form(None),
    default_region: str = Form("Hand"),
    confidence: Optional[float] = Form(None),
    iou: Optional[float] = Form(None)
):
    """
    Analyzes multiple X-ray radiographs in a single batch:
    - Dedicated dual-channel support for Hand and Leg categories
    - Preserves anatomical region metadata
    - Controlled sequential execution using the shared in-memory YOLOv8s model
    - Independent file validation and error isolation (single corrupted file does not abort batch)
    - Categorizes every case into one of the 5 standardized medical evaluation categories
    - Prepares rich results for immediate automatic ABM simulation enqueuing
    """
    # Collect files with their explicit anatomical regions
    file_queue: List[tuple[UploadFile, str]] = []

    if hand_files:
        for f in hand_files:
            if f and f.filename:
                file_queue.append((f, "Hand"))

    if leg_files:
        for f in leg_files:
            if f and f.filename:
                file_queue.append((f, "Leg"))

    region_map: Dict[str, str] = {}
    if regions_json:
        try:
            region_map = json.loads(regions_json)
        except Exception:
            pass

    if files:
        for f in files:
            if f and f.filename:
                target_reg = region_map.get(f.filename, default_region)
                if target_reg not in ["Hand", "Leg"]:
                    target_reg = default_region if default_region in ["Hand", "Leg"] else "Hand"
                file_queue.append((f, target_reg))

    if not file_queue:
        raise HTTPException(status_code=400, detail="No valid radiograph files uploaded for batch analysis.")

    items: List[BatchItemResult] = []
    analysis_service = AnalysisService()
    default_conf = analysis_service.model_service.default_conf
    active_conf = confidence if confidence is not None else default_conf

    for file_obj, target_region in file_queue:
        item_id = f"item_{uuid.uuid4().hex[:8]}"
        filename = file_obj.filename or f"xray_{item_id}.png"

        # Check out-of-scope anatomical region flag
        if target_region not in ["Hand", "Leg"]:
            items.append(BatchItemResult(
                item_id=item_id,
                filename=filename,
                region=target_region,
                success=False,
                error_message=f"Anatomical region '{target_region}' is unsupported. Only Hand and Leg are validated.",
                result=None,
                category="out_of_scope",
                category_label="Region Verification Required",
                explanation=f"Image uploaded with anatomical label '{target_region}', which is out of certified scope. Transferred to Region Verification / Manual Review.",
                routing_pathway="Region Verification / Manual Review"
            ))
            continue

        # Check extension
        lower_name = filename.lower()
        if not any(lower_name.endswith(ext) for ext in ALLOWED_EXTENSIONS):
            items.append(BatchItemResult(
                item_id=item_id,
                filename=filename,
                region=target_region,
                success=False,
                error_message="Unsupported file format. Must be PNG, JPG, or JPEG.",
                result=None,
                category="failed_analysis",
                category_label="Failed / Invalid Analysis",
                explanation="File has unsupported extension or header format. Manual Image Review Required.",
                routing_pathway="Technical / Image Review"
            ))
            continue

        try:
            contents = await file_obj.read()
        except Exception as e:
            items.append(BatchItemResult(
                item_id=item_id,
                filename=filename,
                region=target_region,
                success=False,
                error_message=f"Failed to read file: {str(e)}",
                result=None,
                category="failed_analysis",
                category_label="Failed / Invalid Analysis",
                explanation=f"Corrupted or unreadable image stream: {str(e)}. Manual Image Review Required.",
                routing_pathway="Technical / Image Review"
            ))
            continue

        if len(contents) > MAX_FILE_SIZE:
            items.append(BatchItemResult(
                item_id=item_id,
                filename=filename,
                region=target_region,
                success=False,
                error_message="File exceeds maximum allowed size of 15 MB.",
                result=None,
                category="failed_analysis",
                category_label="Failed / Invalid Analysis",
                explanation="Image payload exceeded the 15 MB buffer threshold. Manual Image Review Required.",
                routing_pathway="Technical / Image Review"
            ))
            del contents
            continue

        try:
            res = analysis_service.analyze_xray(
                image_bytes=contents,
                filename=filename,
                region=target_region,
                confidence=confidence,
                iou=iou
            )

            # Determine category:
            # Category 1: Possible fracture detection (det_count > 0 and highest_conf >= active_conf)
            # Category 2: No fracture detected by model (det_count == 0)
            # Category 3: Low-confidence detection (det_count > 0 and highest_conf < active_conf)
            det_count = res.detection_count
            hi_conf = res.highest_confidence or 0.0

            if det_count > 0 and hi_conf >= active_conf:
                category = "possible_fracture"
                category_label = "Possible Fracture Detected"
                explanation = (
                    f"The YOLOv8s model localized {det_count} candidate fracture region(s) with peak confidence "
                    f"{hi_conf:.1%} (>= threshold {active_conf:.1%}). Enqueued for AI-Assisted Doctor Review."
                )
                routing_pathway = "AI-Assisted Doctor Review"
            elif det_count == 0:
                category = "no_fracture_detected"
                category_label = "No Fracture Detected by Model"
                explanation = (
                    "The model successfully processed the radiograph and localized zero candidate fracture regions. "
                    "Important clinical requirement: negative machine screening does not declare the patient fracture-free. Enqueued for Doctor Assessment."
                )
                routing_pathway = "Doctor Assessment"
            else:
                category = "low_confidence"
                category_label = "Low-Confidence Detection"
                explanation = (
                    f"Candidate fracture region(s) detected, but peak confidence {hi_conf:.1%} is below operational "
                    f"threshold {active_conf:.1%}. Flagged for Manual Doctor Review."
                )
                routing_pathway = "Manual Doctor Review"

            items.append(BatchItemResult(
                item_id=item_id,
                filename=filename,
                region=res.region,
                success=True,
                error_message=None,
                result=res,
                category=category,
                category_label=category_label,
                explanation=explanation,
                routing_pathway=routing_pathway,
                annotated_image=res.views.annotated,
                original_image=res.views.original,
                detection_count=det_count,
                highest_confidence=res.highest_confidence,
                inference_time=res.inference_time,
                boxes=res.detections
            ))
        except ValueError as ve:
            items.append(BatchItemResult(
                item_id=item_id,
                filename=filename,
                region=target_region,
                success=False,
                error_message=str(ve),
                result=None,
                category="failed_analysis",
                category_label="Failed / Invalid Analysis",
                explanation=f"Image validation sanity check rejected: {str(ve)}. Manual Image Review Required.",
                routing_pathway="Technical / Image Review"
            ))
        except Exception as e:
            items.append(BatchItemResult(
                item_id=item_id,
                filename=filename,
                region=target_region,
                success=False,
                error_message=f"Inference error: {str(e)}",
                result=None,
                category="failed_analysis",
                category_label="Failed / Invalid Analysis",
                explanation=f"Model inference exception: {str(e)}. Manual Image Review Required.",
                routing_pathway="Technical / Image Review"
            ))
        finally:
            del contents

    # Compute summary
    successful_items = [i for i in items if i.success and i.result is not None]
    failed_items = [i for i in items if not i.success]

    detected_count = sum(1 for i in items if i.category == "possible_fracture")
    no_det_count = sum(1 for i in items if i.category == "no_fracture_detected")
    low_conf_count = sum(1 for i in items if i.category == "low_confidence")
    failed_analysis_count = sum(1 for i in items if i.category == "failed_analysis")
    out_of_scope_count = sum(1 for i in items if i.category == "out_of_scope")

    total_time = sum(i.inference_time for i in successful_items)

    summary = BatchAnalyzeSummary(
        total_images=len(items),
        successful_count=len(successful_items),
        failed_count=len(failed_items),
        detected_fracture_count=detected_count,
        no_detection_count=no_det_count,
        low_confidence_count=low_conf_count,
        failed_analysis_count=failed_analysis_count,
        out_of_scope_count=out_of_scope_count,
        total_batch_inference_time=round(total_time, 3)
    )

    return BatchAnalyzeResponse(summary=summary, items=items)


@router.post("/process-image", response_model=ProcessImageResponse)
async def process_image_operation(
    file: UploadFile = File(...),
    operation: str = Form("grayscale")
):
    """Applies a standalone OpenCV transformation (grayscale, clahe, denoise, canny)."""
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No image file was uploaded.")

    check_file_extension(file.filename)

    try:
        contents = await file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read uploaded stream: {str(e)}")

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="Uploaded file exceeds 15 MB limit.")

    try:
        data_url = ImageProcessingService.process_single_operation(contents, operation)
        return ProcessImageResponse(operation=operation, image_data=data_url)
    except ValueError as ve:
        raise HTTPException(status_code=422, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image processing error: {str(e)}")


@router.post("/export-report/pdf")
async def export_pdf_report(result: AnalyzeResponse):
    """Generates and downloads a clean, printable research PDF report."""
    try:
        pdf_stream = generate_pdf_report(result)
        filename = f"fracture_analysis_report_{result.image_info.filename.split('.')[0]}.pdf"
        return StreamingResponse(
            pdf_stream,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF report: {str(e)}")


@router.post("/export-report/json")
async def export_json_report(result: AnalyzeResponse):
    """Downloads the complete analysis data as a JSON file."""
    try:
        json_str = result.model_dump_json(indent=2)
        stream = io.BytesIO(json_str.encode("utf-8"))
        filename = f"fracture_analysis_data_{result.image_info.filename.split('.')[0]}.json"
        return StreamingResponse(
            stream,
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate JSON report: {str(e)}")

