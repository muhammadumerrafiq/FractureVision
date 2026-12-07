"""
FastAPI Routes for FractureVision Multi-Agent Simulation (ABM).
"""
import io
import json
from fastapi import APIRouter, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from typing import Optional, List

from backend.simulation.models.schemas import (
    SimulationConfig,
    SimulationStatusResponse,
    SimulationAnalytics,
    ScenarioComparisonReport,
    AddCVCaseRequest,
    PatientModel,
    SimulationEvent,
    BatchAddCVResponse
)
from backend.simulation.services.simulation_service import SimulationService

router = APIRouter(prefix="/api/simulation", tags=["Orthopedic Workflow Simulation (ABM)"])


@router.get("/status", response_model=SimulationStatusResponse)
async def get_simulation_status():
    """Returns current live simulation state, queues, doctors, events, and KPIs."""
    service = SimulationService.get_instance()
    return service.get_status()


@router.get("/analytics", response_model=SimulationAnalytics)
async def get_simulation_analytics():
    """Returns calculated performance analytics and time-series history."""
    service = SimulationService.get_instance()
    return service.get_analytics()


@router.get("/events", response_model=List[SimulationEvent])
async def get_simulation_events(
    limit: int = Query(default=50, ge=1, le=500),
    since_time: Optional[float] = Query(default=None)
):
    """Retrieves simulation event logs with optional time filter."""
    service = SimulationService.get_instance()
    return service.engine.event_manager.get_events(limit=limit, since_time=since_time)


@router.get("/patients", response_model=List[PatientModel])
async def get_simulation_patients():
    """Returns all patient records with their current queue status and timings."""
    service = SimulationService.get_instance()
    return [p.to_model() for p in service.engine.all_patients]


@router.post("/start", response_model=SimulationStatusResponse)
async def start_simulation():
    """Starts or resumes simulation."""
    service = SimulationService.get_instance()
    service.start()
    return service.get_status()


@router.post("/pause", response_model=SimulationStatusResponse)
async def pause_simulation():
    """Pauses active simulation clock."""
    service = SimulationService.get_instance()
    service.pause()
    return service.get_status()


@router.post("/resume", response_model=SimulationStatusResponse)
async def resume_simulation():
    """Resumes paused simulation."""
    service = SimulationService.get_instance()
    service.resume()
    return service.get_status()


@router.post("/reset", response_model=SimulationStatusResponse)
async def reset_simulation(config: Optional[SimulationConfig] = None):
    """Resets simulation back to time 0.0 with optional parameter configuration."""
    service = SimulationService.get_instance()
    service.reset(config)
    return service.get_status()


@router.post("/step", response_model=SimulationStatusResponse)
async def step_simulation(steps: int = Query(default=1, ge=1, le=120)):
    """Advances simulation clock forward by specified discrete minutes."""
    service = SimulationService.get_instance()
    return service.step(steps=steps)


@router.post("/run", response_model=SimulationStatusResponse)
async def run_simulation_to_completion():
    """Runs current scenario forward until completion."""
    service = SimulationService.get_instance()
    return service.run_to_completion()


@router.post("/compare", response_model=ScenarioComparisonReport)
async def run_scenario_comparison(config: Optional[SimulationConfig] = None):
    """
    Executes all three scenarios (Traditional Manual, AI-Assisted, and AI-Assisted + Dynamic Management)
    on an identical cohort and outputs a rigorous comparative evaluation report.
    """
    service = SimulationService.get_instance()
    effective_config = config or service.engine.config
    try:
        report = service.run_scenario_comparison(effective_config)
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Comparison execution error: {str(e)}")


@router.post("/add-cv-case", response_model=PatientModel)
async def add_cv_case(case_req: AddCVCaseRequest):
    """
    Directly transfers an actual X-ray detection result from Phase 1 CV inference into
    the multi-agent clinic simulation cohort.
    """
    service = SimulationService.get_instance()
    try:
        patient_model = service.add_cv_case(case_req)
        return patient_model
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to add CV case to simulation: {str(e)}")


@router.post("/add-cv-cases-batch", response_model=BatchAddCVResponse)
async def add_cv_cases_batch(case_reqs: List[AddCVCaseRequest]):
    """
    Directly transfers multiple actual X-ray detection results into the simulation cohort
    with duplicate prevention and batch transfer summary.
    """
    service = SimulationService.get_instance()
    try:
        res = service.add_cv_cases_batch(case_reqs)
        return res
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to add batch cases to simulation: {str(e)}")


@router.get("/export/csv")
async def export_simulation_csv():
    """Downloads simulation patient history and timings as a CSV file."""
    service = SimulationService.get_instance()
    csv_stream = service.export_csv()
    filename = f"fracturevision_simulation_results_{int(service.engine.current_time)}m.csv"
    return StreamingResponse(
        csv_stream,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/export/json")
async def export_simulation_json():
    """Downloads complete simulation state, events, and analytics as a JSON file."""
    service = SimulationService.get_instance()
    data = service.export_json()
    json_str = json.dumps(data, indent=2)
    stream = io.BytesIO(json_str.encode("utf-8"))
    filename = f"fracturevision_simulation_state_{int(service.engine.current_time)}m.json"
    return StreamingResponse(
        stream,
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
