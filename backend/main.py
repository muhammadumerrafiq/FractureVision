import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.services.model_service import ModelService
from backend.routes.analysis import router as analysis_router
from backend.abm.routes.abm_router import router as abm_router
from backend.simulation.routes.simulation_router import router as simulation_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load YOLO model once
    print("[Backend] Initializing Region-Aware Bone Fracture Detection Model Service...")
    model_service = ModelService.get_instance()
    print(f"[Backend] Model Service ready on device: {model_service.device}")
    yield
    # Shutdown
    print("[Backend] Shutting down Bone Fracture Detection Service...")


app = FastAPI(
    title="Region-Aware Bone Fracture Detection API",
    description="Computer Vision Phase 1 API for academic research prototype using YOLOv8s trained on FracAtlas.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins for local dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(analysis_router)
app.include_router(abm_router)
app.include_router(simulation_router)


@app.get("/")
def root():
    return {
        "service": "Region-Aware Bone Fracture Detection API",
        "phase": "Computer Vision Phase 1",
        "model": "YOLOv8s",
        "dataset": "FracAtlas",
        "status": "online",
        "docs": "/docs",
        "disclaimer": "Academic research prototype. Not clinically validated. Not a medical diagnosis."
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)

