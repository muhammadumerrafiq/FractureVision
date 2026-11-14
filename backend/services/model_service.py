import os
import json
import time
import torch
import pandas as pd
from typing import List, Dict, Any, Tuple, Optional
from ultralytics import YOLO
from PIL import Image
import numpy as np

from backend.schemas.response import DetectionItem, ModelEvaluationData, MetricSubset


class ModelService:
    _instance: Optional["ModelService"] = None

    def __init__(self, model_path: str = "backend/model/best.pt", data_dir: str = "backend/data"):
        self.model_path = model_path
        self.data_dir = data_dir
        self.model: Optional[YOLO] = None
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.default_conf = 0.23
        self.default_iou = 0.6
        self.imgsz = 640
        self.class_names: Dict[str, str] = { "0": "fracture" }
        self.supported_regions = ["Hand", "Leg"]
        self.evaluation_data: Optional[ModelEvaluationData] = None
        self.is_loaded = False

    @classmethod
    def get_instance(cls) -> "ModelService":
        if cls._instance is None:
            cls._instance = ModelService()
            cls._instance.initialize()
        return cls._instance

    def initialize(self):
        """Loads best.pt once and parses evaluation metrics from verified project files."""
        if not os.path.exists(self.model_path):
            raise FileNotFoundError(
                f"Model weights file '{self.model_path}' not found! "
                "Ensure best.pt is copied into the backend/model directory."
            )

        # Load YOLO model
        print(f"[ModelService] Loading model from {self.model_path} onto {self.device}...")
        self.model = YOLO(self.model_path)
        
        # Verify classes
        names = self.model.names
        self.class_names = {str(k): str(v) for k, v in names.items()}
        print(f"[ModelService] Model successfully loaded. Classes ({len(names)}): {self.class_names}")

        # Load run_info & args if present to double check
        run_info_file = os.path.join(self.data_dir, "run_info.json")
        if os.path.exists(run_info_file):
            with open(run_info_file, "r") as f:
                info = json.load(f)
                self.default_conf = float(info.get("operating_conf_threshold", 0.23))
                self.imgsz = int(info.get("image_size", 640))

        # Parse evaluation metrics
        self.evaluation_data = self._load_evaluation_metrics()
        self.is_loaded = True
        print(f"[ModelService] Initialization complete. Default conf={self.default_conf}, IoU={self.default_iou}, imgsz={self.imgsz}")

    def _load_evaluation_metrics(self) -> ModelEvaluationData:
        """Parses real metrics directly from evaluation_metrics.csv and test_evaluation.json."""
        csv_path = os.path.join(self.data_dir, "evaluation_metrics.csv")
        json_path = os.path.join(self.data_dir, "test_evaluation.json")

        subsets_dict: Dict[str, Dict[str, Any]] = {
            "Overall": {},
            "Hand": {},
            "Leg": {}
        }

        # 1. Read test_evaluation.json
        if os.path.exists(json_path):
            with open(json_path, "r") as f:
                json_data = json.load(f)
                for sub in ["Overall", "Hand", "Leg"]:
                    if sub in json_data:
                        subsets_dict[sub]["precision"] = float(json_data[sub].get("precision", 0.0))
                        subsets_dict[sub]["recall"] = float(json_data[sub].get("recall", 0.0))
                        subsets_dict[sub]["mAP50"] = float(json_data[sub].get("mAP50", 0.0))
                        subsets_dict[sub]["mAP50_95"] = float(json_data[sub].get("mAP50-95", 0.0))
                        subsets_dict[sub]["F1"] = float(json_data[sub].get("F1", 0.0))

        # 2. Read evaluation_metrics.csv for sensitivities, specificities, and CIs
        if os.path.exists(csv_path):
            df = pd.read_csv(csv_path)
            test_df = df[df["split"] == "test"]
            for _, row in test_df.iterrows():
                subset = row["subset"]
                metric = str(row["metric"])
                val = float(row["value"])
                if subset in subsets_dict:
                    if metric == "precision":
                        subsets_dict[subset]["precision"] = val
                    elif metric == "recall":
                        subsets_dict[subset]["recall"] = val
                    elif metric == "mAP50":
                        subsets_dict[subset]["mAP50"] = val
                    elif metric == "mAP50-95":
                        subsets_dict[subset]["mAP50_95"] = val
                    elif metric == "F1":
                        subsets_dict[subset]["F1"] = val
                    elif metric == "op@0.23:image_sensitivity":
                        subsets_dict[subset]["image_sensitivity"] = val
                    elif metric == "op@0.23:sensitivity_CI95_low":
                        subsets_dict[subset]["sensitivity_CI95_low"] = val
                    elif metric == "op@0.23:sensitivity_CI95_high":
                        subsets_dict[subset]["sensitivity_CI95_high"] = val
                    elif metric == "op@0.23:image_specificity":
                        subsets_dict[subset]["image_specificity"] = val
                    elif metric == "op@0.23:specificity_CI95_low":
                        subsets_dict[subset]["specificity_CI95_low"] = val
                    elif metric == "op@0.23:specificity_CI95_high":
                        subsets_dict[subset]["specificity_CI95_high"] = val
                    elif metric == "op@0.23:n_images":
                        subsets_dict[subset]["n_images"] = val
                    elif metric == "op@0.23:n_fractured_images":
                        subsets_dict[subset]["n_fractured_images"] = val
                    elif metric == "op@0.23:n_normal_images":
                        subsets_dict[subset]["n_normal_images"] = val

        return ModelEvaluationData(
            overall=MetricSubset(**subsets_dict["Overall"]),
            hand=MetricSubset(**subsets_dict["Hand"]),
            leg=MetricSubset(**subsets_dict["Leg"]),
            source_label="Held-out test set, Run 1 (640 px), threshold 0.23",
            source_files=["evaluation_metrics.csv", "test_evaluation.json"],
            operating_conf_threshold=self.default_conf,
            image_size=self.imgsz
        )

    def predict(
        self,
        pil_or_bgr_image,
        conf: float = 0.23,
        iou: float = 0.6
    ) -> Tuple[List[DetectionItem], float]:
        """
        Runs YOLO inference on the original image (with EXIF orientation preserved).
        Never modifies the original image.
        Returns:
            detections: List of DetectionItem
            inference_time_seconds: float
        """
        if self.model is None:
            raise RuntimeError("YOLO model is not initialized.")

        t0 = time.perf_counter()
        results = self.model.predict(
            source=pil_or_bgr_image,
            conf=conf,
            iou=iou,
            imgsz=self.imgsz,
            device=self.device,
            verbose=False
        )
        inference_time = time.perf_counter() - t0

        detections: List[DetectionItem] = []
        if len(results) > 0 and results[0].boxes is not None:
            boxes = results[0].boxes
            for idx, box in enumerate(boxes):
                xyxy = box.xyxy[0].tolist()  # [x1, y1, x2, y2]
                confidence = float(box.conf[0].item())
                cls_id = int(box.cls[0].item())
                class_name = self.class_names.get(str(cls_id), "fracture")

                x1, y1, x2, y2 = xyxy
                box_int = [int(round(x1)), int(round(y1)), int(round(x2)), int(round(y2))]

                detections.append(
                    DetectionItem(
                        box_id=idx + 1,
                        class_name=class_name,
                        confidence=confidence,
                        box=[round(c, 2) for c in xyxy],
                        box_int=box_int
                    )
                )

        return detections, round(inference_time, 4)

