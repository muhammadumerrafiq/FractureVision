"""
Doctor Agent for FractureVision Simulation.
Simulates orthopedic specialist consultation, radiograph assessment, and clinical decision recording.
"""
from typing import Optional, Any
import numpy as np
from backend.simulation.agents.base_agent import BaseAgent
from backend.simulation.agents.patient_agent import PatientAgent
from backend.simulation.models.enums import (
    AgentRole,
    DoctorStatus,
    RoutingPathway,
    EventType,
    ClinicalDecisionOutcome,
    CaseSource
)
from backend.simulation.models.schemas import DoctorModel


class DoctorAgent(BaseAgent):
    def __init__(
        self,
        doctor_id: str,
        name: str,
        event_manager: Any,
        specialty: str = "Orthopedic Specialist",
        rng: Optional[np.random.Generator] = None
    ):
        super().__init__(agent_id=doctor_id, role=AgentRole.DOCTOR, event_manager=event_manager)
        self.doctor_id = doctor_id
        self.name = name
        self.specialty = specialty
        self.rng = rng or np.random.default_rng()
        
        # State
        self.status = DoctorStatus.AVAILABLE
        self.current_patient: Optional[PatientAgent] = None
        self.current_consultation_time_remaining = 0.0
        self.current_consultation_duration = 0.0
        self.current_activity = "Available for patient consultation"
        
        # Performance & Workload
        self.assigned_cases = 0
        self.completed_consultations = 0
        self.manual_reviews_completed = 0
        self.ai_assisted_reviews_completed = 0
        self.total_busy_minutes = 0.0
        self.consultation_durations = []

    @property
    def average_consultation_duration(self) -> float:
        if not self.consultation_durations:
            return 0.0
        return sum(self.consultation_durations) / len(self.consultation_durations)

    def is_available(self) -> bool:
        return self.status == DoctorStatus.AVAILABLE

    def assign_patient(
        self,
        patient: PatientAgent,
        current_time: float,
        ai_assisted_duration: float = 8.0,
        manual_duration: float = 16.0
    ):
        """Assigns patient and starts consultation."""
        self.status = DoctorStatus.BUSY
        self.current_patient = patient
        self.assigned_cases += 1
        self.active_tasks_count = 1
        
        # Determine duration: AI-assisted review is faster because localization is pre-annotated
        if patient.routing_pathway == RoutingPathway.AI_ASSISTED:
            # Normal distribution around ai_assisted_duration (std dev 1.0, min 3.0)
            duration = float(np.clip(self.rng.normal(ai_assisted_duration, 1.2), 3.0, ai_assisted_duration * 2.0))
            self.current_activity = f"Reviewing AI fracture localization for Patient {patient.patient_id}"
        else:
            # Thorough manual search on unassisted radiograph
            duration = float(np.clip(self.rng.normal(manual_duration, 2.5), 6.0, manual_duration * 2.2))
            self.current_activity = f"Performing manual radiological inspection for Patient {patient.patient_id}"

        self.current_consultation_duration = duration
        self.current_consultation_time_remaining = duration
        patient.start_consultation(self.doctor_id, current_time)

        self.emit_event(
            event_type=EventType.CONSULTATION_STARTED,
            timestamp=current_time,
            patient_id=patient.patient_id,
            case_id=patient.case_id,
            target_agent=AgentRole.PATIENT,
            message=(
                f"{self.name} ({self.doctor_id}) commenced {patient.routing_pathway.value} consultation "
                f"for Patient {patient.patient_id} (Estimated duration: {duration:.1f}m)."
            ),
            data={
                "doctor_id": self.doctor_id,
                "doctor_name": self.name,
                "pathway": patient.routing_pathway.value,
                "duration_minutes": round(duration, 1)
            }
        )

    def step(self, current_time: float, state: Any):
        """Advance consultation timer for one simulation minute."""
        if self.status == DoctorStatus.BUSY and self.current_patient is not None:
            self.total_busy_minutes += 1.0
            self.current_consultation_time_remaining -= 1.0

            if self.current_consultation_time_remaining <= 0.0:
                self._finish_consultation(current_time)

    def _finish_consultation(self, current_time: float):
        """Finalizes consultation, generates simulated clinical decision, and releases doctor."""
        patient = self.current_patient
        if not patient:
            return

        # Generate realistic simulated outcome
        decision, followup_needed = self._generate_simulated_decision(patient)

        if patient.routing_pathway == RoutingPathway.AI_ASSISTED:
            self.ai_assisted_reviews_completed += 1
        else:
            self.manual_reviews_completed += 1

        self.completed_consultations += 1
        self.consultation_durations.append(self.current_consultation_duration)

        # Update patient
        patient.complete_consultation(
            current_time=current_time,
            clinical_decision=decision,
            followup_required=followup_needed,
            consultation_duration=self.current_consultation_duration
        )

        self.emit_event(
            event_type=EventType.CONSULTATION_COMPLETED,
            timestamp=current_time,
            patient_id=patient.patient_id,
            case_id=patient.case_id,
            target_agent=AgentRole.FOLLOWUP if followup_needed else AgentRole.PATIENT,
            message=(
                f"{self.name} ({self.doctor_id}) concluded consultation for Patient {patient.patient_id}. "
                f"Simulated Outcome: '{decision}'. Follow-up required: {followup_needed}."
            ),
            data={
                "doctor_id": self.doctor_id,
                "clinical_decision": decision,
                "followup_required": followup_needed,
                "consultation_duration": round(self.current_consultation_duration, 1),
                "is_simulated_decision": True
            }
        )

        if decision == ClinicalDecisionOutcome.ADDITIONAL_IMAGING.value:
            self.emit_event(
                event_type=EventType.ADDITIONAL_ASSESSMENT_REQUIRED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.CLINIC_COORDINATOR,
                message=f"Additional orthogonal radiographic projection ordered for Patient {patient.patient_id}.",
                data={"recommendation": "Secondary view imaging requested"}
            )

        # Reset doctor state
        self.current_patient = None
        self.status = DoctorStatus.AVAILABLE
        self.current_consultation_time_remaining = 0.0
        self.active_tasks_count = 0
        self.current_activity = "Available for patient consultation"

    def _generate_simulated_decision(self, patient: PatientAgent) -> tuple[str, bool]:
        """
        Simulates an orthopedic doctor's professional outcome.
        Clearly labeled as a simulation workflow outcome, NOT actual medical advice.
        """
        if patient.routing_pathway == RoutingPathway.AI_ASSISTED:
            # When AI flagged high confidence candidate:
            # 85% probability doctor accepts/confirms preliminary finding for clinical management
            # 8% probability finding not confirmed, 7% additional imaging
            rand = self.rng.random()
            if rand < 0.85:
                return ClinicalDecisionOutcome.PRELIMINARY_ACCEPTED.value, True
            elif rand < 0.93:
                return ClinicalDecisionOutcome.NOT_CONFIRMED.value, False
            else:
                return ClinicalDecisionOutcome.ADDITIONAL_IMAGING.value, True
        else:
            # Manual review pathway
            if patient.detection_count > 0:
                # Borderline detection was manually reviewed
                rand = self.rng.random()
                if rand < 0.65:
                    return ClinicalDecisionOutcome.PRELIMINARY_ACCEPTED.value, True
                elif rand < 0.85:
                    return ClinicalDecisionOutcome.ADDITIONAL_IMAGING.value, True
                else:
                    return ClinicalDecisionOutcome.NOT_CONFIRMED.value, False
            else:
                # Negative detection case manually verified by doctor
                rand = self.rng.random()
                if rand < 0.20:
                    # Occult/subtle fracture detected on manual review
                    return ClinicalDecisionOutcome.TREATMENT_CONSULT.value, True
                elif rand < 0.80:
                    # Clean radiograph confirmed
                    return ClinicalDecisionOutcome.DISCHARGED_REVIEW.value, False
                else:
                    # Inconclusive, CT or stress view needed
                    return ClinicalDecisionOutcome.ADDITIONAL_IMAGING.value, True

    def to_model(self) -> DoctorModel:
        """Serializes doctor agent to Pydantic DoctorModel."""
        return DoctorModel(
            doctor_id=self.doctor_id,
            name=self.name,
            specialty=self.specialty,
            status=self.status,
            current_patient_id=self.current_patient.patient_id if self.current_patient else None,
            assigned_cases=self.assigned_cases,
            completed_consultations=self.completed_consultations,
            manual_reviews_completed=self.manual_reviews_completed,
            ai_assisted_reviews_completed=self.ai_assisted_reviews_completed,
            total_busy_minutes=round(self.total_busy_minutes, 1),
            average_consultation_duration=round(self.average_consultation_duration, 1),
            current_consultation_time_remaining=round(max(0.0, self.current_consultation_time_remaining), 1),
            current_activity=self.current_activity
        )
