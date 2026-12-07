"""
AI Screening Agent for FractureVision Simulation.
Integrates with YOLOv8s inference pipeline and applies confidence-based routing rules.
"""
from typing import Optional, Dict, Any
from backend.simulation.agents.base_agent import BaseAgent
from backend.simulation.agents.patient_agent import PatientAgent
from backend.simulation.models.enums import (
    AgentRole,
    RoutingPathway,
    EventType,
    ScenarioType,
    CaseSource
)


class AIScreeningAgent(BaseAgent):
    def __init__(self, agent_id: str, event_manager: Any, confidence_threshold: float = 0.23):
        super().__init__(agent_id=agent_id, role=AgentRole.AI_SCREENING, event_manager=event_manager)
        self.confidence_threshold = confidence_threshold
        self.total_screened = 0
        self.high_conf_count = 0
        self.low_conf_count = 0
        self.no_detection_count = 0
        self.invalid_count = 0
        self.status_message = f"Active (Operating threshold: {self.confidence_threshold:.2f})"

    def update_threshold(self, threshold: float):
        self.confidence_threshold = threshold
        self.status_message = f"Active (Operating threshold: {self.confidence_threshold:.2f})"

    def screen_patient(self, patient: PatientAgent, current_time: float, scenario: ScenarioType) -> RoutingPathway:
        """
        Processes X-ray case through AI screening and assigns pathway:
        In Scenario 1 (Traditional Manual): AI screening is omitted; all cases require manual review.
        In Scenario 2 & 3: Evaluates detections against confidence threshold.
        """
        self.total_screened += 1
        self.active_tasks_count += 1
        
        # Emit screening started
        self.emit_event(
            event_type=EventType.AI_ANALYSIS_STARTED,
            timestamp=current_time,
            patient_id=patient.patient_id,
            case_id=patient.case_id,
            target_agent=AgentRole.TRIAGE,
            message=f"AI Screening Agent initiating radiological analysis for Case {patient.case_id} ({patient.region.value}, {patient.case_source.value}).",
            data={
                "region": patient.region.value,
                "case_source": patient.case_source.value,
                "threshold": self.confidence_threshold
            }
        )

        # In Traditional Manual scenario, bypass AI screening
        if scenario == ScenarioType.TRADITIONAL_MANUAL:
            self.active_tasks_count -= 1
            self.status_message = "Operating in Traditional Manual Mode (Bypassing AI classification)"
            self.emit_event(
                event_type=EventType.MANUAL_REVIEW_REQUIRED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.TRIAGE,
                message=f"Traditional Manual Clinic: Case {patient.case_id} routed directly to unassisted manual doctor review.",
                data={"reason": "Scenario 1 Baseline Policy: No AI screening deployed."}
            )
            return RoutingPathway.MANUAL_REVIEW

        # Check for Category 4 (Failed/Invalid Analysis) or Category 5 (Out of scope)
        if patient.category in ["failed_analysis", "out_of_scope"]:
            self.invalid_count += 1
            self.active_tasks_count = max(0, self.active_tasks_count - 1)
            pathway = RoutingPathway.TECHNICAL_REVIEW
            patient.cv_analysis_status = "Technical / Image Review Required"
            self.emit_event(
                event_type=EventType.MANUAL_REVIEW_REQUIRED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.TRIAGE,
                message=(
                    f"AI Screening for Case {patient.case_id}: Image requires technical verification "
                    f"({patient.category_label or 'Invalid/corrupted or out-of-scope'}). Routing to Technical Review."
                ),
                data={
                    "classification": patient.category_label or "Technical Review Required",
                    "pathway": pathway.value
                }
            )
            return pathway

        # Evaluate detection attributes
        det_count = patient.detection_count
        highest_conf = patient.highest_confidence or 0.0

        # Category A: High-Confidence Detection
        if det_count > 0 and highest_conf >= self.confidence_threshold:
            self.high_conf_count += 1
            pathway = RoutingPathway.AI_ASSISTED
            patient.cv_analysis_status = "AI-Assisted Candidate Fracture Detected"
            
            self.emit_event(
                event_type=EventType.AI_ANALYSIS_COMPLETED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.TRIAGE,
                message=(
                    f"AI Screening completed for Case {patient.case_id}: {det_count} fracture candidate(s) localized "
                    f"with peak confidence {highest_conf:.1%} (>= threshold {self.confidence_threshold:.1%})."
                ),
                data={
                    "detection_count": det_count,
                    "highest_confidence": highest_conf,
                    "classification": "High-Confidence Detection",
                    "pathway": pathway.value
                }
            )
            
            self.emit_event(
                event_type=EventType.AI_ASSISTED_CASE,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.TRIAGE,
                message=f"Case {patient.case_id} forwarded along Pathway A: AI-Assisted Clinical Review.",
                data={"pathway": pathway.value}
            )

        # Category B: Low-Confidence Detection
        elif det_count > 0 and highest_conf < self.confidence_threshold:
            self.low_conf_count += 1
            pathway = RoutingPathway.MANUAL_REVIEW
            patient.cv_analysis_status = "Ambiguous / Low Confidence Detection"
            
            self.emit_event(
                event_type=EventType.AI_ANALYSIS_COMPLETED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.TRIAGE,
                message=(
                    f"AI Screening for Case {patient.case_id}: {det_count} candidate(s) found, but peak confidence "
                    f"{highest_conf:.1%} is below threshold {self.confidence_threshold:.1%}. Flagging for manual review."
                ),
                data={
                    "detection_count": det_count,
                    "highest_confidence": highest_conf,
                    "classification": "Low-Confidence Detection",
                    "pathway": pathway.value
                }
            )
            
            self.emit_event(
                event_type=EventType.MANUAL_REVIEW_REQUIRED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.TRIAGE,
                message=f"Case {patient.case_id} routed to Manual Review Queue due to borderline confidence.",
                data={"reason": "Confidence below threshold", "pathway": pathway.value}
            )

        # Category C: No Detection
        else:
            self.no_detection_count += 1
            pathway = RoutingPathway.MANUAL_REVIEW
            patient.cv_analysis_status = "No Detection Above Threshold"
            
            self.emit_event(
                event_type=EventType.AI_ANALYSIS_COMPLETED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.TRIAGE,
                message=(
                    f"AI Screening for Case {patient.case_id}: No fracture candidate identified. "
                    "Routing to doctor manual assessment (negative screen does not exclude fracture)."
                ),
                data={
                    "detection_count": 0,
                    "highest_confidence": None,
                    "classification": "No Detection",
                    "pathway": pathway.value
                }
            )
            
            self.emit_event(
                event_type=EventType.MANUAL_REVIEW_REQUIRED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.TRIAGE,
                message=f"Case {patient.case_id} routed to Doctor Review for unassisted radiological evaluation.",
                data={"reason": "No automated detection (doctor review mandatory)", "pathway": pathway.value}
            )

        self.active_tasks_count = max(0, self.active_tasks_count - 1)
        self.status_message = f"Screened {self.total_screened} cases ({self.high_conf_count} AI-Assisted, {self.low_conf_count + self.no_detection_count} Manual)"
        return pathway

    def step(self, current_time: float, state: Any):
        """AI screening steps are driven by event calls upon patient registration."""
        pass
