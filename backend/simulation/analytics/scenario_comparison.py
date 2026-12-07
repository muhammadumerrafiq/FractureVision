"""
Scenario Comparison Analytics for FractureVision Research Evaluation.
Compares Traditional Manual, AI-Assisted, and AI-Assisted + Dynamic Management scenarios.
"""
from typing import Dict, Any, List
from backend.simulation.models.schemas import (
    SimulationAnalytics,
    ScenarioComparisonItem,
    ScenarioComparisonReport
)


class ScenarioComparator:
    @staticmethod
    def compare(
        traditional: SimulationAnalytics,
        ai_assisted: SimulationAnalytics,
        ai_dynamic: SimulationAnalytics,
        parameters: Dict[str, Any]
    ) -> ScenarioComparisonReport:
        """
        Builds a comprehensive comparison matrix between the 3 clinical workflow scenarios.
        """
        items: List[ScenarioComparisonItem] = []

        # 1. Average Waiting Time
        trad_val = traditional.average_waiting_time
        ai_val = ai_assisted.average_waiting_time
        dyn_val = ai_dynamic.average_waiting_time
        best_val = min(trad_val, ai_val, dyn_val)
        best_name = "AI-Assisted + Dynamic Management" if best_val == dyn_val else ("AI-Assisted" if best_val == ai_val else "Traditional Manual")
        diff_pct = f"{((trad_val - best_val) / trad_val * 100):.1f}% reduction" if trad_val > 0 else "N/A"
        
        items.append(ScenarioComparisonItem(
            metric_name="Average Patient Waiting Time",
            unit="minutes",
            traditional_manual=trad_val,
            ai_assisted=ai_val,
            ai_dynamic_management=dyn_val,
            best_scenario=best_name,
            pct_improvement=diff_pct,
            explanation="AI screening accelerates consultation for confident detections; dynamic priority allocation further prevents queue stagnation."
        ))

        # 2. Average Total Clinic Time
        trad_val = traditional.average_time_in_clinic
        ai_val = ai_assisted.average_time_in_clinic
        dyn_val = ai_dynamic.average_time_in_clinic
        best_val = min(trad_val, ai_val, dyn_val)
        best_name = "AI-Assisted + Dynamic Management" if best_val == dyn_val else ("AI-Assisted" if best_val == ai_val else "Traditional Manual")
        diff_pct = f"{((trad_val - best_val) / trad_val * 100):.1f}% reduction" if trad_val > 0 else "N/A"

        items.append(ScenarioComparisonItem(
            metric_name="Average Total Time in Clinic",
            unit="minutes",
            traditional_manual=trad_val,
            ai_assisted=ai_val,
            ai_dynamic_management=dyn_val,
            best_scenario=best_name,
            pct_improvement=diff_pct,
            explanation="Total patient door-to-discharge turnaround time reflects faster AI-assisted reviews and proactive doctor scheduling."
        ))

        # 3. Doctor Utilization
        trad_val = traditional.doctor_utilization_pct
        ai_val = ai_assisted.doctor_utilization_pct
        dyn_val = ai_dynamic.doctor_utilization_pct
        # For utilization, balance is key; dynamic management typically sustains high, balanced efficiency
        best_val = max(trad_val, ai_val, dyn_val)
        best_name = "AI-Assisted + Dynamic Management" if best_val == dyn_val else ("AI-Assisted" if best_val == ai_val else "Traditional Manual")

        items.append(ScenarioComparisonItem(
            metric_name="Doctor Resource Utilization",
            unit="%",
            traditional_manual=trad_val,
            ai_assisted=ai_val,
            ai_dynamic_management=dyn_val,
            best_scenario=best_name,
            pct_improvement=f"{dyn_val - trad_val:+.1f}% vs baseline",
            explanation="Dynamic management actively prevents doctor idling by distributing upcoming cases and prioritizing backed-up queues."
        ))

        # 4. Maximum Queue Length
        trad_val = float(traditional.max_queue_length)
        ai_val = float(ai_assisted.max_queue_length)
        dyn_val = float(ai_dynamic.max_queue_length)
        best_val = min(trad_val, ai_val, dyn_val)
        best_name = "AI-Assisted + Dynamic Management" if best_val == dyn_val else ("AI-Assisted" if best_val == ai_val else "Traditional Manual")
        diff_pct = f"{int(trad_val - best_val)} fewer patients" if trad_val >= best_val else "0"

        items.append(ScenarioComparisonItem(
            metric_name="Peak Queue Congestion",
            unit="patients",
            traditional_manual=trad_val,
            ai_assisted=ai_val,
            ai_dynamic_management=dyn_val,
            best_scenario=best_name,
            pct_improvement=diff_pct,
            explanation="Peak bottleneck size in waiting areas is dampened when AI-assisted cases clear faster and coordinator reallocates doctors."
        ))

        # 5. Completed Patients (Throughput)
        trad_val = float(traditional.total_patients_completed)
        ai_val = float(ai_assisted.total_patients_completed)
        dyn_val = float(ai_dynamic.total_patients_completed)
        best_val = max(trad_val, ai_val, dyn_val)
        best_name = "AI-Assisted + Dynamic Management" if best_val == dyn_val else ("AI-Assisted" if best_val == ai_val else "Traditional Manual")
        diff_pct = f"+{int(best_val - trad_val)} patients (+{((best_val - trad_val) / trad_val * 100):.1f}%)" if trad_val > 0 else "N/A"

        items.append(ScenarioComparisonItem(
            metric_name="Total Completed Patients (Throughput)",
            unit="patients",
            traditional_manual=trad_val,
            ai_assisted=ai_val,
            ai_dynamic_management=dyn_val,
            best_scenario=best_name,
            pct_improvement=diff_pct,
            explanation="Faster case resolution per patient enables higher total clinic capacity within the same operational time budget."
        ))

        # 6. Manual Review Burden
        trad_val = traditional.manual_review_percentage
        ai_val = ai_assisted.manual_review_percentage
        dyn_val = ai_dynamic.manual_review_percentage

        items.append(ScenarioComparisonItem(
            metric_name="Manual Review Requirement",
            unit="%",
            traditional_manual=trad_val,
            ai_assisted=ai_val,
            ai_dynamic_management=dyn_val,
            best_scenario="AI-Assisted",
            pct_improvement=f"-{trad_val - ai_val:.1f}% manual workload",
            explanation="In Traditional Manual, 100% of cases require unassisted radiograph searching. AI screening reduces this to only borderline or negative cases."
        ))

        summary = (
            "Comparative multi-agent simulation demonstrates that integrating YOLOv8s confidence-based screening "
            "substantially reduces average consultation duration for confident fracture cases. When combined with "
            "Clinic Coordinator dynamic resource allocation (Scenario 3), queue escalation prevention and doctor workload balancing "
            "yield optimal clinic throughput while preserving doctor clinical supervision for all cases."
        )

        disclaimer = (
            "Simulation assumptions: Synthesized patient queues, configurable review durations, and simulated clinical decisions. "
            "Demonstrates theoretical operational workflow mechanics; not real clinical hospital statistics."
        )

        return ScenarioComparisonReport(
            scenarios_evaluated=["Traditional Manual", "AI-Assisted", "AI-Assisted + Dynamic Management"],
            parameters_used=parameters,
            comparison_table=items,
            scenario_analytics={
                "traditional_manual": traditional,
                "ai_assisted": ai_assisted,
                "ai_dynamic_management": ai_dynamic
            },
            synthesis_summary=summary,
            disclaimer=disclaimer
        )
