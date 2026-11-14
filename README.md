# FractureVision

**Region-Aware Bone Fracture Detection Using Computer Vision**

[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg)](https://fastapi.tiangolo.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6.svg)](https://www.typescriptlang.org/)
[![YOLOv8s](https://img.shields.io/badge/Model-Ultralytics%20YOLOv8s-00FFFF.svg)](https://docs.ultralytics.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Academic & Research Disclaimer

> [!CAUTION]
> **CRITICAL MEDICAL & RESEARCH DISCLAIMER**  
> **FractureVision is an academic research prototype and not a clinically validated diagnostic tool.**  
> It is trained exclusively on the FracAtlas open research dataset and **does NOT constitute a medical device, clinical diagnostic aid, or clinical triage system**. It has not been reviewed, cleared, or approved by the FDA, CE, or any healthcare regulatory body. Never use this software for clinical diagnosis, patient management, triage decisions, or real-world medical care.

---

## 1. Project Introduction

**FractureVision** is a computer vision-based research application designed to detect and localize possible bone fracture regions in X-ray images. It uses a custom-trained YOLO model and supports Hand and Leg X-ray analysis. The application also provides image processing operations such as grayscale conversion, CLAHE enhancement, noise reduction, and Canny edge detection to support visual examination of X-ray images.

Built as an end-to-end full-stack prototype, FractureVision combines a high-performance **FastAPI** Python backend with a modern, responsive, dark-mode **React 19 / TypeScript** user interface. It provides researchers and computer vision practitioners with instant model inference, multi-view radiographic image analysis, interactive bounding-box inspection, and exportable research reports in PDF and JSON formats.

---

## 2. Problem Statement

Musculoskeletal trauma accounts for millions of emergency presentations globally each year. Rapid interpretation of planar radiographs (X-rays) in high-volume emergency and trauma departments poses significant cognitive loads on radiologists and clinicians. Key challenges include:

- **Subtle and Non-Displaced Fractures:** Hairline cracks, avulsion fractures, and non-displaced fissures can be difficult to discern against dense or overlapping cortical bone structures under conventional single-window viewing.
- **Inconsistent Radiographic Quality:** Variations in exposure, contrast, patient positioning, and equipment vendor settings can obscure fine bone trabeculae and fracture margins.
- **Cognitive Fatigue and Triage Bottlenecks:** High patient throughput in trauma centers increases the risk of missed fractures during primary surveys.

There is a compelling need for automated, reproducible computer vision assistance tools that can highlight candidate fracture regions and apply targeted image-enhancement filters while maintaining strict transparency regarding model confidence and sensitivity limits.

---

## 3. Project Objectives

1. **Automated Candidate Region Localization:** Accurately localize potential bone fracture margins using deep learning bounding-box object detection.
2. **Anatomical Specialization:** Focus evaluation specifically on high-frequency trauma subsets—specifically **Hand** and **Leg** musculoskeletal cohorts.
3. **Multi-Perspective Radiologic Inspection:** Equip clinicians and researchers with on-demand OpenCV digital filtering pipelines (Grayscale, CLAHE, Denoising, Canny edges) to evaluate bone cortical contours alongside neural network predictions.
4. **Transparent Model Reporting:** Provide clear confidence metrics, spatial coordinates, latency measurements, and verified empirical benchmark metrics directly within the user interface.
5. **Standardized Payloads for Future Systems:** Structure analysis outputs into normalized schemas, preparing foundational payloads for future integration with Agent-Based Modeling (ABM) patient queue simulations.

---

## 4. Supported Anatomical Regions

FractureVision explicitly supports two primary anatomical trauma categories:

- **Hand Radiographs:** Includes phalanges, metacarpals, carpals, and distal wrist joint regions.
- **Leg Radiographs:** Includes femur, patella, tibia, fibula, and ankle/tarsal segments.

*Note: In the Computer Vision Phase 1 implementation, anatomical region selection is passed as intake metadata. The underlying neural network operates uniformly on musculoskeletal planar radiographs.*

---

## 5. Main Features

- **Automated Bone Fracture Detection:** High-speed inference with bounding-box candidate localization and confidence scores.
- **Strict Input Sanity Verification:**
  - Automated validation of file decodability and MIME formats (`.png`, `.jpg`, `.jpeg`).
  - Dimension check rejecting low-resolution inputs (< 200 px on the shorter side).
  - Photographic color check rejecting non-radiographic color photos (mean HSV saturation > 25) with transparent user feedback.
- **Multi-View Computer Vision Inspection HUD:**
  - Original radiograph with toggleable high-contrast bounding box overlays.
  - Grayscale intensity view.
  - CLAHE (Contrast Limited Adaptive Histogram Equalization) view.
  - Median filter noise reduction view.
  - Canny edge detection view for cortical bone margin examination.
- **Interactive Deep-Zoom Image Viewer:**
  - Smooth zoom from 50% up to 400%.
  - Click-and-drag panning.
  - 1:1 original vs. annotated side-by-side / overlay inspection.
  - Reset and full-screen examination modes.
- **Granular Findings Categorization:**
  - **Positive Finding:** *"Possible Fracture Region Detected"* with total region count, spatial coordinates, and confidence percentiles.
  - **Negative Finding:** *"No Fracture Region Detected by the Model"* accompanied by an honest scientific note that absence of a detection does not establish a fracture-free status.
- **Exportable Research Artifacts:**
  - High-fidelity **PDF Research Report** generated with ReportLab (including patient/metadata headers, annotated radiographs, detection tables, and disclaimer).
  - Complete structured **JSON Export** for programmatic analysis and dataset aggregation.
- **In-Memory Session History:** Local session history allows reviewing previous scans in the current session with zero external database footprint.
- **Verified Benchmark Dashboard:** In-app metrics explorer rendering empirical evaluation data on held-out test sets.

---

## 6. Computer Vision Operations

To complement deep learning inference, FractureVision applies four classical digital image processing filters implemented via **OpenCV**:

| Operation | Implementation | Technical Purpose |
| :--- | :--- | :--- |
| **Grayscale Conversion** | `cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)` | Standardizes photometric channel representation across diverse scanner outputs. |
| **CLAHE Enhancement** | `cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))` | Adaptive histogram equalization that amplifies local contrast in underexposed or overexposed bone tissue while preventing over-amplification of noise. |
| **Noise Reduction** | `cv2.medianBlur(img, 3)` | Non-linear filtering that suppresses radiographic quantum mottle and film grain while preserving sharp cortical bone boundaries. |
| **Canny Edge Detection** | `cv2.Canny(smoothed, threshold1=50, threshold2=150)` | Identifies steep intensity gradients to accentuate trabecular architecture, joint spaces, and disrupted cortical bone contours. |

> [!NOTE]  
> YOLOv8s inference executes **strictly on the original radiograph** with EXIF orientation preserved. The OpenCV enhancement views are generated exclusively for visual inspection and do not alter detection bounding boxes.

---

## 7. YOLO-Based Fracture Detection

FractureVision employs a fine-tuned single-class **Ultralytics YOLOv8s** architecture trained on musculoskeletal radiographs from the FracAtlas dataset.

### Key Architecture & Inference Specifications:
- **Model Backbone:** YOLOv8s (Small) with CSPDarknet feature extractor and Path Aggregation Network (PAN) neck.
- **Trained Weights:** `best.pt` (~21.5 MB).
- **Class Label:** Single-class `fracture` (class index `0`).
- **Input Resolution:** $640 \times 640$ pixels with automatic letterboxing and aspect ratio preservation.
- **Default Operating Confidence Threshold ($\tau$):** `0.23` (selected based on empirical validation curves to balance sensitivity against false positive rates).
- **Non-Maximum Suppression (NMS) IoU Threshold:** `0.60`.
- **Coordinate System:** Predictions are mapped back to original native pixel coordinates $[x_{\min}, y_{\min}, x_{\max}, y_{\max}]$ alongside normalized relative coordinates $[0, 1]$.

### Verified Empirical Performance (Held-out Test Cohort, 640 px, $\tau = 0.23$):

| Anatomical Subset | Test Scans (Total) | Fractured / Normal | Sensitivity (95% CI) | Specificity (95% CI) | Precision | Recall | mAP@50 | mAP@50-95 | F1 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Overall** | 522 | 98 / 424 | **64.3%** [54.4%, 73.1%] | **98.8%** [97.3%, 99.5%] | 50.1% | 41.5% | 41.5% | 15.4% | 45.4% |
| **Hand** | 206 | 58 / 148 | **65.5%** [52.7%, 76.4%] | **98.0%** [94.2%, 99.3%] | 48.4% | 54.3% | 46.2% | 18.1% | 51.2% |
| **Leg** | 316 | 40 / 276 | **62.5%** [47.0%, 75.8%] | **99.3%** [97.4%, 99.8%] | 47.0% | 34.0% | 35.4% | 12.2% | 39.4% |

*Wilson score intervals used for 95% Confidence Intervals.*

---

## 8. Technology Stack

### Backend
- **Language:** Python 3.10+ / 3.14
- **Web Framework:** [FastAPI](https://fastapi.tiangolo.com/) (Asynchronous REST API, Pydantic v2 schemas)
- **Deep Learning Framework:** [PyTorch](https://pytorch.org/) & [Ultralytics YOLOv8](https://docs.ultralytics.com/)
- **Computer Vision:** [OpenCV (opencv-python)](https://opencv.org/) & [Pillow (PIL)](https://python-pillow.org/)
- **Reporting & Data:** [ReportLab](https://www.reportlab.com/) (PDF generation), NumPy, Pandas
- **ASGI Server:** [Uvicorn](https://www.uvicorn.org/)

### Frontend
- **Framework:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Build Tool:** [Vite](https://vite.dev/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) (Dark medical HUD palette)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Data Visualization:** [Recharts](https://recharts.org/)

---

## 9. Project Architecture

```mermaid
flowchart TD
    subgraph Client["Client Browser (React 19 + TypeScript)"]
        UI["User Interface (Dark Medical HUD)"]
        Intake["X-Ray Intake & Region Selector (Hand / Leg)"]
        ImageViewer["Interactive Image Viewer (Zoom / Pan / Views)"]
        MetricsView["Benchmark Dashboard & Metrics"]
        ExportActions["PDF / JSON Export Triggers"]
    end

    subgraph API["Backend API Layer (FastAPI + Uvicorn)"]
        Router["FastAPI Router (/api)"]
        SanityCheck["Input Validation & Sanity Heuristics"]
        Lifespan["Model Singleton Lifespan"]
    end

    subgraph Processing["Processing & Inference Services"]
        OpenCVPipeline["OpenCV Image Processing Service\n(Grayscale, CLAHE, Median Denoise, Canny)"]
        YOLOService["Ultralytics YOLOv8s Model Service\n(best.pt loaded in memory)"]
        ReportService["ReportLab PDF Generator & Exporter"]
    end

    subgraph Outputs["Payload & Visual Artifacts"]
        DetectBoxes["Detection Boxes + Confidences + Latency"]
        CVViews["Base64 Filter Views (CLAHE, Canny, etc.)"]
        ABMScaffold["Future ABM Payload Scaffold"]
    end

    Intake -->|Multipart Form Upload| Router
    Router --> SanityCheck
    SanityCheck -->|Original Clean Image| YOLOService
    SanityCheck -->|Image Stream| OpenCVPipeline
    YOLOService --> DetectBoxes
    OpenCVPipeline --> CVViews
    DetectBoxes --> Router
    CVViews --> Router
    Router -->|JSON Response| UI
    UI --> ImageViewer
    ExportActions -->|Download Request| ReportService
    ReportService -->|PDF Document| UI
```

---

## 10. Folder Structure

```
FractureVision/
├── .env.example                       # Example environment configuration
├── .gitignore                         # Git exclusion rules for clean repository
├── LICENSE                            # MIT License
├── README.md                          # Comprehensive project documentation
├── requirements.txt                   # Root Python dependencies pointer
├── test_xray_negative.png             # Sample negative radiograph for testing
├── test_xray_positive.png             # Sample positive fracture radiograph for testing
│
├── backend/                           # FastAPI Python Backend
│   ├── main.py                        # FastAPI application entrypoint & lifespan
│   ├── requirements.txt               # Backend Python dependency specifications
│   ├── README.md                      # Backend service overview
│   ├── data/                          # Benchmark metadata & evaluation outputs
│   │   ├── args.yaml                  # Model training hyperparameters
│   │   ├── evaluation_metrics.csv     # Verified empirical metrics
│   │   ├── run_info.json              # Model configuration & default thresholds
│   │   └── test_evaluation.json       # Precision, recall, and mAP evaluation
│   ├── model/
│   │   └── best.pt                    # Trained YOLOv8s model weights (~21.5 MB)
│   ├── routes/
│   │   └── analysis.py                # REST API route handlers
│   ├── schemas/
│   │   └── response.py                # Pydantic request/response schemas
│   ├── services/
│   │   ├── analysis_service.py        # Core analysis orchestration
│   │   ├── image_processing.py        # Standalone OpenCV filtering pipeline
│   │   └── model_service.py           # YOLO model singleton & loader
│   └── utils/
│       ├── image_utils.py             # EXIF handling, annotation, Base64 encoding
│       └── report_generator.py        # ReportLab medical research PDF generator
│
├── frontend/                          # React + TypeScript Frontend
│   ├── index.html                     # Frontend HTML entry point
│   ├── package.json                   # Frontend dependencies and npm scripts
│   ├── package-lock.json              # Deterministic npm dependency lock
│   ├── postcss.config.js              # PostCSS configuration
│   ├── tailwind.config.js             # Tailwind CSS theme & HUD configuration
│   ├── tsconfig.json                  # TypeScript compiler options
│   ├── vite.config.ts                 # Vite bundler & reverse proxy config
│   ├── public/                        # Static assets (favicons, icons)
│   └── src/
│       ├── App.tsx                    # Main application component & navigation
│       ├── index.css                  # Global styles & HUD theme rules
│       ├── main.tsx                   # React DOM root render
│       ├── assets/                    # Project logos and UI graphics
│       ├── components/
│       │   ├── AboutPage.tsx          # Project context, dataset, limitations
│       │   ├── CVViewsTabs.tsx        # Multi-view OpenCV filter selector
│       │   ├── DetectionTable.tsx     # Bounding box table with pixel coordinates
│       │   ├── Header.tsx             # Application top bar
│       │   ├── HistoryPage.tsx        # Local session analysis history
│       │   ├── ImageViewer.tsx        # Deep zoom, pan, split-view viewer
│       │   ├── ModelInfoPage.tsx      # Model facts and empirical benchmarks
│       │   ├── OverviewPage.tsx       # System overview & Recharts visualizer
│       │   ├── Sidebar.tsx            # Left navigation sidebar
│       │   └── XRayAnalysisPage.tsx   # Primary radiograph intake & analysis HUD
│       ├── services/
│       │   └── api.ts                 # Typed API client for FastAPI backend
│       └── types/
│           └── index.ts               # Shared TypeScript interface definitions
│
└── fracture_project_outputs/          # Preserved Training & Experimentation Artifacts
    ├── best.pt                        # Original trained weights checkpoint (~21.5 MB)
    ├── data.yaml                      # Training dataset YAML specification
    ├── dataset_cleaning_report.csv    # Dataset preparation log
    ├── dataset_cleaning_summary.csv   # Cleaning summary
    ├── evaluation_metrics.csv         # Raw evaluation metrics table
    ├── run_info.json                  # Run metadata
    ├── split_metadata.csv             # Train/Val/Test cohort splits
    ├── figures/                       # Analytical figures and visualizations
    ├── prediction_examples/           # Visual examples of TP, FP, FN predictions
    └── training_results/              # Training curves, confusion matrices, batch predictions
```

---

## 11. Prerequisites

Before installing FractureVision, verify that your environment meets the following requirements:

- **Operating System:** Windows 10/11, macOS, or Linux.
- **Python:** Version 3.10, 3.11, 3.12, 3.13, or 3.14.
- **Node.js:** Node.js v18.0.0 or later (v20+ LTS recommended).
- **npm:** npm v9.0.0 or later.
- **Hardware:** 
  - Standard multi-core CPU (Intel / AMD / Apple Silicon).
  - Optional NVIDIA CUDA-compatible GPU (automatically detected by PyTorch if available for accelerated inference).
- **Git:** Git 2.30+ installed.

---

## 12. Installation Instructions

Clone the repository to your local machine:

```bash
git clone https://github.com/muhammadumerrafiq/FractureVision.git
cd FractureVision
```

---

## 13. Backend Setup Instructions

1. **Create and activate a Python virtual environment (recommended):**
   ```bash
   # Windows PowerShell
   python -m venv venv
   .\venv\Scripts\Activate.ps1

   # Linux / macOS
   python3 -m venv venv
   source venv/bin/activate
   ```

2. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

---

## 14. Frontend Setup Instructions

1. **Navigate to the frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install Node.js packages:**
   ```bash
   npm install
   ```

3. **Return to project root:**
   ```bash
   cd ..
   ```

---

## 15. Model Weights Setup

The application uses the fine-tuned YOLOv8s weights file `best.pt`:

- **File Size:** ~21.5 MB (22,513,322 bytes).
- **GitHub Storage:** Because `best.pt` is under 50 MB, it is tracked directly in Git version control without requiring external hosting or Git LFS.
- **Location:** The primary model file is stored at:
  ```
  backend/model/best.pt
  ```
- **Preserved Artifact:** An identical backup checkpoint is preserved in `fracture_project_outputs/best.pt`.
- If you ever need to restore the model weights from the original output directory:
  ```bash
  # Windows PowerShell
  Copy-Item "fracture_project_outputs/best.pt" -Destination "backend/model/best.pt"

  # Linux / macOS
  cp fracture_project_outputs/best.pt backend/model/best.pt
  ```

---

## 16. How to Run the Complete Application

To run the complete FractureVision system, launch the backend and frontend in separate terminals:

### Terminal 1: Start Backend API Server
From the project root directory:
```bash
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
- API Base URL: `http://127.0.0.1:8000`
- Interactive Swagger UI: `http://127.0.0.1:8000/docs`
- Interactive ReDoc: `http://127.0.0.1:8000/redoc`

### Terminal 2: Start Frontend Development Server
From the project root directory:
```bash
cd frontend
npm run dev
```
- Web Application URL: `http://localhost:5173`

Open your web browser and navigate to `http://localhost:5173`.

---

## 17. API Endpoints

The FastAPI backend exposes the following REST endpoints under `/api`:

| Method | Endpoint | Request Payload | Response / Function |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | None | API identification, status, and medical disclaimer. |
| `GET` | `/api/health` | None | Returns service health, model load status, and device (`cpu` / `cuda`). |
| `GET` | `/api/model-info` | None | Model architecture, class definitions, operating threshold, and empirical metrics. |
| `POST` | `/api/analyze` | `multipart/form-data`: `file`, `region` (`Hand` \| `Leg`), optional `confidence`, optional `iou` | Primary inference pipeline: decodes radiograph, runs YOLO detection, generates OpenCV views, returns detection boxes, latencies, and ABM payload. |
| `POST` | `/api/process-image` | `multipart/form-data`: `file`, `operation` (`grayscale` \| `clahe` \| `denoise` \| `canny`) | Generates a single OpenCV transformation encoded as a Base64 image. |
| `POST` | `/api/export-report/pdf` | `application/json`: `AnalyzeResponse` object | Compiles a formatted medical research PDF report with embedded radiographs and tables. |
| `POST` | `/api/export-report/json`| `application/json`: `AnalyzeResponse` object | Exports structured analysis JSON for external analysis. |

---

## 18. Example Application Workflow

```mermaid
sequenceDiagram
    autonumber
    actor User as Researcher / User
    participant Frontend as React 19 Frontend
    participant Backend as FastAPI Backend
    participant CV as OpenCV Pipeline
    participant YOLO as YOLOv8s Model

    User->>Frontend: Select Anatomical Region (Hand / Leg)
    User->>Frontend: Upload Radiograph (e.g., test_xray_positive.png)
    User->>Frontend: Click "Analyze X-Ray"
    Frontend->>Backend: POST /api/analyze (Multipart file + metadata)
    Backend->>Backend: Validate format, size (>=200px), saturation (<=25)
    par Parallel Execution
        Backend->>YOLO: Infer on original radiograph (conf=0.23, iou=0.60)
        YOLO-->>Backend: Bounding boxes & confidence scores
    and
        Backend->>CV: Compute Grayscale, CLAHE, Denoise, Canny
        CV-->>Backend: Base64-encoded image views
    end
    Backend-->>Frontend: Structured AnalyzeResponse (Detections, Views, Metrics, ABM scaffold)
    Frontend->>User: Display Findings HUD, Interactive Viewer & Detection Table
    opt Deep Inspection
        User->>Frontend: Zoom, Pan, switch CV views (CLAHE / Canny)
    end
    opt Export Report
        User->>Frontend: Click "Export PDF Report"
        Frontend->>Backend: POST /api/export-report/pdf (Payload)
        Backend-->>Frontend: PDF stream download
        Frontend->>User: Save FractureVision_Research_Report.pdf
    end
```

---

## 19. Current Project Scope & Limitations

FractureVision is deliberately bounded as a **Computer Vision Phase 1 prototype**. Its design reflects transparent scientific rigor:

1. **Single Dataset Origin:** The neural network was trained on the FracAtlas dataset. Multi-center generalizability across varying hospital imaging hardware and protocols has not been clinically validated.
2. **Sensitivity vs. Specificity Trade-Off:** Operating at a high specificity threshold ($\approx 98.8\%$) produces an empirical sensitivity of **64.3%** on the held-out test cohort. This means approximately one-third of fractures—particularly subtle hairline cracks, non-displaced fissures, or micro-avulsions—are not detected.
3. **No Patient Identifiers:** FracAtlas does not include patient-level identifiers. While rigorous perceptual hashing was executed to eliminate near-duplicate images, potential correlated patient anatomy across splits cannot be mathematically excluded.
4. **Anatomical Metadata Handling:** Region selection (Hand vs. Leg) is captured for record-keeping and structured downstream processing. The current model weight detects a single unified `fracture` class.
5. **No Medical Decision Support:** The application does not prescribe treatments, rank clinical urgency, or replace professional radiologist review.

---

## 20. Future Development & Planned ABM Integration

FractureVision is designed with modular architectural separation to support a multi-phase research trajectory:

- **Planned Agent-Based Modeling (ABM) Integration:**  
  *Agent-Based Modeling is planned for a future development phase and is not part of the current implementation.*  
  Future phases will utilize the structured `abm_payload` emitted by the current `/api/analyze` endpoint (containing severity estimation, confidence percentiles, and anatomical classification) to simulate emergency department patient flow, trauma bay queuing, and diagnostic throughput under agent-driven operational constraints.
- **Multi-Class Anatomical Segmentation:** Expanding detection beyond bounding boxes to instance segmentation masks depicting fracture lines and displaced bone fragments.
- **Cross-Institutional Validation:** Training on multi-center radiographic databases (e.g., MURA, VinDr) to evaluate out-of-distribution robustness.
- **Radiologist-in-the-Loop Feedback:** Implementing an interactive annotation review loop for human verification and active learning dataset refinement.

---

## 21. Academic & Research Disclaimer

This project is an academic research demonstration developed strictly for technical evaluation and educational analysis.

```
THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE.
```

---

## License

This project is licensed under the [MIT License](LICENSE).
