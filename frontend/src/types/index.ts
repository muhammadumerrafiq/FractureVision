export type Region = 'Hand' | 'Leg';

export type ActiveTab = 'overview' | 'analysis' | 'abm' | 'simulation' | 'history' | 'model-info' | 'about';

export type ThemeMode = 'light' | 'dark';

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

export interface ABMRunRequest {
  image_id: string;
  filename: string;
  anatomical_region: Region;
  image_width: number;
  image_height: number;
  detection_count: number;
  detections: DetectionItem[];
  highest_confidence?: number;
  average_confidence?: number;
  inference_time: number;
  confidence_threshold: number;
}

export interface ABMAgentStatus {
  agent_id: string;
  agent_name: string;
  status: 'idle' | 'running' | 'completed' | 'error';
  assigned_task: string;
  input: Record<string, any>;
  output: Record<string, any>;
  execution_result: string;
}

export interface ABMRegionResult {
  region_id: string;
  region_name: string;
  bounds: Record<string, number>;
  candidate_count: number;
  highest_confidence?: number;
  average_confidence?: number;
  detections: DetectionItem[];
  message: string;
}

export interface ABMVerificationIssue {
  box_id?: number;
  code: string;
  message: string;
}

export interface ABMVerificationResult {
  valid_detection_count: number;
  invalid_detection_count: number;
  valid_detections: DetectionItem[];
  invalid_detections: DetectionItem[];
  issues: ABMVerificationIssue[];
  status: 'verified' | 'invalid_records' | 'no_detections';
}

export interface ABMConsensusResult {
  status: string;
  summary: string;
  total_received: number;
  valid_detections: number;
  invalid_detections: number;
  regions_with_candidates: number;
  highest_actual_confidence?: number;
}

export interface ABMTimelineEvent {
  event_id: string;
  sequence: number;
  timestamp_ms: number;
  source_agent: string;
  target_agent?: string;
  event_type: string;
  message: string;
}

export interface ABMRunResponse {
  simulation_id: string;
  agent_statuses: ABMAgentStatus[];
  region_assignments: Record<string, DetectionItem[]>;
  region_results: ABMRegionResult[];
  verification: ABMVerificationResult;
  consensus: ABMConsensusResult;
  event_timeline: ABMTimelineEvent[];
  final_summary: string;
  simulation_metadata: {
    simulation_mode: string;
    cv_source: string;
    timing_label: string;
    disclaimer: string;
  };
}

// --------------------------------------------------------------------------
// Multi-Agent Simulation (ABM) Types
// --------------------------------------------------------------------------

export type ScenarioType = 
  | 'Traditional Manual' 
  | 'AI-Assisted' 
  | 'AI-Assisted + Dynamic Management';

export type Priority = 'High' | 'Normal' | 'Low';
export type CaseSource = 'Actual CV' | 'Synthetic';
export type WorkflowState =
  | 'Arriving'
  | 'Registered'
  | 'Awaiting Screening'
  | 'Awaiting AI-Assisted Review'
  | 'Awaiting Manual Review'
  | 'Awaiting Technical Review'
  | 'Under Consultation'
  | 'Awaiting Follow-up'
  | 'Completed';

export type AgentRole =
  | 'Patient Agent'
  | 'AI Screening Agent'
  | 'Triage Agent'
  | 'Doctor Agent'
  | 'Clinic Coordinator Agent'
  | 'Follow-up Agent';

export interface DetectionBox {
  box_id: number;
  class_name: string;
  confidence: number;
  box: [number, number, number, number];
}

export interface PatientModel {
  patient_id: string;
  case_id: string;
  arrival_time: number;
  region: Region;
  case_source: CaseSource;
  xray_submitted: boolean;
  cv_analysis_status: string;
  detection_count: number;
  highest_confidence?: number;
  average_confidence?: number;
  detections: DetectionBox[];
  original_image?: string;
  annotated_image?: string;
  category?: string;
  category_label?: string;
  procedure_next_step?: string;
  urgency_score: number;
  priority: Priority;
  routing_pathway?: 'AI-Assisted' | 'Manual Review' | 'Technical Review';
  workflow_state: WorkflowState;
  registration_time?: number;
  queue_entry_time?: number;
  waiting_time: number;
  consultation_start_time?: number;
  consultation_duration: number;
  consultation_end_time?: number;
  completion_time?: number;
  total_clinic_time?: number;
  assigned_doctor_id?: string;
  clinical_decision?: string;
  followup_required: boolean;
  followup_notes?: string;
  notes?: string;
}

export interface DoctorModel {
  doctor_id: string;
  name: string;
  specialty: string;
  status: 'Available' | 'Busy' | 'Off Duty';
  current_patient_id?: string;
  assigned_cases: number;
  completed_consultations: number;
  manual_reviews_completed: number;
  ai_assisted_reviews_completed: number;
  total_busy_minutes: number;
  average_consultation_duration: number;
  current_consultation_time_remaining: number;
  current_activity: string;
}

export interface AgentStatusInfo {
  role: AgentRole;
  agent_id: string;
  status: string;
  active_tasks: number;
  summary: string;
}

export interface SimulationEvent {
  event_id: string;
  timestamp: number;
  patient_id?: string;
  case_id?: string;
  source_agent: AgentRole;
  target_agent?: AgentRole;
  event_type: string;
  message: string;
  data: Record<string, any>;
}

export interface OperationalSuggestion {
  id: string;
  title: string;
  description: string;
  responsible_agent: AgentRole;
  triggering_condition: string;
  current_observed_metric: string;
  suggested_action: string;
  status: 'Active' | 'Resolved';
  generated_at_time: number;
  resolved_at_time?: number;
}

export interface SimulationTimeSeriesPoint {
  timestamp: number;
  total_arrivals: number;
  completed_patients: number;
  ai_assisted_queue_length: number;
  manual_queue_length: number;
  under_consultation_count: number;
  average_wait_time_so_far: number;
  doctor_utilization_pct: number;
}

export interface SimulationAnalytics {
  total_patients_arrived: number;
  total_patients_completed: number;
  completion_rate_pct: number;
  average_waiting_time: number;
  max_waiting_time: number;
  average_time_in_clinic: number;
  average_doctor_consultation_time: number;
  average_manual_review_time: number;
  average_ai_assisted_review_time: number;
  ai_assisted_case_count: number;
  manual_review_case_count: number;
  technical_review_case_count?: number;
  manual_review_percentage: number;
  average_queue_length: number;
  max_queue_length: number;
  doctor_utilization_pct: number;
  completed_followups: number;
  pending_followups: number;
  unprocessed_cases: number;
  time_series: SimulationTimeSeriesPoint[];
}

export interface SimulationConfig {
  scenario: ScenarioType;
  num_patients: number;
  num_doctors: number;
  arrival_rate: number;
  simulation_duration: number;
  ai_confidence_threshold: number;
  ai_assisted_review_duration: number;
  manual_review_duration: number;
  doctor_consultation_duration: number;
  followup_duration: number;
  queue_priority_policy: string;
  random_seed: number;
  step_size: number;
}

export interface SimulationStatusResponse {
  is_running: boolean;
  is_paused: boolean;
  is_completed: boolean;
  current_time: number;
  max_duration: number;
  scenario: ScenarioType;
  active_doctors_count: number;
  total_arrivals: number;
  waiting_in_queue: number;
  ai_assisted_queue: number;
  manual_review_queue: number;
  technical_review_queue?: number;
  under_consultation: number;
  completed_patients: number;
  pending_followup: number;
  available_doctors: number;
  busy_doctors: number;
  real_cv_cases_count: number;
  synthetic_cases_count: number;
  agents: AgentStatusInfo[];
  doctors: DoctorModel[];
  recent_events: SimulationEvent[];
  active_suggestions: OperationalSuggestion[];
  analytics: SimulationAnalytics;
}

export interface ScenarioComparisonItem {
  metric_name: string;
  unit: string;
  traditional_manual: number;
  ai_assisted: number;
  ai_dynamic_management: number;
  best_scenario: string;
  pct_improvement: string;
  explanation: string;
}

export interface ScenarioComparisonReport {
  scenarios_evaluated: string[];
  parameters_used: Record<string, any>;
  comparison_table: ScenarioComparisonItem[];
  scenario_analytics: Record<string, SimulationAnalytics>;
  synthesis_summary: string;
  disclaimer: string;
}

export interface AddCVCaseRequest {
  image_id: string;
  filename?: string;
  anatomical_region: string;
  detection_count: number;
  highest_confidence?: number;
  average_confidence?: number;
  inference_time?: number;
  detections: any[];
  original_image?: string;
  annotated_image?: string;
  category?: string;
  category_label?: string;
  routing_pathway?: string;
  is_failed?: boolean;
  error_message?: string;
}

export interface BatchItemResult {
  item_id: string;
  filename: string;
  region: Region;
  success: boolean;
  error_message?: string;
  result?: AnalyzeResponse;
  category?: 'possible_fracture' | 'no_fracture_detected' | 'low_confidence' | 'failed_analysis' | 'out_of_scope';
  category_label?: string;
  explanation?: string;
  routing_pathway?: string;
  annotated_image?: string;
  original_image?: string;
  detection_count?: number;
  highest_confidence?: number;
  inference_time?: number;
  boxes?: DetectionItem[];
}

export interface BatchAnalyzeSummary {
  total_images: number;
  successful_count: number;
  failed_count: number;
  detected_fracture_count: number;
  no_detection_count: number;
  low_confidence_count: number;
  failed_analysis_count?: number;
  out_of_scope_count?: number;
  total_batch_inference_time: number;
}

export interface BatchAnalyzeResponse {
  summary: BatchAnalyzeSummary;
  items: BatchItemResult[];
}

export interface BatchAddCVResponse {
  total_submitted: number;
  transferred_count: number;
  duplicates_skipped: number;
  failed_count: number;
  patients: PatientModel[];
}


