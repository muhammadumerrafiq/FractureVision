import type { HealthStatus, ModelInfo, AnalyzeResponse } from '../types';

const API_BASE = '/api';

export async function getHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) {
    throw new Error(`Failed to check health: ${res.statusText}`);
  }
  return res.json();
}

export async function getModelInfo(): Promise<ModelInfo> {
  const res = await fetch(`${API_BASE}/model-info`);
  if (!res.ok) {
    throw new Error(`Failed to fetch model info: ${res.statusText}`);
  }
  return res.json();
}

export async function analyzeXray(
  file: File,
  region: 'Hand' | 'Leg',
  confidence?: number,
  iou?: number
): Promise<AnalyzeResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('region', region);
  if (confidence !== undefined) {
    formData.append('confidence', confidence.toString());
  }
  if (iou !== undefined) {
    formData.append('iou', iou.toString());
  }

  const res = await fetch(`${API_BASE}/analyze`, {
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

  if (!res.ok) {
    throw new Error('Failed to generate PDF report from server.');
  }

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

  if (!res.ok) {
    throw new Error('Failed to generate JSON report from server.');
  }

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
