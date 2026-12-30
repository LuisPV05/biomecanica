export const API_BASE = 'http://127.0.0.1:8000';

export interface ReportPayload {
  exerciseId: string;
  params: Record<string, unknown>;
  metrics: Record<string, unknown>;
  curve?: Array<Record<string, number>>;
}

export interface ReportSummary {
  id: number;
  createdAt: string;
  exerciseId: string;
}

export interface ReportDetail extends ReportSummary {
  payload: ReportPayload;
}

export interface BackendStats {
  totalReports: number;
  byExercise: Record<string, number>;
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveReport(
  payload: ReportPayload,
): Promise<{ id: number; createdAt: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function listReports(): Promise<ReportSummary[] | null> {
  try {
    const res = await fetch(`${API_BASE}/api/reports`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function getReport(id: number): Promise<ReportDetail | null> {
  try {
    const res = await fetch(`${API_BASE}/api/reports/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function deleteReport(id: number): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/reports/${id}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function csvReportUrl(id: number): string {
  return `${API_BASE}/api/reports/${id}/csv`;
}

export async function fetchStats(): Promise<BackendStats | null> {
  try {
    const res = await fetch(`${API_BASE}/api/stats`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function downloadJsonReport(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
