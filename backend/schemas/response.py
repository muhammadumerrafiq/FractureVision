from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    device: str
    cuda_available: bool


class DetectionItem(BaseModel):
    box_id: int
    class_name: str
    confidence: float
    box: List[float] = Field(..., description="[x1, y1, x2, y2] in original image coordinates")
    box_int: List[int] = Field(..., description="Integer rounded [x1, y1, x2, y2]")


class ABMStructuredResult(BaseModel):
    image_id: str
    anatomical_region: str
    detected_class: str
    detection_count: int
    highest_confidence: Optional[float] = None
    average_confidence: Optional[float] = None
    inference_time: float
    detections: List[DetectionItem]


class ProcessedViews(BaseModel):
    original: str
    grayscale: str
    clahe: str
    denoised: str
    canny: str
    annotated: str


class ImageInfo(BaseModel):
    filename: str
    width: int
    height: int
    channels: int
    size_bytes: int


class AnalyzeResponse(BaseModel):
    status: str
    status_note: str
    region: str
    confidence_threshold: float
    iou_threshold: float
    detection_count: int
    highest_confidence: Optional[float] = None
    average_confidence: Optional[float] = None
    inference_time: float
    image_info: ImageInfo
    detections: List[DetectionItem]
    views: ProcessedViews
    abm_payload: ABMStructuredResult
    disclaimer: str


class BatchItemResult(BaseModel):
    item_id: str
    filename: str
    region: str
    success: bool
    error_message: Optional[str] = None
    result: Optional[AnalyzeResponse] = None
    category: str = "possible_fracture"  # "possible_fracture" | "no_fracture_detected" | "low_confidence" | "failed_analysis" | "out_of_scope"
    category_label: str = "Possible Fracture Detected"
    explanation: str = ""
    routing_pathway: str = "AI-Assisted Doctor Review"
    annotated_image: Optional[str] = None
    original_image: Optional[str] = None
    detection_count: int = 0
    highest_confidence: Optional[float] = None
    inference_time: float = 0.0
    boxes: List[DetectionItem] = Field(default_factory=list)


class BatchAnalyzeSummary(BaseModel):
    total_images: int
    successful_count: int
    failed_count: int
    detected_fracture_count: int
    no_detection_count: int
    low_confidence_count: int
    failed_analysis_count: int = 0
    out_of_scope_count: int = 0
    total_batch_inference_time: float


class BatchAnalyzeResponse(BaseModel):
    summary: BatchAnalyzeSummary
    items: List[BatchItemResult]


class ProcessImageResponse(BaseModel):
    operation: str
    image_data: str


class MetricSubset(BaseModel):
    precision: float
    recall: float
    mAP50: float
    mAP50_95: float
    F1: float
    image_sensitivity: Optional[float] = None
    sensitivity_CI95_low: Optional[float] = None
    sensitivity_CI95_high: Optional[float] = None
    image_specificity: Optional[float] = None
    specificity_CI95_low: Optional[float] = None
    specificity_CI95_high: Optional[float] = None
    n_images: Optional[float] = None
    n_fractured_images: Optional[float] = None
    n_normal_images: Optional[float] = None


class ModelEvaluationData(BaseModel):
    overall: MetricSubset
    hand: MetricSubset
    leg: MetricSubset
    source_label: str
    source_files: List[str]
    operating_conf_threshold: float
    image_size: int


class ModelInfoResponse(BaseModel):
    model_name: str
    weights_file: str
    class_names: Dict[str, str]
    classes_count: int
    supported_regions: List[str]
    default_conf: float
    default_iou: float
    imgsz: int
    device: str
    model_loaded: bool
    evaluation: ModelEvaluationData
    disclaimer: str

