from fastapi import APIRouter
from backend.abm.models.schemas import ABMRunRequest, ABMRunResponse
from backend.abm.services.abm_service import ABMService

router = APIRouter(prefix="/api/abm", tags=["Multi-Agent Fracture Inspection"])


@router.get("/health")
async def abm_health():
    return {"status": "healthy", "mode": "deterministic-synchronous", "yolo_inference": False}


@router.post("/run", response_model=ABMRunResponse)
async def run_abm(request: ABMRunRequest):
    return ABMService().run(request)
