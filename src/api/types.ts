export type Sprint = {
  id: number;
  name: string;
  state: "active" | "future" | "closed";
  startDate?: string;
  endDate?: string;
  completeDate?: string;
  goal?: string;
};

export type Summary = {
  generatedAt: string;
  sprint: Sprint;
  kpis: {
    totalIssues: number;
    byStatusCategory: Record<string, number>;
    totalPoints: number;
    donePoints: number;
    completionPct: number;
    daysRemaining: number | null;
    blockers: number;
    unassigned: number;
    scopeChange: { added: number; removed: number };
    throughput14d: number;
    throughput30d: number;
    avgLeadTimeDays: number | null;
    agingWip: { over3d: number; over7d: number };
  };
  risks: Array<{ id: string; title: string; severity: "low" | "med" | "high"; detail: string }>;
  charts: {
    burndown: Array<{ day: string; doneCumulative: number }>;
    statusCounts: Array<{ key: string; count: number }>;
    statusByWorkstream: Array<{ workstream: string; new: number; indeterminate: number; done: number; total: number }>;
    issueTypeDistribution: Array<{ bucket: string; count: number }>;

    // ✅ NUEVO: status real (status.name)
    statusByWorkstreamReal: Array<{ workstream: string; total: number } & Record<string, number>>;
    statusKeysReal: string[];
  };
  tables: {
    assignees: Array<{ name: string; wip: number; remainingPoints: number; avgAgeDays: number | null }>;
    epics: Array<{ name: string; total: number; done: number; pct: number }>;
    blockers: Array<{ key: string; summary: string; assignee: string; ageDays: number }>;
  };
};

export type SprintsResponse = { generatedAt: string; boardId: number; values: Sprint[] };

export type HistoryAssigneeTotal = {
  name: string;
  created: number;
  resolved: number;
  open: number;
  avgResolutionDays: number | null;
  types: Record<string, number>;
};

export type HistoryResponse = {
  cached: boolean;
  generatedAt: string;
  from: string;
  to: string;
  groupBy: "week" | "month";
  totalIssues: number;
  assignees: string[];
  issueTypes: string[];
  timeline: Array<{ period: string } & Record<string, number>>;
  totals: HistoryAssigneeTotal[];
};
