"""
Clinic Coordinator Agent for FractureVision Simulation.
Orchestrates patient routing, doctor scheduling, dynamic workload balancing, and bottleneck mitigation.
"""
from typing import List, Optional, Any
from backend.simulation.agents.base_agent import BaseAgent
from backend.simulation.agents.patient_agent import PatientAgent
from backend.simulation.agents.doctor_agent import DoctorAgent
from backend.simulation.models.enums import (
    AgentRole,
    Priority,
    EventType,
    ScenarioType,
    DoctorStatus
)


class ClinicCoordinatorAgent(BaseAgent):
    def __init__(self, agent_id: str, event_manager: Any):
        super().__init__(agent_id=agent_id, role=AgentRole.CLINIC_COORDINATOR, event_manager=event_manager)
        self.total_assignments = 0
        self.rebalancing_events = 0
        self.status_message = "Monitoring clinic queues and doctor utilization"

    def coordinate(
        self,
        ai_queue: List[PatientAgent],
        manual_queue: List[PatientAgent],
        doctors: List[DoctorAgent],
        current_time: float,
        scenario: ScenarioType,
        ai_assisted_duration: float,
        manual_duration: float
    ):
        """
        Coordinates case movement and doctor assignment for the current simulation minute.
        """
        # Find available doctors
        available_doctors = [d for d in doctors if d.is_available()]
        if not available_doctors:
            self.status_message = f"All {len(doctors)} doctors currently occupied with consultations."
            return

        # Scenario 3: Check for wait-time escalations and workload balance
        if scenario == ScenarioType.AI_DYNAMIC_MANAGEMENT:
            self._apply_dynamic_coordination(ai_queue, manual_queue, current_time)

        # Process assignments while doctors are available and patients are waiting
        while available_doctors and (ai_queue or manual_queue):
            patient = self._select_next_patient(ai_queue, manual_queue, scenario)
            if not patient:
                break

            # Select doctor
            doctor = self._select_doctor(available_doctors, scenario)
            available_doctors.remove(doctor)

            # Assign patient to doctor
            self.total_assignments += 1
            doctor.assign_patient(
                patient=patient,
                current_time=current_time,
                ai_assisted_duration=ai_assisted_duration,
                manual_duration=manual_duration
            )

            self.emit_event(
                event_type=EventType.DOCTOR_ASSIGNED,
                timestamp=current_time,
                patient_id=patient.patient_id,
                case_id=patient.case_id,
                target_agent=AgentRole.DOCTOR,
                message=(
                    f"Coordinator Agent assigned Patient {patient.patient_id} ({patient.routing_pathway.value}, "
                    f"Priority: {patient.priority.value}, Wait: {patient.waiting_time:.1f}m) to {doctor.name} ({doctor.doctor_id})."
                ),
                data={
                    "doctor_id": doctor.doctor_id,
                    "doctor_name": doctor.name,
                    "pathway": patient.routing_pathway.value,
                    "priority": patient.priority.value,
                    "waiting_time": patient.waiting_time
                }
            )

        self.status_message = (
            f"Active: Managed {self.total_assignments} assignments. "
            f"Waiting: {len(ai_queue)} AI-assisted, {len(manual_queue)} manual."
        )

    def _select_next_patient(
        self,
        ai_queue: List[PatientAgent],
        manual_queue: List[PatientAgent],
        scenario: ScenarioType
    ) -> Optional[PatientAgent]:
        """Picks the next eligible patient according to scenario rules."""
        # Scenario 3: If manual review queue is experiencing bottleneck (>= 3 waiting), give it priority
        if scenario == ScenarioType.AI_DYNAMIC_MANAGEMENT and len(manual_queue) >= 3 and len(manual_queue) > len(ai_queue):
            return self._pop_highest_priority(manual_queue)

        # In all scenarios, prioritize HIGH priority patients regardless of queue
        high_ai = [p for p in ai_queue if p.priority == Priority.HIGH]
        high_manual = [p for p in manual_queue if p.priority == Priority.HIGH]

        if high_ai or high_manual:
            # Pick longest waiting high-priority patient
            all_high = high_ai + high_manual
            all_high.sort(key=lambda p: p.queue_entry_time or 0.0)
            chosen = all_high[0]
            if chosen in ai_queue:
                ai_queue.remove(chosen)
            else:
                manual_queue.remove(chosen)
            return chosen

        # If no high-priority patients:
        # In Scenario 1: only manual queue exists
        if scenario == ScenarioType.TRADITIONAL_MANUAL:
            if manual_queue:
                return manual_queue.pop(0)
            return None

        # In Scenario 2 & 3:
        # If both queues have patients, sort by queue entry time (FIFO across both) or balance
        candidates = []
        if ai_queue:
            candidates.append((ai_queue[0], ai_queue))
        if manual_queue:
            candidates.append((manual_queue[0], manual_queue))

        if not candidates:
            return None

        # Pick candidate with earlier queue_entry_time
        candidates.sort(key=lambda item: item[0].queue_entry_time or 0.0)
        chosen_patient, source_queue = candidates[0]
        source_queue.remove(chosen_patient)
        return chosen_patient

    def _pop_highest_priority(self, queue: List[PatientAgent]) -> Optional[PatientAgent]:
        """Removes and returns highest priority patient (with longest wait as tie-breaker)."""
        if not queue:
            return None
        # Sort priority: HIGH (0), NORMAL (1), LOW (2), then arrival/queue entry time
        priority_order = {Priority.HIGH: 0, Priority.NORMAL: 1, Priority.LOW: 2}
        queue.sort(key=lambda p: (priority_order.get(p.priority, 1), p.queue_entry_time or 0.0))
        return queue.pop(0)

    def _select_doctor(self, available_doctors: List[DoctorAgent], scenario: ScenarioType) -> DoctorAgent:
        """Selects an available doctor. In Scenario 3, picks the doctor with lowest current workload."""
        if scenario == ScenarioType.AI_DYNAMIC_MANAGEMENT:
            # Workload balancing: pick doctor with minimum busy minutes / assigned cases
            return min(available_doctors, key=lambda d: (d.total_busy_minutes, d.assigned_cases))
        else:
            # Round-robin / first available
            return available_doctors[0]

    def _apply_dynamic_coordination(
        self,
        ai_queue: List[PatientAgent],
        manual_queue: List[PatientAgent],
        current_time: float
    ):
        """Monitors for queue escalation in Scenario 3."""
        escalation_threshold = 30.0  # minutes waiting
        all_waiting = ai_queue + manual_queue
        for p in all_waiting:
            if p.waiting_time >= escalation_threshold and p.priority != Priority.HIGH:
                p.priority = Priority.HIGH
                self.rebalancing_events += 1
                self.emit_event(
                    event_type=EventType.COORDINATOR_REBALANCING,
                    timestamp=current_time,
                    patient_id=p.patient_id,
                    case_id=p.case_id,
                    target_agent=AgentRole.TRIAGE,
                    message=(
                        f"Dynamic Coordinator Optimization: Escalated Patient {p.patient_id} to HIGH priority "
                        f"after {p.waiting_time:.1f}m wait in {p.routing_pathway.value} queue."
                    ),
                    data={"action": "Priority Escalation", "patient_id": p.patient_id}
                )

    def step(self, current_time: float, state: Any):
        pass
