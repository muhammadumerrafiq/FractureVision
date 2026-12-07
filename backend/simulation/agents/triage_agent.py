"""
Triage Agent for FractureVision Simulation.
Manages patient priority assignment and queue placement.
"""
from typing import Any
from backend.simulation.agents.base_agent import BaseAgent
from backend.simulation.agents.patient_agent import PatientAgent
from backend.simulation.models.enums import (
    AgentRole,
    Priority,
    RoutingPathway,
    EventType,
    ScenarioType
)


class TriageAgent(BaseAgent):
    def __init__(self, agent_id: str, event_manager: Any, priority_policy: str = "Priority-First"):
        super().__init__(agent_id=agent_id, role=AgentRole.TRIAGE, event_manager=event_manager)
        self.priority_policy = priority_policy
        self.total_triaged = 0
        self.high_priority_count = 0
        self.normal_priority_count = 0
        self.low_priority_count = 0
        self.status_message = f"Ready (Policy: {self.priority_policy})"

    def triage_patient(
        self,
        patient: PatientAgent,
        pathway: RoutingPathway,
        current_time: float,
        scenario: ScenarioType
    ) -> Priority:
        """Assigns priority and places patient into designated queue."""
        self.total_triaged += 1
        self.active_tasks_count += 1

        # Priority calculation based on urgency score (or FIFO if configured)
        if self.priority_policy == "FIFO" and scenario == ScenarioType.TRADITIONAL_MANUAL:
            priority = Priority.NORMAL
        else:
            if patient.urgency_score >= 0.75:
                priority = Priority.HIGH
                self.high_priority_count += 1
            elif patient.urgency_score >= 0.35:
                priority = Priority.NORMAL
                self.normal_priority_count += 1
            else:
                priority = Priority.LOW
                self.low_priority_count += 1

        # Patient enters designated queue
        patient.enter_queue(pathway=pathway, priority=priority, current_time=current_time)

        self.emit_event(
            event_type=EventType.CASE_PRIORITIZED,
            timestamp=current_time,
            patient_id=patient.patient_id,
            case_id=patient.case_id,
            target_agent=AgentRole.CLINIC_COORDINATOR,
            message=(
                f"Triage Agent prioritized Patient {patient.patient_id} as [{priority.value} Priority] "
                f"(Urgency Score: {patient.urgency_score:.2f}) -> {pathway.value} Queue."
            ),
            data={
                "priority": priority.value,
                "pathway": pathway.value,
                "urgency_score": patient.urgency_score,
                "queue_entry_time": current_time
            }
        )

        self.active_tasks_count = max(0, self.active_tasks_count - 1)
        self.status_message = f"Triaged {self.total_triaged} patients ({self.high_priority_count} High, {self.normal_priority_count} Normal, {self.low_priority_count} Low)"
        return priority

    def escalate_patient_priority(self, patient: PatientAgent, current_time: float):
        """Escalates overdue patient's priority to HIGH in Scenario 3."""
        if patient.priority != Priority.HIGH:
            old_p = patient.priority.value
            patient.priority = Priority.HIGH
            self.emit_event(
                event_type=EventType.CASE_PRIORITIZED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.CLINIC_COORDINATOR,
                message=(
                    f"Triage Escalation: Patient {patient.patient_id} waiting time ({patient.waiting_time:.1f}m) "
                    f"exceeded escalation threshold. Priority escalated from {old_p} to HIGH."
                ),
                data={
                    "old_priority": old_p,
                    "new_priority": Priority.HIGH.value,
                    "waiting_time": patient.waiting_time
                }
            )

    def step(self, current_time: float, state: Any):
        pass
