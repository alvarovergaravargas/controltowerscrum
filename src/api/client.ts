import type { Summary, SprintsResponse, HistoryResponse } from "./types";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "Accept": "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} - ${url}`);
  return (await res.json()) as T;
}

export function fetchSprints() {
  return getJson<SprintsResponse>("/api/sprints");
}

export function fetchSummary(params: { sprintId?: number; force?: boolean }) {
  const qs = new URLSearchParams();
  if (params.sprintId) qs.set("sprintId", String(params.sprintId));
  if (params.force) qs.set("force", "1");
  const url = `/api/summary${qs.toString() ? `?${qs.toString()}` : ""}`;
  return getJson<{ cached: boolean; generatedAt: string; summary: Summary }>(url);
}

export function fetchHistory(params: { from: string; to: string; groupBy: "week" | "month" }) {
  const qs = new URLSearchParams({
    from: params.from,
    to: params.to,
    groupBy: params.groupBy,
  });
  return getJson<HistoryResponse>(`/api/history?${qs.toString()}`);
}
