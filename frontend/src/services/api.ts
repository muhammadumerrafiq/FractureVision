import type {
  HealthStatus,
  ModelInfo,
  AnalyzeResponse,
  ABMRunRequest,
  ABMRunResponse,
  SimulationStatusResponse,
  SimulationAnalytics,
  SimulationEvent,
  PatientModel,
  SimulationConfig,
  ScenarioComparisonReport,
  AddCVCaseRequest,
  BatchAnalyzeResponse,
  BatchAddCVResponse
} from '../types';

const API_BASE = '/api';

export async function getHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(`Failed to check health: ${res.statusText}`);
  return res.json();
}

export async function getModelInfo(): Promise<ModelInfo> {
  const res = await fetch(`${API_BASE}/model-info`);
  if (!res.ok) throw new Error(`Failed to fetch model info: ${res.statusText}`);
  return res.json();
}

export async function analyzeXray(file: File, region: 'Hand' | 'Leg', confidence?: number, iou?: number): Promise<AnalyzeResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('region', region);
  if (confidence !== undefined) formData.append('confidence', confidence.toString());
  if (iou !== undefined) formData.append('iou', iou.toString());
  const res = await fetch(`${API_BASE}/analyze`, { method: 'POST', body: formData });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      if (body.detail) detail = body.detail;
    } catch {}
    throw new Error(detail);
  }
  return res.json();
}

export async function analyzeXrayBatch(
  filesOrDualPayload: File[] | { handFiles?: File[]; legFiles?: File[]; generalFiles?: File[]; regionMap?: Record<string, 'Hand' | 'Leg'> },
  regionMap?: Record<string, 'Hand' | 'Leg'>,
  defaultRegion: 'Hand' | 'Leg' = 'Hand',
  confidence?: number,
  iou?: number
): Promise<BatchAnalyzeResponse> {
  const formData = new FormData();

  if (Array.isArray(filesOrDualPayload)) {
    filesOrDualPayload.forEach((file) => {
      formData.append('files', file);
    });
    if (regionMap) {
      formData.append('regions_json', JSON.stringify(regionMap));
    }
    formData.append('default_region', defaultRegion);
  } else {
    const { handFiles = [], legFiles = [], generalFiles = [], regionMap: dualRegionMap } = filesOrDualPayload;
    handFiles.forEach((file) => {
      formData.append('hand_files', file);
    });
    legFiles.forEach((file) => {
      formData.append('leg_files', file);
    });
    generalFiles.forEach((file) => {
      formData.append('files', file);
    });
    const combinedMap = dualRegionMap || regionMap;
    if (combinedMap) {
      formData.append('regions_json', JSON.stringify(combinedMap));
    }
    formData.append('default_region', defaultRegion);
  }

  if (confidence !== undefined) {
    formData.append('confidence', confidence.toString());
  }
  if (iou !== undefined) {
    formData.append('iou', iou.toString());
  }

  const res = await fetch(`${API_BASE}/analyze/batch`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    let errorDetail = res.statusText;
    try {
      const errJson = await res.json();
      if (errJson.detail) {
        errorDetail = errJson.detail;
      }
    } catch {
      // fallback
    }
    throw new Error(errorDetail);
  }

  return res.json();
}

export async function downloadPdfReport(result: AnalyzeResponse): Promise<void> {
  const res = await fetch(`${API_BASE}/export-report/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
  });
  if (!res.ok) throw new Error('Failed to generate PDF report from server.');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fracture_analysis_report_${result.image_info.filename.split('.')[0]}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function downloadJsonReport(result: AnalyzeResponse): Promise<void> {
  const res = await fetch(`${API_BASE}/export-report/json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
  });
  if (!res.ok) throw new Error('Failed to generate JSON report from server.');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fracture_analysis_data_${result.image_info.filename.split('.')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function runFractureABM(payload: ABMRunRequest): Promise<ABMRunResponse> {
  const res = await fetch(`${API_BASE}/abm/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {}
    throw new Error(`Failed to run agent simulation: ${detail}`);
  }
  return res.json();
}

// --------------------------------------------------------------------------
// Multi-Agent Simulation (ABM) API Client
// --------------------------------------------------------------------------

export async function getSimulationStatus(): Promise<SimulationStatusResponse> {
  const res = await fetch(`${API_BASE}/simulation/status`);
  if (!res.ok) {
    throw new Error(`Failed to fetch simulation status: ${res.statusText}`);
  }
  return res.json();
}

export async function getSimulationAnalytics(): Promise<SimulationAnalytics> {
  const res = await fetch(`${API_BASE}/simulation/analytics`);
  if (!res.ok) {
    throw new Error(`Failed to fetch simulation analytics: ${res.statusText}`);
  }
  return res.json();
}

export async function getSimulationEvents(limit = 50): Promise<SimulationEvent[]> {
  const res = await fetch(`${API_BASE}/simulation/events?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch simulation events: ${res.statusText}`);
  }
  return res.json();
}

export async function getSimulationPatients(): Promise<PatientModel[]> {
  const res = await fetch(`${API_BASE}/simulation/patients`);
  if (!res.ok) {
    throw new Error(`Failed to fetch simulation patients: ${res.statusText}`);
  }
  return res.json();
}

export async function startSimulation(): Promise<SimulationStatusResponse> {
  const res = await fetch(`${API_BASE}/simulation/start`, { method: 'POST' });
  if (!res.ok) {
    throw new Error(`Failed to start simulation: ${res.statusText}`);
  }
  return res.json();
}

export async function pauseSimulation(): Promise<SimulationStatusResponse> {
  const res = await fetch(`${API_BASE}/simulation/pause`, { method: 'POST' });
  if (!res.ok) {
    throw new Error(`Failed to pause simulation: ${res.statusText}`);
  }
  return res.json();
}

export async function resumeSimulation(): Promise<SimulationStatusResponse> {
  const res = await fetch(`${API_BASE}/simulation/resume`, { method: 'POST' });
  if (!res.ok) {
    throw new Error(`Failed to resume simulation: ${res.statusText}`);
  }
  return res.json();
}

export async function resetSimulation(config?: Partial<SimulationConfig>): Promise<SimulationStatusResponse> {
  const res = await fetch(`${API_BASE}/simulation/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: config ? JSON.stringify(config) : undefined,
  });
  if (!res.ok) {
    throw new Error(`Failed to reset simulation: ${res.statusText}`);
  }
  return res.json();
}

export async function stepSimulation(steps = 1): Promise<SimulationStatusResponse> {
  const res = await fetch(`${API_BASE}/simulation/step?steps=${steps}`, { method: 'POST' });
  if (!res.ok) {
    throw new Error(`Failed to step simulation: ${res.statusText}`);
  }
  return res.json();
}

export async function runSimulation(): Promise<SimulationStatusResponse> {
  const res = await fetch(`${API_BASE}/simulation/run`, { method: 'POST' });
  if (!res.ok) {
    throw new Error(`Failed to run simulation: ${res.statusText}`);
  }
  return res.json();
}

export async function compareScenarios(config?: Partial<SimulationConfig>): Promise<ScenarioComparisonReport> {
  const res = await fetch(`${API_BASE}/simulation/compare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: config ? JSON.stringify(config) : undefined,
  });
  if (!res.ok) {
    throw new Error(`Failed to run scenario comparison: ${res.statusText}`);
  }
  return res.json();
}

export async function addCVCaseToSimulation(payload: AddCVCaseRequest): Promise<PatientModel> {
  const res = await fetch(`${API_BASE}/simulation/add-cv-case`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let errorDetail = res.statusText;
    try {
      const errJson = await res.json();
      if (errJson.detail) errorDetail = errJson.detail;
    } catch {}
    throw new Error(errorDetail);
  }
  return res.json();
}

export async function addCVCasesBatchToSimulation(payloads: AddCVCaseRequest[]): Promise<BatchAddCVResponse> {
  const res = await fetch(`${API_BASE}/simulation/add-cv-cases-batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payloads),
  });
  if (!res.ok) {
    let errorDetail = res.statusText;
    try {
      const errJson = await res.json();
      if (errJson.detail) errorDetail = errJson.detail;
    } catch {}
    throw new Error(errorDetail);
  }
  return res.json();
}

export async function downloadSimulationCsv(): Promise<void> {
  const res = await fetch(`${API_BASE}/simulation/export/csv`);
  if (!res.ok) throw new Error('Failed to export CSV report.');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fracturevision_simulation_results.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function downloadSimulationJson(): Promise<void> {
  const res = await fetch(`${API_BASE}/simulation/export/json`);
  if (!res.ok) throw new Error('Failed to export JSON state.');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fracturevision_simulation_state.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
