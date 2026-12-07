"""
Unit and integration tests for SimulationEngine in FractureVision ABM.
"""
import pytest
from backend.simulation.models.schemas import SimulationConfig, AddCVCaseRequest
from backend.simulation.models.enums import ScenarioType, CaseSource, WorkflowState
from backend.simulation.engine.simulation_engine import SimulationEngine


def test_simulation_engine_initialization():
    config = SimulationConfig(
        scenario=ScenarioType.AI_ASSISTED,
        num_patients=20,
        num_doctors=3,
        random_seed=123
    )
    engine = SimulationEngine(config)
    assert engine.current_time == 0.0
    assert not engine.is_running
    assert len(engine.doctors) == 3
    assert len(engine.scheduled_arrivals) == 20


def test_simulation_stepping_and_arrivals():
    config = SimulationConfig(
        scenario=ScenarioType.AI_ASSISTED,
        num_patients=15,
        num_doctors=2,
        arrival_rate=15.0,  # fast arrivals
        simulation_duration=120.0,
        random_seed=42
    )
    engine = SimulationEngine(config)
    engine.start()
    assert engine.is_running

    # Step for 30 minutes
    engine.step(30)
    assert engine.current_time == 30.0
    assert len(engine.all_patients) > 0
    # Check that events were generated
    events = engine.event_manager.get_events(limit=50)
    assert len(events) > 0


def test_simulation_run_to_completion():
    config = SimulationConfig(
        scenario=ScenarioType.AI_ASSISTED,
        num_patients=10,
        num_doctors=3,
        simulation_duration=200.0,
        random_seed=99
    )
    engine = SimulationEngine(config)
    engine.run_to_completion()

    assert engine.is_completed
    analytics = engine.get_analytics()
    assert analytics.total_patients_arrived == 10
    assert analytics.total_patients_completed > 0
    assert analytics.doctor_utilization_pct >= 0.0


def test_add_real_cv_case():
    config = SimulationConfig(num_patients=10, num_doctors=2, random_seed=42)
    engine = SimulationEngine(config)

    cv_case = AddCVCaseRequest(
        image_id="img_real_xray_001",
        filename="patient_wrist.png",
        anatomical_region="Hand",
        detection_count=1,
        highest_confidence=0.88,
        average_confidence=0.88,
        inference_time=0.045,
        detections=[{"box_id": 1, "class_name": "fracture", "confidence": 0.88, "box": [50.0, 60.0, 150.0, 160.0]}]
    )

    # Add CV case while stopped
    engine.add_cv_case(cv_case)
    assert len(engine.real_cv_intake_queue) == 1

    # Run simulation
    engine.run_to_completion()
    
    # Real CV case must exist and be clearly marked
    real_patients = [p for p in engine.all_patients if p.case_source == CaseSource.ACTUAL_CV]
    assert len(real_patients) == 1
    assert real_patients[0].case_id == "img_real_xray_001"
    assert real_patients[0].highest_confidence == 0.88


def test_simulation_pause_resume_reset():
    config = SimulationConfig(num_patients=10, num_doctors=2, random_seed=42)
    engine = SimulationEngine(config)
    engine.start()
    engine.step(10)
    assert engine.current_time == 10.0

    engine.pause()
    assert engine.is_paused

    engine.resume()
    assert not engine.is_paused

    engine.reset()
    assert engine.current_time == 0.0
    assert not engine.is_running
    assert len(engine.all_patients) == 0
    assert len(engine.event_manager.events) == 0
