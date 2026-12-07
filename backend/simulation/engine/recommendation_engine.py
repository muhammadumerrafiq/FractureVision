"""
Recommendation Engine for FractureVision Multi-Agent Simulation.
Generates dynamic, rule-based operational insights and hospital workflow suggestions.
Never presents operational suggestions as clinical medical advice.
"""
from typing import List, Dict, Optional, Any
import numpy as np
from backend.simulation.models.enums import AgentRole, ScenarioType, DoctorStatus
from backend.simulation.models.schemas import OperationalSuggestion


class RecommendationEngine:
    def __init__(self):
        self.suggestions: Dict[str, OperationalSuggestion] = {}

    def evaluate(
        self,
        current_time: float,
        manual_queue_len: int,
        ai_queue_len: int,
        doctors: List[Any],
        ai_screened_total: int,
        manual_routed_total: int,
        avg_wait_time: float,
        pending_followups: int,
        scenario: ScenarioType
    ) -> List[OperationalSuggestion]:
        """
        Evaluates simulation state metrics and activates or resolves suggestions.
        """
        # Rule 1: Manual Review Bottleneck
        rec_id = "rec_manual_bottleneck"
        if manual_queue_len >= 4:
            self._activate_suggestion(
                rec_id=rec_id,
                current_time=current_time,
                title="Manual Review Bottleneck Detected",
                description="The unassisted manual review queue is accumulating patients faster than review capacity.",
                responsible_agent=AgentRole.CLINIC_COORDINATOR,
                triggering_condition=f"Manual review queue length ({manual_queue_len}) >= 4 patients",
                current_observed_metric=f"Manual Queue: {manual_queue_len} patients waiting",
                suggested_action="Consider temporarily dedicating an additional doctor to manual radiograph evaluation or enabling dynamic coordinator rebalancing."
            )
        elif rec_id in self.suggestions and self.suggestions[rec_id].status == "Active":
            if manual_queue_len <= 1:
                self._resolve_suggestion(rec_id, current_time)

        # Rule 2: Uneven Doctor Workload
        rec_id = "rec_workload_imbalance"
        if len(doctors) >= 2:
            busy_times = [d.total_busy_minutes for d in doctors]
            max_busy = max(busy_times)
            min_busy = min(busy_times)
            b_diff = max_busy - min_busy
            
            # If difference between highest and lowest workload doctor exceeds 25 minutes
            if b_diff >= 25.0 and max_busy >= 30.0:
                highest_doc = max(doctors, key=lambda d: d.total_busy_minutes)
                lowest_doc = min(doctors, key=lambda d: d.total_busy_minutes)
                self._activate_suggestion(
                    rec_id=rec_id,
                    current_time=current_time,
                    title="Uneven Doctor Workload Distribution",
                    description=(
                        f"{highest_doc.name} ({highest_doc.doctor_id}) has handled {highest_doc.total_busy_minutes:.0f}m of consultations, "
                        f"compared to {lowest_doc.name} ({lowest_doc.doctor_id}) at {lowest_doc.total_busy_minutes:.0f}m."
                    ),
                    responsible_agent=AgentRole.CLINIC_COORDINATOR,
                    triggering_condition=f"Workload variance between doctors exceeds {b_diff:.0f} minutes",
                    current_observed_metric=f"Max: {max_busy:.0f}m vs Min: {min_busy:.0f}m (Δ {b_diff:.0f}m)",
                    suggested_action="Redistribute upcoming arrivals to doctors with lower cumulative workload (enabled automatically in Scenario 3)."
                )
            elif rec_id in self.suggestions and self.suggestions[rec_id].status == "Active":
                if b_diff < 15.0:
                    self._resolve_suggestion(rec_id, current_time)

        # Rule 3: Elevated Patient Waiting Time
        rec_id = "rec_high_wait_time"
        wait_target = 25.0  # target minutes
        if avg_wait_time > wait_target and (ai_queue_len + manual_queue_len) > 0:
            self._activate_suggestion(
                rec_id=rec_id,
                current_time=current_time,
                title="Patient Waiting Time Exceeds Clinical Target",
                description=f"Average waiting time ({avg_wait_time:.1f}m) exceeds the clinical service target of {wait_target:.0f}m.",
                responsible_agent=AgentRole.TRIAGE,
                triggering_condition=f"Observed average waiting time ({avg_wait_time:.1f}m) > {wait_target:.0f}m",
                current_observed_metric=f"Mean Waiting Time: {avg_wait_time:.1f} minutes",
                suggested_action="Increase doctor staffing or evaluate whether AI screening throughput can be expanded to reduce review times."
            )
        elif rec_id in self.suggestions and self.suggestions[rec_id].status == "Active":
            if avg_wait_time <= wait_target * 0.8:
                self._resolve_suggestion(rec_id, current_time)

        # Rule 4: High Manual Review Routing Proportion
        rec_id = "rec_high_manual_rate"
        if ai_screened_total >= 10:
            manual_ratio = manual_routed_total / ai_screened_total
            if manual_ratio >= 0.70:
                self._activate_suggestion(
                    rec_id=rec_id,
                    current_time=current_time,
                    title="High Manual Review Route Demand",
                    description=(
                        f"Over {manual_ratio:.0%} of screened cases are routing to manual review due to low confidence or absence of detection. "
                        "This limits the operational throughput benefit of AI assistance."
                    ),
                    responsible_agent=AgentRole.AI_SCREENING,
                    triggering_condition=f"Manual review proportion ({manual_ratio:.1%}) >= 70% of screened cases",
                    current_observed_metric=f"Manual Routing Rate: {manual_ratio:.1%}",
                    suggested_action="Assess whether the current AI operating confidence threshold is calibrated appropriately for the patient population."
                )
            elif rec_id in self.suggestions and self.suggestions[rec_id].status == "Active":
                if manual_ratio < 0.50:
                    self._resolve_suggestion(rec_id, current_time)

        # Rule 5: Idle Doctor Capacity with Waiting Patients
        rec_id = "rec_idle_resources"
        idle_doctors = [d for d in doctors if d.status == DoctorStatus.AVAILABLE]
        total_waiting = ai_queue_len + manual_queue_len
        if idle_doctors and total_waiting > 0:
            self._activate_suggestion(
                rec_id=rec_id,
                current_time=current_time,
                title="Unutilized Doctor Capacity",
                description=f"{len(idle_doctors)} doctor(s) are available while {total_waiting} patient(s) await review.",
                responsible_agent=AgentRole.CLINIC_COORDINATOR,
                triggering_condition=f"{len(idle_doctors)} idle doctors with {total_waiting} waiting patients",
                current_observed_metric=f"Idle Doctors: {len(idle_doctors)}, Queue: {total_waiting}",
                suggested_action="Trigger coordinator queue intake to pair idle doctors with queued patients immediately."
            )
        elif rec_id in self.suggestions and self.suggestions[rec_id].status == "Active":
            if not idle_doctors or total_waiting == 0:
                self._resolve_suggestion(rec_id, current_time)

        # Rule 6: Follow-up Queue Accumulation
        rec_id = "rec_followup_backlog"
        if pending_followups >= 5:
            self._activate_suggestion(
                rec_id=rec_id,
                current_time=current_time,
                title="Post-Consultation Follow-up Backlog",
                description=f"{pending_followups} completed consultations are currently pending follow-up scheduling.",
                responsible_agent=AgentRole.FOLLOWUP,
                triggering_condition=f"Pending follow-up count ({pending_followups}) >= 5",
                current_observed_metric=f"Pending Follow-ups: {pending_followups}",
                suggested_action="Allocate additional administrative capacity to finalize follow-up appointments and discharge records."
            )
        elif rec_id in self.suggestions and self.suggestions[rec_id].status == "Active":
            if pending_followups <= 1:
                self._resolve_suggestion(rec_id, current_time)

        return list(self.suggestions.values())

    def _activate_suggestion(
        self,
        rec_id: str,
        current_time: float,
        title: str,
        description: str,
        responsible_agent: AgentRole,
        triggering_condition: str,
        current_observed_metric: str,
        suggested_action: str
    ):
        if rec_id not in self.suggestions or self.suggestions[rec_id].status == "Resolved":
            self.suggestions[rec_id] = OperationalSuggestion(
                id=rec_id,
                title=title,
                description=description,
                responsible_agent=responsible_agent,
                triggering_condition=triggering_condition,
                current_observed_metric=current_observed_metric,
                suggested_action=suggested_action,
                status="Active",
                generated_at_time=current_time
            )
        else:
            # Update metrics on active suggestion
            sug = self.suggestions[rec_id]
            sug.current_observed_metric = current_observed_metric

    def _resolve_suggestion(self, rec_id: str, current_time: float):
        if rec_id in self.suggestions:
            self.suggestions[rec_id].status = "Resolved"
            self.suggestions[rec_id].resolved_at_time = current_time

    def clear(self):
        self.suggestions.clear()
