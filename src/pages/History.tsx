import React from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchHistory } from "../api/client";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { KPISkeleton, CardSkeleton } from "../ui/skeleton";
import { getTooltipStyle, gridStroke } from "../ui/chartTheme";
import type { HistoryResponse, HistoryAssigneeTotal } from "../api/types";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Calendar,
  TrendingUp,
  Users,
  Clock,
  ChevronDown,
  BarChart3,
  Filter,
  ArrowUpDown,
} from "lucide-react";

// ── Color palette for assignees ──
const PALETTE = [
  "#818cf8", "#60a5fa", "#34d399", "#fbbf24", "#fb7185",
  "#2dd4bf", "#a78bfa", "#f472b6", "#22d3ee", "#f97316",
  "#84cc16", "#e879f9", "#06b6d4", "#ef4444", "#10b981",
  "#8b5cf6", "#f59e0b", "#ec4899", "#14b8a6", "#6366f1",
];
function assigneeColor(index: number) {
  return PALETTE[index % PALETTE.length];
}

// ── Date presets ──
type Preset = { label: string; from: string; to: string };

function getPresets(): Preset[] {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);

  const ago = (months: number) => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - months);
    return d.toISOString().slice(0, 10);
  };

  const startOfYear = `${now.getFullYear()}-01-01`;

  return [
    { label: "Last 30 days", from: ago(1), to },
    { label: "Last 3 months", from: ago(3), to },
    { label: "Last 6 months", from: ago(6), to },
    { label: "Year to date", from: startOfYear, to },
    { label: "Last 12 months", from: ago(12), to },
  ];
}

// ── Sort options ──
type SortKey = "created" | "resolved" | "open" | "avgResolutionDays" | "name";

export function HistoryPage() {
  const presets = React.useMemo(getPresets, []);
  const [from, setFrom] = React.useState(presets[1].from); // default: 3 months
  const [to, setTo] = React.useState(presets[1].to);
  const [groupBy, setGroupBy] = React.useState<"week" | "month">("week");
  const [activePreset, setActivePreset] = React.useState(1);
  const [selectedAssignees, setSelectedAssignees] = React.useState<Set<string>>(new Set());
  const [showAllAssignees, setShowAllAssignees] = React.useState(false);
  const [sortKey, setSortKey] = React.useState<SortKey>("created");
  const [sortAsc, setSortAsc] = React.useState(false);
  const [chartType, setChartType] = React.useState<"area" | "bar">("area");

  const historyQ = useQuery({
    queryKey: ["history", from, to, groupBy],
    queryFn: () => fetchHistory({ from, to, groupBy }),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const data = historyQ.data;

  // Apply preset
  const applyPreset = (idx: number) => {
    setActivePreset(idx);
    setFrom(presets[idx].from);
    setTo(presets[idx].to);
  };

  // Filter assignees for charts
  const visibleAssignees = React.useMemo(() => {
    if (!data) return [];
    if (selectedAssignees.size === 0) return data.assignees;
    return data.assignees.filter((a) => selectedAssignees.has(a));
  }, [data, selectedAssignees]);

  // Toggle assignee selection
  const toggleAssignee = (name: string) => {
    setSelectedAssignees((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  // Sorted totals
  const sortedTotals = React.useMemo(() => {
    if (!data) return [];
    const sorted = [...data.totals];
    sorted.sort((a, b) => {
      let va: number | string = 0;
      let vb: number | string = 0;
      if (sortKey === "name") {
        return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      }
      va = a[sortKey] ?? 0;
      vb = b[sortKey] ?? 0;
      return sortAsc ? (va as number) - (vb as number) : (vb as number) - (va as number);
    });
    return sorted;
  }, [data, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  // Filtered timeline data
  const filteredTimeline = React.useMemo(() => {
    if (!data) return [];
    if (selectedAssignees.size === 0) return data.timeline;
    return data.timeline.map((row) => {
      const filtered: any = { period: row.period };
      for (const a of visibleAssignees) {
        filtered[a] = row[a] ?? 0;
      }
      return filtered;
    });
  }, [data, visibleAssignees, selectedAssignees]);

  // Totals for KPIs
  const kpis = React.useMemo(() => {
    if (!data) return null;
    const totalCreated = data.totals.reduce((s, t) => s + t.created, 0);
    const totalResolved = data.totals.reduce((s, t) => s + t.resolved, 0);
    const avgRes = data.totals.filter((t) => t.avgResolutionDays !== null);
    const avgResDays =
      avgRes.length > 0
        ? avgRes.reduce((s, t) => s + (t.avgResolutionDays ?? 0), 0) / avgRes.length
        : null;
    return {
      totalIssues: data.totalIssues,
      totalCreated,
      totalResolved,
      activeMembers: data.assignees.length,
      avgResDays,
    };
  }, [data]);

  // Pie data for issue type distribution
  const pieData = React.useMemo(() => {
    if (!data) return [];
    const typeAgg = new Map<string, number>();
    for (const t of data.totals) {
      for (const [type, count] of Object.entries(t.types)) {
        typeAgg.set(type, (typeAgg.get(type) ?? 0) + count);
      }
    }
    return Array.from(typeAgg.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [data]);

  const tooltipProps = getTooltipStyle();

  // Max assignees shown in filter before "show more"
  const MAX_FILTER_VISIBLE = 8;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Header & Controls ── */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] shadow-card dark:shadow-card-dark p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-accent/10 dark:bg-accent/15 flex items-center justify-center text-accent-600 dark:text-accent-400">
            <TrendingUp size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800 dark:text-white tracking-tight">
              Historical Volume
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Task creation and resolution trends per team member
            </p>
          </div>
        </div>

        {/* Presets row */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {presets.map((p, i) => (
            <button
              key={i}
              onClick={() => applyPreset(i)}
              className={`
                px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 border
                ${activePreset === i
                  ? "bg-accent/10 dark:bg-accent/15 border-accent/30 dark:border-accent/25 text-accent-600 dark:text-accent-400"
                  : "bg-slate-50 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-800 dark:hover:text-slate-200"
                }
              `}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Date inputs + groupBy */}
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              From
            </label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setActivePreset(-1);
                }}
                className="
                  pl-9 pr-3 py-2 rounded-xl border text-sm font-medium
                  bg-slate-50 dark:bg-white/[0.06]
                  border-slate-200 dark:border-white/10
                  text-slate-700 dark:text-slate-200
                  focus:outline-none focus:ring-2 focus:ring-accent/30
                "
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              To
            </label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setActivePreset(-1);
                }}
                className="
                  pl-9 pr-3 py-2 rounded-xl border text-sm font-medium
                  bg-slate-50 dark:bg-white/[0.06]
                  border-slate-200 dark:border-white/10
                  text-slate-700 dark:text-slate-200
                  focus:outline-none focus:ring-2 focus:ring-accent/30
                "
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Group by
            </label>
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as "week" | "month")}
              className="
                px-3 py-2 rounded-xl border text-sm font-medium
                bg-slate-50 dark:bg-white/[0.06]
                border-slate-200 dark:border-white/10
                text-slate-700 dark:text-slate-200
                focus:outline-none focus:ring-2 focus:ring-accent/30
              "
            >
              <option value="week">Weekly</option>
              <option value="month">Monthly</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Chart
            </label>
            <div className="flex items-center gap-0.5 p-0.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.06]">
              <button
                onClick={() => setChartType("area")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  chartType === "area"
                    ? "bg-white dark:bg-white/15 text-slate-800 dark:text-white shadow-sm"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Area
              </button>
              <button
                onClick={() => setChartType("bar")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  chartType === "bar"
                    ? "bg-white dark:bg-white/15 text-slate-800 dark:text-white shadow-sm"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <BarChart3 size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Loading state ── */}
      {historyQ.isLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <KPISkeleton key={i} />
            ))}
          </div>
          <CardSkeleton lines={8} />
        </div>
      )}

      {/* ── Error state ── */}
      {historyQ.error && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 p-5">
          <div className="text-sm font-bold text-rose-800 dark:text-rose-300">Error loading history</div>
          <div className="text-sm text-rose-700 dark:text-rose-400 mt-1">
            {(historyQ.error as any).message}
          </div>
          <div className="text-xs text-rose-600/70 dark:text-rose-400/60 mt-2">
            Make sure <code className="font-mono">JIRA_PROJECT_KEY</code> is set in your environment variables.
          </div>
        </div>
      )}

      {/* ── Data loaded ── */}
      {data && kpis && (
        <>
          {/* KPI strip */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <MiniKpi label="Period issues" value={String(kpis.totalIssues)} icon={<BarChart3 size={14} />} />
            <MiniKpi label="Created" value={String(kpis.totalCreated)} icon={<TrendingUp size={14} />} color="text-blue-600 dark:text-blue-400" />
            <MiniKpi label="Resolved" value={String(kpis.totalResolved)} icon={<TrendingUp size={14} />} color="text-emerald-600 dark:text-emerald-400" />
            <MiniKpi label="Team members" value={String(kpis.activeMembers)} icon={<Users size={14} />} />
            <MiniKpi
              label="Avg resolution"
              value={kpis.avgResDays !== null ? `${kpis.avgResDays.toFixed(1)}d` : "—"}
              icon={<Clock size={14} />}
            />
          </div>

          {/* ── Assignee filter chips ── */}
          {data.assignees.length > 1 && (
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] p-4 shadow-card dark:shadow-card-dark">
              <div className="flex items-center gap-2 mb-3">
                <Filter size={14} className="text-slate-400 dark:text-slate-500" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Filter by assignee
                </span>
                {selectedAssignees.size > 0 && (
                  <button
                    onClick={() => setSelectedAssignees(new Set())}
                    className="ml-auto text-[11px] font-semibold text-accent-600 dark:text-accent-400 hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {(showAllAssignees ? data.assignees : data.assignees.slice(0, MAX_FILTER_VISIBLE)).map((name, i) => {
                  const isSelected = selectedAssignees.size === 0 || selectedAssignees.has(name);
                  const colorIdx = data.assignees.indexOf(name);
                  return (
                    <button
                      key={name}
                      onClick={() => toggleAssignee(name)}
                      className={`
                        inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                        border transition-all duration-200
                        ${isSelected
                          ? "border-slate-300 dark:border-white/20 bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white"
                          : "border-slate-200 dark:border-white/[0.06] bg-transparent text-slate-400 dark:text-slate-500 opacity-50"
                        }
                      `}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: assigneeColor(colorIdx) }}
                      />
                      {name}
                    </button>
                  );
                })}
                {data.assignees.length > MAX_FILTER_VISIBLE && (
                  <button
                    onClick={() => setShowAllAssignees(!showAllAssignees)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-accent-600 dark:text-accent-400 hover:bg-accent/10 dark:hover:bg-accent/15 transition-colors"
                  >
                    <ChevronDown size={12} className={`transition-transform ${showAllAssignees ? "rotate-180" : ""}`} />
                    {showAllAssignees ? "Show less" : `+${data.assignees.length - MAX_FILTER_VISIBLE} more`}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── Main timeline chart ── */}
          <Card title="Task volume over time" right={<span className="text-xs capitalize">{groupBy}ly · {data.from} → {data.to}</span>}>
            <div className="h-[380px]">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "area" ? (
                  <AreaChart data={filteredTimeline} margin={{ left: 0, right: 8, top: 8 }}>
                    <defs>
                      {visibleAssignees.map((name, i) => {
                        const colorIdx = data.assignees.indexOf(name);
                        return (
                          <linearGradient key={name} id={`grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={assigneeColor(colorIdx)} stopOpacity={0.25} />
                            <stop offset="95%" stopColor={assigneeColor(colorIdx)} stopOpacity={0} />
                          </linearGradient>
                        );
                      })}
                    </defs>
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="period"
                      tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      angle={-35}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...tooltipProps} />
                    {visibleAssignees.map((name, i) => {
                      const colorIdx = data.assignees.indexOf(name);
                      return (
                        <Area
                          key={name}
                          type="monotone"
                          dataKey={name}
                          stackId="1"
                          stroke={assigneeColor(colorIdx)}
                          strokeWidth={1.5}
                          fill={`url(#grad-${i})`}
                        />
                      );
                    })}
                  </AreaChart>
                ) : (
                  <BarChart data={filteredTimeline} margin={{ left: 0, right: 8, top: 8 }}>
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="period"
                      tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      angle={-35}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...tooltipProps} />
                    {visibleAssignees.map((name) => {
                      const colorIdx = data.assignees.indexOf(name);
                      return (
                        <Bar key={name} dataKey={name} stackId="1" fill={assigneeColor(colorIdx)} />
                      );
                    })}
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 pt-3 border-t border-slate-100 dark:border-white/10">
              {visibleAssignees.map((name) => {
                const colorIdx = data.assignees.indexOf(name);
                return (
                  <span key={name} className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: assigneeColor(colorIdx) }} />
                    {name}
                  </span>
                );
              })}
            </div>
          </Card>

          {/* ── Created vs Resolved comparison + Pie ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Created vs Resolved bar */}
            <Card title="Created vs Resolved by person">
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sortedTotals.slice(0, 12)}
                    layout="vertical"
                    margin={{ left: 8, right: 8 }}
                  >
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                    <XAxis type="number" tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={120} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...tooltipProps} />
                    <Bar dataKey="created" fill="#60a5fa" radius={[0, 0, 0, 0]} name="Created" />
                    <Bar dataKey="resolved" fill="#34d399" radius={[0, 4, 4, 0]} name="Resolved" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#60a5fa]" /> Created</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#34d399]" /> Resolved</span>
              </div>
            </Card>

            {/* Issue type pie */}
            <Card title="Issue type distribution" right={<span className="text-xs">Across all assignees</span>}>
              <div className="h-[320px] flex items-center justify-center">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={110}
                        paddingAngle={3}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip {...tooltipProps} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-sm text-slate-400 dark:text-slate-500">No type data available.</div>
                )}
              </div>
            </Card>
          </div>

          {/* ── Detail table ── */}
          <Card title="Assignee detail" right={
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {sortedTotals.length} members · Click headers to sort
            </span>
          }>
            <div className="overflow-auto -mx-5 px-5">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10">
                    <SortHeader label="Person" sortKey="name" current={sortKey} asc={sortAsc} onClick={handleSort} />
                    <SortHeader label="Created" sortKey="created" current={sortKey} asc={sortAsc} onClick={handleSort} />
                    <SortHeader label="Resolved" sortKey="resolved" current={sortKey} asc={sortAsc} onClick={handleSort} />
                    <SortHeader label="Open" sortKey="open" current={sortKey} asc={sortAsc} onClick={handleSort} />
                    <SortHeader label="Avg resolution" sortKey="avgResolutionDays" current={sortKey} asc={sortAsc} onClick={handleSort} />
                    <th className="py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Throughput
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTotals.map((row) => {
                    const ratio = row.created > 0 ? Math.round((row.resolved / row.created) * 100) : 0;
                    const ratioTone = ratio >= 80 ? "good" : ratio >= 50 ? "warn" : "bad";
                    const colorIdx = data.assignees.indexOf(row.name);

                    return (
                      <tr key={row.name} className="border-b border-slate-100 dark:border-white/[0.06] table-row-hover transition-colors">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: assigneeColor(colorIdx) }} />
                            <span className="font-semibold text-slate-800 dark:text-white">{row.name}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 font-mono text-xs">{row.created}</td>
                        <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 font-mono text-xs">{row.resolved}</td>
                        <td className="py-3 pr-4">
                          <Badge tone={row.open > 5 ? "bad" : row.open > 2 ? "warn" : "good"}>{String(row.open)}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 font-mono text-xs">
                          {row.avgResolutionDays !== null ? `${row.avgResolutionDays}d` : "—"}
                        </td>
                        <td className="py-3">
                          {/* Mini throughput bar */}
                          <div className="flex items-center gap-2 min-w-[120px]">
                            <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  ratioTone === "good" ? "bg-emerald-500" : ratioTone === "warn" ? "bg-amber-500" : "bg-rose-500"
                                }`}
                                style={{ width: `${Math.min(ratio, 100)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 min-w-[32px] text-right">
                              {ratio}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {sortedTotals.length === 0 && (
                    <tr>
                      <td className="py-6 text-center text-slate-400 dark:text-slate-500" colSpan={6}>
                        No data for the selected period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

// ── Sub-components ──

function MiniKpi({
  label,
  value,
  icon,
  color = "text-slate-800 dark:text-white",
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] p-3 shadow-card dark:shadow-card-dark animate-slide-up">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-slate-400 dark:text-slate-500">{icon}</span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </span>
      </div>
      <div className={`text-lg font-extrabold ${color}`}>{value}</div>
    </div>
  );
}

function SortHeader({
  label,
  sortKey: sk,
  current,
  asc,
  onClick,
}: {
  label: string;
  sortKey: SortKey;
  current: SortKey;
  asc: boolean;
  onClick: (key: SortKey) => void;
}) {
  const isActive = current === sk;
  return (
    <th
      className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
      onClick={() => onClick(sk)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <ArrowUpDown
          size={10}
          className={isActive ? "text-accent-500" : "opacity-30"}
          style={isActive && asc ? { transform: "scaleY(-1)" } : undefined}
        />
      </span>
    </th>
  );
}
