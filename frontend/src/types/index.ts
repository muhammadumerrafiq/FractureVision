export type Region = 'Hand' | 'Leg';

export type ActiveTab = 'overview' | 'analysis' | 'history' | 'model-info' | 'about';

export type ViewType = 'annotated' | 'original' | 'grayscale' | 'clahe' | 'denoised' | 'canny';

export interface HealthStatus {
  status: string;
  model_loaded: boolean;
  device: string;
  cuda_available: boolean;
}

export interface MetricSubset {
  precision: number;
  recall: number;
  mAP50: number;
  mAP50_95: number;
  F1: number;
  image_sensitivity?: number;
  sensitivity_CI95_low?: number;
  sensitivity_CI95_high?: number;
  image_specificity?: number;
  specificity_CI95_low?: number;
  specificity_CI95_high?: number;
  n_images?: number;
  n_fractured_images?: number;
  n_normal_images?: number;
}

export interface ModelEvaluationData {
  overall: MetricSubset;
  hand: MetricSubset;
  leg: MetricSubset;
  source_label: string;
  source_files: string[];
  operating_conf_threshold: number;
  image_size: number;
}

export interface ModelInfo {
  model_name: string;
  weights_file: string;
  class_names: Record<string, string>;
  classes_count: number;
  supported_regions: string[];
  default_conf: number;
  default_iou: number;
  imgsz: number;
  device: string;
  model_loaded: boolean;
  evaluation: ModelEvaluationData;
  disclaimer: string;
}

export interface DetectionItem {
  box_id: number;
  class_name: string;
  confidence: number;
  box: [number, number, number, number];
  box_int: [number, number, number, number];
}

export interface ImageInfo {
  filename: string;
  width: number;
  height: number;
  channels: number;
  size_bytes: number;
}

export interface ProcessedViews {
  original: string;
  grayscale: string;
  clahe: string;
  denoised: string;
  canny: string;
  annotated: string;
}

export interface ABMStructuredResult {
  image_id: string;
  anatomical_region: string;
  detected_class: string;
  detection_count: number;
  highest_confidence?: number;
  average_confidence?: number;
  inference_time: number;
  detections: DetectionItem[];
}

export interface AnalyzeResponse {
  status: string;
  status_note: string;
  region: Region;
  confidence_threshold: number;
  iou_threshold: number;
  detection_count: number;
  highest_confidence?: number;
  average_confidence?: number;
  inference_time: number;
  image_info: ImageInfo;
  detections: DetectionItem[];
  views: ProcessedViews;
  abm_payload: ABMStructuredResult;
  disclaimer: string;
}

export interface AnalysisHistoryRecord {
  id: string;
  timestamp: string;
  filename: string;
  region: Region;
  detection_count: number;
  highest_confidence?: number;
  inference_time: number;
  status: string;
  result: AnalyzeResponse;
}

