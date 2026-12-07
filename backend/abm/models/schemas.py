from typing import Dict, List, Optional, Literal
from pydantic import BaseModel, Field


class ABMDetection(BaseModel):
    box_id: int
    class_name: str
    confidence: float
    box: List[float]


class ABMRunRequest(BaseModel):
    image_id: str
    filename: str
    anatomical_region: str
    image_width: int = Field(gt=0)
    image_height: int = Field(gt=0)
    detection_count: int = Field(ge=0)
    detections: List[ABMDetection] = Field(default_factory=list)
    highest_confidence: Optional[float] = None
    average_confidence: Optional[float] = None
    inference_time: float = Field(default=0.0, ge=0.0)
    confidence_threshold: float = Field(default=0.23, ge=0.0, le=1.0)


class AgentStatus(BaseModel):
    agent_id: str
    agent_name: str
    status: Literal["idle", "running", "completed", "error"]
    assigned_task: str
    input: Dict
    output: Dict
    execution_result: str


class RegionResult(BaseModel):
    region_id: str
    region_name: str
    bounds: Dict[str, float]
    candidate_count: int
    highest_confidence: Optional[float] = None
    average_confidence: Optional[float] = None
    detections: List[Dict]
    message: str


class VerificationIssue(BaseModel):
    box_id: Optional[int] = None
    code: str
    message: str


class VerificationResult(BaseModel):
    valid_detection_count: int
    invalid_detection_count: int
    valid_detections: List[Dict]
    invalid_detections: List[Dict]
    issues: List[VerificationIssue]
    status: Literal["verified", "invalid_records", "no_detections"]


class ConsensusResult(BaseModel):
    status: str
    summary: str
    total_received: int
    valid_detections: int
    invalid_detections: int
    regions_with_candidates: int
    highest_actual_confidence: Optional[float] = None


class TimelineEvent(BaseModel):
    event_id: str
    sequence: int
    timestamp_ms: int
    source_agent: str
    target_agent: Optional[str] = None
    event_type: str
    message: str


class ABMMetadata(BaseModel):
    simulation_mode: str = "deterministic-synchronous"
    cv_source: str = "actual_yolo_output"
    timing_label: str = "simulated agent execution timing"
    disclaimer: str = "FractureVision is an academic research prototype. It is not clinically validated and must not be used as a medical diagnosis."


class ABMRunResponse(BaseModel):
    simulation_id: str
    agent_statuses: List[AgentStatus]
    region_assignments: Dict[str, List[Dict]]
    region_results: List[RegionResult]
    verification: VerificationResult
    consensus: ConsensusResult
    event_timeline: List[TimelineEvent]
    final_summary: str
    simulation_metadata: ABMMetadata
