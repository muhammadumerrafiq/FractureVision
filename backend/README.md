# Backend Service: Region-Aware Bone Fracture Detection API

FastAPI backend serving the YOLOv8s bone fracture localization model and OpenCV image processing pipeline.

## Running the Backend
From the root directory:
```bash
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

## Structure
- `main.py`: Application lifespan, CORS configuration, and router registration.
- `model/best.pt`: Ultralytics YOLOv8s model weights.
- `routes/analysis.py`: Endpoints for inference, image processing, and report exports.
- `services/model_service.py`: Singleton model manager with CPU/GPU auto-detection.
- `services/analysis_service.py`: Orchestrates EXIF correction, sanity heuristics, YOLO detection, and OpenCV views.
- `utils/image_utils.py`: Image loading, sanity check, base64 encoding, OpenCV filters, and annotation.
- `utils/report_generator.py`: PDF report generation via ReportLab.

