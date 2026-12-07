"""
Follow-up Agent for FractureVision Simulation.
Handles post-consultation workflow, scheduling follow-up appointments, and case completion.
"""
from typing import List, Optional, Any
from backend.simulation.agents.base_agent import BaseAgent
from backend.simulation.agents.patient_agent import PatientAgent
from backend.simulation.models.enums import AgentRole, EventType, WorkflowState


class FollowupAgent(BaseAgent):
    def __init__(self, agent_id: str, event_manager: Any, followup_duration: float = 3.0):
        super().__init__(agent_id=agent_id, role=AgentRole.FOLLOWUP, event_manager=event_manager)
        self.followup_duration = followup_duration
        self.pending_followups: List[PatientAgent] = []
        self.completed_followups_count = 0
        self.status_message = "Awaiting post-consultation cases"

    def schedule_followup(self, patient: PatientAgent, current_time: float):
        """Receives patient needing follow-up and queues for administrative processing."""
        self.pending_followups.append(patient)
        self.active_tasks_count = len(self.pending_followups)
        self.status_message = f"Processing {len(self.pending_followups)} pending follow-up appointments"

        # Generate realistic follow-up details
        notes = "Follow-up scheduled in 2 weeks for radiological healing assessment and orthopedic check."
        patient.followup_notes = notes

        self.emit_event(
            event_type=EventType.FOLLOWUP_SCHEDULED,
            timestamp=current_time,
            patient_id=patient.patient_id,
            case_id=patient.case_id,
            target_agent=AgentRole.PATIENT,
            message=(
                f"Follow-up Agent scheduled 2-week follow-up for Patient {patient.patient_id}. "
                f"Doctor Decision: '{patient.clinical_decision}'."
            ),
            data={
                "followup_notes": notes,
                "clinical_decision": patient.clinical_decision
            }
        )

    def step(self, current_time: float, state: Any):
        """Processes pending follow-up cases (simulates 1-2 administrative completions per minute)."""
        if not self.pending_followups:
            self.active_tasks_count = 0
            self.status_message = "Follow-up administrative queue clear"
            return

        # Complete one follow-up per step
        patient = self.pending_followups.pop(0)
        patient.finish_workflow(current_time)
        self.completed_followups_count += 1
        self.active_tasks_count = len(self.pending_followups)

        self.emit_event(
            event_type=EventType.PATIENT_COMPLETED,
            timestamp=current_time,
            patient_id=patient.patient_id,
            case_id=patient.case_id,
            target_agent=AgentRole.PATIENT,
            message=(
                f"Patient {patient.patient_id} workflow completed with follow-up scheduled. "
                f"Total clinic stay: {patient.total_clinic_time:.1f}m."
            ),
            data={
                "total_clinic_time": patient.total_clinic_time,
                "waiting_time": patient.waiting_time,
                "clinical_decision": patient.clinical_decision
            }
        )
