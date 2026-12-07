"""
Simulation Service for FractureVision.
Provides singleton state management, execution control, scenario comparison, and export utilities.
"""
from typing import Optional, Dict, Any, List
import copy
import io
import csv
import json
import asyncio

from backend.simulation.engine.simulation_engine import SimulationEngine
from backend.simulation.models.schemas import (
    SimulationConfig,
    SimulationStatusResponse,
    SimulationAnalytics,
    ScenarioComparisonReport,
    AddCVCaseRequest,
    PatientModel,
    BatchAddCVResponse
)
from backend.simulation.models.enums import ScenarioType
from backend.simulation.analytics.scenario_comparison import ScenarioComparator


class SimulationService:
    _instance: Optional["SimulationService"] = None

    def __init__(self):
        self.engine = SimulationEngine()
        self._background_task: Optional[asyncio.Task] = None
        self._lock = asyncio.Lock()

    @classmethod
    def get_instance(cls) -> "SimulationService":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def get_status(self) -> SimulationStatusResponse:
        return self.engine.get_status()

    def get_analytics(self) -> SimulationAnalytics:
        return self.engine.get_analytics()

    def start(self):
        self.engine.start()

    def pause(self):
        self.engine.pause()

    def resume(self):
        self.engine.resume()

    def reset(self, config: Optional[SimulationConfig] = None):
        if self._background_task and not self._background_task.done():
            self._background_task.cancel()
        self.engine.reset(new_config=config)

    def step(self, steps: int = 1) -> SimulationStatusResponse:
        self.engine.step(steps=steps)
        return self.engine.get_status()

    def run_to_completion(self) -> SimulationStatusResponse:
        self.engine.run_to_completion()
        return self.engine.get_status()

    def add_cv_case(self, case_req: AddCVCaseRequest) -> PatientModel:
        return self.engine.add_cv_case(case_req)

    def add_cv_cases_batch(self, case_reqs: List[AddCVCaseRequest]) -> BatchAddCVResponse:
        return self.engine.add_cv_cases_batch(case_reqs)

    def run_scenario_comparison(self, base_config: SimulationConfig) -> ScenarioComparisonReport:
        """
        Runs all three scenarios (Traditional Manual, AI-Assisted, and AI-Assisted + Dynamic Management)
        under fair, identical cohort parameters and seeds.
        """
        results: Dict[str, SimulationAnalytics] = {}

        # 1. Run Traditional Manual
        cfg_1 = base_config.model_copy(update={"scenario": ScenarioType.TRADITIONAL_MANUAL})
        eng_1 = SimulationEngine(cfg_1)
        # Carry over any real CV cases
        eng_1.real_cv_intake_queue = copy.deepcopy(self.engine.real_cv_intake_queue)
        eng_1._initialize_simulation()
        eng_1.run_to_completion()
        results["traditional_manual"] = eng_1.get_analytics()

        # 2. Run AI-Assisted
        cfg_2 = base_config.model_copy(update={"scenario": ScenarioType.AI_ASSISTED})
        eng_2 = SimulationEngine(cfg_2)
        eng_2.real_cv_intake_queue = copy.deepcopy(self.engine.real_cv_intake_queue)
        eng_2._initialize_simulation()
        eng_2.run_to_completion()
        results["ai_assisted"] = eng_2.get_analytics()

        # 3. Run AI-Assisted + Dynamic Management
        cfg_3 = base_config.model_copy(update={"scenario": ScenarioType.AI_DYNAMIC_MANAGEMENT})
        eng_3 = SimulationEngine(cfg_3)
        eng_3.real_cv_intake_queue = copy.deepcopy(self.engine.real_cv_intake_queue)
        eng_3._initialize_simulation()
        eng_3.run_to_completion()
        results["ai_dynamic_management"] = eng_3.get_analytics()

        report = ScenarioComparator.compare(
            traditional=results["traditional_manual"],
            ai_assisted=results["ai_assisted"],
            ai_dynamic=results["ai_dynamic_management"],
            parameters=base_config.model_dump()
        )
        return report

    def export_csv(self) -> io.StringIO:
        """Exports all patient records and operational timings as CSV."""
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "Patient ID",
            "Case ID",
            "Source",
            "Region",
            "Arrival Time (m)",
            "Detection Count",
            "Max Confidence",
            "Pathway",
            "Priority",
            "Assigned Doctor",
            "Wait Time (m)",
            "Consultation Duration (m)",
            "Total Clinic Time (m)",
            "Doctor Decision",
            "Follow-up Required",
            "Final State"
        ])
        for p in self.engine.all_patients:
            writer.writerow([
                p.patient_id,
                p.case_id,
                p.case_source.value,
                p.region.value,
                p.arrival_time,
                p.detection_count,
                f"{p.highest_confidence:.3f}" if p.highest_confidence is not None else "N/A",
                p.routing_pathway.value if p.routing_pathway else "N/A",
                p.priority.value,
                p.assigned_doctor_id or "Unassigned",
                f"{p.waiting_time:.1f}",
                f"{p.consultation_duration:.1f}",
                f"{p.total_clinic_time:.1f}" if p.total_clinic_time is not None else "In Progress",
                p.clinical_decision or "N/A",
                "Yes" if p.followup_required else "No",
                p.workflow_state.value
            ])
        output.seek(0)
        return output

    def export_json(self) -> Dict[str, Any]:
        """Exports complete simulation state, analytics, events, and patients."""
        status = self.engine.get_status()
        patients = [p.to_model().model_dump() for p in self.engine.all_patients]
        events = [e.model_dump() for e in self.engine.event_manager.events]
        return {
            "simulation_status": status.model_dump(),
            "patients": patients,
            "events": events
        }
