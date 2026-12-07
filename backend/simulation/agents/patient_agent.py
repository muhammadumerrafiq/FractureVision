"""
Patient Agent for FractureVision Simulation.
"""
from typing import Optional, List, Dict, Any
from backend.simulation.agents.base_agent import BaseAgent
from backend.simulation.models.enums import (
    AgentRole,
    WorkflowState,
    Priority,
    CaseSource,
    AnatomicalRegion,
    RoutingPathway,
    EventType
)
from backend.simulation.models.schemas import PatientModel, DetectionBox


class PatientAgent(BaseAgent):
    def __init__(
        self,
        patient_id: str,
        case_id: str,
        arrival_time: float,
        region: AnatomicalRegion,
        case_source: CaseSource,
        event_manager: Any,
        urgency_score: float = 0.5,
        detection_count: int = 0,
        highest_confidence: Optional[float] = None,
        average_confidence: Optional[float] = None,
        detections: Optional[List[DetectionBox]] = None,
        xray_submitted: bool = True,
        original_image: Optional[str] = None,
        annotated_image: Optional[str] = None,
        category: Optional[str] = None,
        category_label: Optional[str] = None,
        procedure_next_step: Optional[str] = None
    ):
        super().__init__(agent_id=patient_id, role=AgentRole.PATIENT, event_manager=event_manager)
        self.patient_id = patient_id
        self.case_id = case_id
        self.arrival_time = arrival_time
        self.region = region
        self.case_source = case_source
        self.urgency_score = urgency_score
        
        # Radiograph information
        self.xray_submitted = xray_submitted
        self.cv_analysis_status = "Analyzed" if case_source == CaseSource.ACTUAL_CV else "Ready"
        self.detection_count = detection_count
        self.highest_confidence = highest_confidence
        self.average_confidence = average_confidence
        self.detections = detections or []
        self.original_image = original_image
        self.annotated_image = annotated_image
        self.category = category
        self.category_label = category_label
        self.procedure_next_step = procedure_next_step
        
        # State tracking
        self.workflow_state = WorkflowState.ARRIVING
        self.priority = Priority.NORMAL
        self.routing_pathway: Optional[RoutingPathway] = None
        self.assigned_doctor_id: Optional[str] = None
        
        # Timestamps
        self.registration_time: Optional[float] = None
        self.queue_entry_time: Optional[float] = None
        self.waiting_time: float = 0.0
        self.consultation_start_time: Optional[float] = None
        self.consultation_duration: float = 0.0
        self.consultation_end_time: Optional[float] = None
        self.completion_time: Optional[float] = None
        self.total_clinic_time: Optional[float] = None
        
        # Clinical & Follow-up
        self.clinical_decision: Optional[str] = None
        self.followup_required: bool = False
        self.followup_notes: Optional[str] = None
        self.status_message = "Patient approaching clinic"

    def register(self, current_time: float):
        """Register patient at intake desk."""
        self.workflow_state = WorkflowState.REGISTERED
        self.registration_time = current_time
        self.status_message = f"Registered at minute {current_time:.1f}"
        self.emit_event(
            event_type=EventType.PATIENT_REGISTERED,
            timestamp=current_time,
            patient_id=self.patient_id,
            case_id=self.case_id,
            target_agent=AgentRole.AI_SCREENING,
            message=f"Patient {self.patient_id} ({self.region.value}) completed registration and submitted radiograph.",
            data={"region": self.region.value, "case_source": self.case_source.value}
        )

    def submit_xray(self, current_time: float):
        """Submit X-ray image for screening."""
        self.workflow_state = WorkflowState.AWAITING_SCREENING
        self.status_message = "X-ray submitted, waiting for AI screening"
        self.emit_event(
            event_type=EventType.XRAY_SUBMITTED,
            timestamp=current_time,
            patient_id=self.patient_id,
            case_id=self.case_id,
            target_agent=AgentRole.AI_SCREENING,
            message=f"X-ray radiograph case {self.case_id} submitted for AI screening ({self.case_source.value}).",
            data={
                "case_source": self.case_source.value,
                "region": self.region.value,
                "detection_count": self.detection_count,
                "highest_confidence": self.highest_confidence
            }
        )

    def enter_queue(self, pathway: RoutingPathway, priority: Priority, current_time: float):
        """Enter designated consultation queue."""
        self.routing_pathway = pathway
        self.priority = priority
        self.queue_entry_time = current_time
        
        if pathway == RoutingPathway.AI_ASSISTED:
            self.workflow_state = WorkflowState.AWAITING_AI_ASSISTED_REVIEW
            self.status_message = f"In AI-Assisted Review Queue (Priority: {priority.value})"
        elif pathway == RoutingPathway.TECHNICAL_REVIEW:
            self.workflow_state = WorkflowState.AWAITING_TECHNICAL_REVIEW
            self.status_message = f"In Technical Image Review Queue (Priority: {priority.value})"
        else:
            self.workflow_state = WorkflowState.AWAITING_MANUAL_REVIEW
            self.status_message = f"In Manual Review Queue (Priority: {priority.value})"

    def update_wait_time(self, current_time: float):
        """Update waiting duration while in queue."""
        if self.queue_entry_time is not None and self.consultation_start_time is None:
            self.waiting_time = max(0.0, current_time - self.queue_entry_time)

    def start_consultation(self, doctor_id: str, current_time: float):
        """Consultation begins with assigned doctor."""
        self.assigned_doctor_id = doctor_id
        self.consultation_start_time = current_time
        if self.queue_entry_time is not None:
            self.waiting_time = max(0.0, current_time - self.queue_entry_time)
        self.workflow_state = WorkflowState.UNDER_CONSULTATION
        self.status_message = f"In consultation with Doctor {doctor_id}"

    def complete_consultation(
        self,
        current_time: float,
        clinical_decision: str,
        followup_required: bool,
        consultation_duration: float
    ):
        """Doctor completes consultation and records outcome."""
        self.consultation_end_time = current_time
        self.consultation_duration = consultation_duration
        self.clinical_decision = clinical_decision
        self.followup_required = followup_required
        
        if followup_required:
            self.workflow_state = WorkflowState.AWAITING_FOLLOWUP
            self.status_message = "Awaiting post-consultation follow-up scheduling"
        else:
            self.finish_workflow(current_time)

    def finish_workflow(self, current_time: float):
        """Final discharge/completion of orthopedic workflow."""
        self.workflow_state = WorkflowState.COMPLETED
        self.completion_time = current_time
        self.total_clinic_time = max(0.0, current_time - self.arrival_time)
        self.status_message = f"Case completed (Total clinic time: {self.total_clinic_time:.1f}m)"

    def step(self, current_time: float, state: Any):
        """Patient step: update wait time if waiting."""
        if self.workflow_state in [
            WorkflowState.AWAITING_AI_ASSISTED_REVIEW,
            WorkflowState.AWAITING_MANUAL_REVIEW,
            WorkflowState.AWAITING_TECHNICAL_REVIEW
        ]:
            self.update_wait_time(current_time)

    def to_model(self) -> PatientModel:
        """Serializes agent to Pydantic PatientModel."""
        return PatientModel(
            patient_id=self.patient_id,
            case_id=self.case_id,
            arrival_time=self.arrival_time,
            region=self.region,
            case_source=self.case_source,
            xray_submitted=self.xray_submitted,
            cv_analysis_status=self.cv_analysis_status,
            detection_count=self.detection_count,
            highest_confidence=self.highest_confidence,
            average_confidence=self.average_confidence,
            detections=self.detections,
            original_image=self.original_image,
            annotated_image=self.annotated_image,
            category=self.category,
            category_label=self.category_label,
            procedure_next_step=self.procedure_next_step,
            urgency_score=self.urgency_score,
            priority=self.priority,
            routing_pathway=self.routing_pathway,
            workflow_state=self.workflow_state,
            registration_time=self.registration_time,
            queue_entry_time=self.queue_entry_time,
            waiting_time=round(self.waiting_time, 1),
            consultation_start_time=self.consultation_start_time,
            consultation_duration=round(self.consultation_duration, 1),
            consultation_end_time=self.consultation_end_time,
            completion_time=self.completion_time,
            total_clinic_time=round(self.total_clinic_time, 1) if self.total_clinic_time is not None else None,
            assigned_doctor_id=self.assigned_doctor_id,
            clinical_decision=self.clinical_decision,
            followup_required=self.followup_required,
            followup_notes=self.followup_notes,
            notes=self.status_message
        )
