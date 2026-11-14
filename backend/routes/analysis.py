import io
import json
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Response
from fastapi.responses import StreamingResponse
from typing import Optional

from backend.schemas.response import (
    HealthResponse,
    ModelInfoResponse,
    AnalyzeResponse,
    ProcessImageResponse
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

