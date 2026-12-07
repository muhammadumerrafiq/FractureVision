"""
Simulation Analytics & Performance Metrics Calculator for FractureVision.
Computes real mathematical metrics from actual agent state and simulation events.
"""
from typing import List, Dict, Any, Optional
import numpy as np
from backend.simulation.models.schemas import SimulationAnalytics, SimulationTimeSeriesPoint
from backend.simulation.agents.patient_agent import PatientAgent
from backend.simulation.agents.doctor_agent import DoctorAgent
from backend.simulation.models.enums import RoutingPathway, WorkflowState


class MetricsCalculator:
    @staticmethod
    def calculate_analytics(
        all_patients: List[PatientAgent],
        doctors: List[DoctorAgent],
        current_time: float,
        time_series: List[SimulationTimeSeriesPoint],
        queue_samples: List[int],
        completed_followups: int,
        pending_followups: int
    ) -> SimulationAnalytics:
        """
        Calculates verified simulation analytics with zero-division handling.
        """
        total_arrived = len(all_patients)
        completed_patients = [p for p in all_patients if p.workflow_state == WorkflowState.COMPLETED]
        total_completed = len(completed_patients)

        completion_rate = (total_completed / total_arrived * 100.0) if total_arrived > 0 else 0.0

        # Waiting time (calculated across all patients who have entered queues)
        queued_patients = [p for p in all_patients if p.queue_entry_time is not None]
        wait_times = [p.waiting_time for p in queued_patients]
        avg_wait_time = float(np.mean(wait_times)) if wait_times else 0.0
        max_wait_time = float(np.max(wait_times)) if wait_times else 0.0

        # Total clinic time (completed patients)
        clinic_times = [p.total_clinic_time for p in completed_patients if p.total_clinic_time is not None]
        avg_clinic_time = float(np.mean(clinic_times)) if clinic_times else 0.0

        # Consultation times
        consult_durations = [p.consultation_duration for p in completed_patients if p.consultation_duration > 0]
        avg_consult_time = float(np.mean(consult_durations)) if consult_durations else 0.0

        # Subdivided consultation times
        ai_consult_times = [
            p.consultation_duration for p in completed_patients
            if p.routing_pathway == RoutingPathway.AI_ASSISTED and p.consultation_duration > 0
        ]
        avg_ai_consult_time = float(np.mean(ai_consult_times)) if ai_consult_times else 0.0

        manual_consult_times = [
            p.consultation_duration for p in completed_patients
            if p.routing_pathway == RoutingPathway.MANUAL_REVIEW and p.consultation_duration > 0
        ]
        avg_manual_consult_time = float(np.mean(manual_consult_times)) if manual_consult_times else 0.0

        # Case routing counts
        ai_cases = len([p for p in all_patients if p.routing_pathway == RoutingPathway.AI_ASSISTED])
        manual_cases = len([p for p in all_patients if p.routing_pathway == RoutingPathway.MANUAL_REVIEW])
        technical_cases = len([p for p in all_patients if p.routing_pathway == RoutingPathway.TECHNICAL_REVIEW])
        total_routed = ai_cases + manual_cases + technical_cases
        manual_pct = (manual_cases / total_routed * 100.0) if total_routed > 0 else 0.0

        # Queue length stats
        avg_queue_len = float(np.mean(queue_samples)) if queue_samples else 0.0
        max_queue_len = int(np.max(queue_samples)) if queue_samples else 0

        # Doctor utilization
        # Formula: (Total busy minutes across all doctors) / (Num doctors * elapsed minutes) * 100
        num_docs = len(doctors)
        elapsed = max(1.0, current_time)
        total_busy = sum(d.total_busy_minutes for d in doctors)
        total_possible = num_docs * elapsed
        utilization_pct = min(100.0, (total_busy / total_possible * 100.0)) if total_possible > 0 else 0.0

        unprocessed = total_arrived - total_completed

        return SimulationAnalytics(
            total_patients_arrived=total_arrived,
            total_patients_completed=total_completed,
            completion_rate_pct=round(completion_rate, 1),
            average_waiting_time=round(avg_wait_time, 1),
            max_waiting_time=round(max_wait_time, 1),
            average_time_in_clinic=round(avg_clinic_time, 1),
            average_doctor_consultation_time=round(avg_consult_time, 1),
            average_manual_review_time=round(avg_manual_consult_time, 1),
            average_ai_assisted_review_time=round(avg_ai_consult_time, 1),
            ai_assisted_case_count=ai_cases,
            manual_review_case_count=manual_cases,
            technical_review_case_count=technical_cases,
            manual_review_percentage=round(manual_pct, 1),
            average_queue_length=round(avg_queue_len, 1),
            max_queue_length=max_queue_len,
            doctor_utilization_pct=round(utilization_pct, 1),
            completed_followups=completed_followups,
            pending_followups=pending_followups,
            unprocessed_cases=unprocessed,
            time_series=time_series
        )
