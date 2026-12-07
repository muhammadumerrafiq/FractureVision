"""
Pydantic Schemas for FractureVision ABM Simulation.
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from backend.simulation.models.enums import (
    WorkflowState,
    Priority,
    CaseSource,
    AnatomicalRegion,
    RoutingPathway,
    DoctorStatus,
    ScenarioType,
    EventType,
    AgentRole,
    ClinicalDecisionOutcome
)


class DetectionBox(BaseModel):
    box_id: int
    class_name: str = "fracture"
    confidence: float
    box: List[float]


class PatientModel(BaseModel):
    patient_id: str
    case_id: str
    arrival_time: float
    region: AnatomicalRegion
    case_source: CaseSource = CaseSource.SYNTHETIC
    
    # Radiograph & Detection information
    xray_submitted: bool = False
    cv_analysis_status: str = "Pending"
    detection_count: int = 0
    highest_confidence: Optional[float] = None
    average_confidence: Optional[float] = None
    detections: List[DetectionBox] = Field(default_factory=list)
    original_image: Optional[str] = None
    annotated_image: Optional[str] = None
    category: Optional[str] = None
    category_label: Optional[str] = None
    procedure_next_step: Optional[str] = None
    
    # Workflow & Triage
    urgency_score: float = 0.5  # 0.0 (routine) to 1.0 (acute trauma)
    priority: Priority = Priority.NORMAL
    routing_pathway: Optional[RoutingPathway] = None
    workflow_state: WorkflowState = WorkflowState.ARRIVING
    
    # Timestamps (in simulated minutes)
    registration_time: Optional[float] = None
    queue_entry_time: Optional[float] = None
    waiting_time: float = 0.0
    consultation_start_time: Optional[float] = None
    consultation_duration: float = 0.0
    consultation_end_time: Optional[float] = None
    completion_time: Optional[float] = None
    total_clinic_time: Optional[float] = None
    
    # Clinical Assignment & Decision
    assigned_doctor_id: Optional[str] = None
    clinical_decision: Optional[str] = None
    followup_required: bool = False
    followup_notes: Optional[str] = None
    notes: Optional[str] = None


class DoctorModel(BaseModel):
    doctor_id: str
    name: str
    specialty: str = "Orthopedic Specialist"
    status: DoctorStatus = DoctorStatus.AVAILABLE
    current_patient_id: Optional[str] = None
    
    # Performance & Workload Statistics
    assigned_cases: int = 0
    completed_consultations: int = 0
    manual_reviews_completed: int = 0
    ai_assisted_reviews_completed: int = 0
    total_busy_minutes: float = 0.0
    average_consultation_duration: float = 0.0
    current_consultation_time_remaining: float = 0.0
    current_activity: str = "Waiting for patient"


class AgentStatusInfo(BaseModel):
    role: AgentRole
    agent_id: str
    status: str
    active_tasks: int
    summary: str


class SimulationEvent(BaseModel):
    event_id: str
    timestamp: float
    patient_id: Optional[str] = None
    case_id: Optional[str] = None
    source_agent: AgentRole
    target_agent: Optional[AgentRole] = None
    event_type: EventType
    message: str
    data: Dict[str, Any] = Field(default_factory=dict)


class OperationalSuggestion(BaseModel):
    id: str
    title: str
    description: str
    responsible_agent: AgentRole
    triggering_condition: str
    current_observed_metric: str
    suggested_action: str
    status: str = "Active"  # "Active" | "Resolved"
    generated_at_time: float
    resolved_at_time: Optional[float] = None


class SimulationConfig(BaseModel):
    scenario: ScenarioType = ScenarioType.AI_ASSISTED
    num_patients: int = Field(default=30, ge=1, le=500)
    num_doctors: int = Field(default=3, ge=1, le=10)
    arrival_rate: float = Field(default=6.0, ge=1.0, le=60.0, description="Patients arriving per hour")
    simulation_duration: float = Field(default=480.0, ge=30.0, le=1440.0, description="Duration in minutes (8h = 480m)")
    ai_confidence_threshold: float = Field(default=0.23, ge=0.01, le=0.99)
    ai_assisted_review_duration: float = Field(default=8.0, ge=1.0, le=60.0, description="Minutes for AI-assisted review")
    manual_review_duration: float = Field(default=16.0, ge=2.0, le=90.0, description="Minutes for manual review")
    doctor_consultation_duration: float = Field(default=10.0, ge=2.0, le=60.0)
    followup_duration: float = Field(default=3.0, ge=1.0, le=30.0)
    queue_priority_policy: str = Field(default="Priority-First", description="'Priority-First', 'FIFO', or 'Wait-Escalation'")
    random_seed: int = Field(default=42)
    step_size: float = Field(default=1.0, description="Simulation minute increment per step")


class AddCVCaseRequest(BaseModel):
    image_id: str
    filename: Optional[str] = "xray.png"
    anatomical_region: str
    detection_count: int
    highest_confidence: Optional[float] = None
    average_confidence: Optional[float] = None
    inference_time: Optional[float] = None
    detections: List[Dict[str, Any]] = Field(default_factory=list)
    original_image: Optional[str] = None
    annotated_image: Optional[str] = None
    category: Optional[str] = None
    category_label: Optional[str] = None
    routing_pathway: Optional[str] = None
    is_failed: bool = False
    error_message: Optional[str] = None


class SimulationTimeSeriesPoint(BaseModel):
    timestamp: float
    total_arrivals: int
    completed_patients: int
    ai_assisted_queue_length: int
    manual_queue_length: int
    under_consultation_count: int
    average_wait_time_so_far: float
    doctor_utilization_pct: float


class SimulationAnalytics(BaseModel):
    total_patients_arrived: int
    total_patients_completed: int
    completion_rate_pct: float
    average_waiting_time: float
    max_waiting_time: float
    average_time_in_clinic: float
    average_doctor_consultation_time: float
    average_manual_review_time: float
    average_ai_assisted_review_time: float
    ai_assisted_case_count: int
    manual_review_case_count: int
    technical_review_case_count: int = 0
    manual_review_percentage: float
    average_queue_length: float
    max_queue_length: int
    doctor_utilization_pct: float
    completed_followups: int
    pending_followups: int
    unprocessed_cases: int
    time_series: List[SimulationTimeSeriesPoint] = Field(default_factory=list)


class ScenarioComparisonItem(BaseModel):
    metric_name: str
    unit: str
    traditional_manual: float
    ai_assisted: float
    ai_dynamic_management: float
    best_scenario: str
    pct_improvement: str
    explanation: str


class ScenarioComparisonReport(BaseModel):
    scenarios_evaluated: List[str]
    parameters_used: Dict[str, Any]
    comparison_table: List[ScenarioComparisonItem]
    scenario_analytics: Dict[str, SimulationAnalytics]
    synthesis_summary: str
    disclaimer: str


class SimulationStatusResponse(BaseModel):
    is_running: bool
    is_paused: bool
    is_completed: bool
    current_time: float
    max_duration: float
    scenario: ScenarioType
    active_doctors_count: int
    total_arrivals: int
    waiting_in_queue: int
    ai_assisted_queue: int
    manual_review_queue: int
    technical_review_queue: int = 0
    under_consultation: int
    completed_patients: int
    pending_followup: int
    available_doctors: int
    busy_doctors: int
    real_cv_cases_count: int
    synthetic_cases_count: int
    agents: List[AgentStatusInfo]
    doctors: List[DoctorModel]
    recent_events: List[SimulationEvent]
    active_suggestions: List[OperationalSuggestion]
    analytics: SimulationAnalytics


class BatchAddCVResponse(BaseModel):
    total_submitted: int
    transferred_count: int
    duplicates_skipped: int
    failed_count: int
    patients: List[PatientModel]
