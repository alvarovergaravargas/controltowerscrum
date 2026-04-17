import { KPI } from "../ui/kpi";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { SectionTitle } from "../ui/sectionTitle";
import { getTooltipStyle, gridStroke, typeColors, statusPalette } from "../ui/chartTheme";
import type { Summary } from "../api/types";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  Area,
  AreaChart,
} from "recharts";

function fmt(n: number | null) {
  return n === null ? "—" : String(n);
}

type IssueTypeRow = { bucket: string; count: number };

function IssueTypeTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const row: IssueTypeRow = payload[0].payload;
  const color = typeColors[row.bucket] ?? "#94a3b8";

  return (
    <div
      style={{
        background: "var(--tooltip-bg)",
        border: "1px solid var(--tooltip-border)",
        borderRadius: 12,
        padding: "10px 14px",
        boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
      }}
    >
      <div style={{ color: "var(--text-muted)", fontSize: 11, marginBottom: 6, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Type</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 10, height: 10, borderRadius: 999, background: color, display: "inline-block" }} />
        <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>{row.bucket}</span>
      </div>
      <div style={{ marginTop: 6, fontSize: 12, color: "var(--text-secondary)" }}>
        Count: <span style={{ color, fontWeight: 700 }}>{row.count}</span>
      </div>
    </div>
  );
}

export function Overview({ s }: { s: Summary }) {
  const k = s.kpis;
  const tooltipProps = getTooltipStyle();

  const statusByWorkstream = s.charts.statusByWorkstream ?? [];
  const issueTypeDistribution = (s.charts.issueTypeDistribution ?? []).slice().sort((a, b) => b.count - a.count);

  const statusByWorkstreamReal = s.charts.statusByWorkstreamReal ?? [];
  const statusKeysReal = s.charts.statusKeysReal ?? [];

  const burndown = s.charts.burndown ?? [];
  const blockers = s.tables.blockers ?? [];

  // Calculate completion color
  const completionTone = k.completionPct >= 80 ? "good" : k.completionPct >= 50 ? "warn" : "bad";

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPI label="Completion" value={`${k.completionPct}%`} sub={`${k.donePoints}/${k.totalPoints} pts`} accent />
        <KPI
          label="Total issues"
          value={`${k.totalIssues}`}
          sub={`To Do ${k.byStatusCategory.new ?? 0} · In Prog ${k.byStatusCategory.indeterminate ?? 0} · Done ${k.byStatusCategory.done ?? 0}`}
        />
        <KPI label="Days remaining" value={fmt(k.daysRemaining)} sub="Sprint clock" />
        <KPI label="Blockers" value={`${k.blockers}`} sub={`Unassigned: ${k.unassigned}`} />
        <KPI label="Throughput (14d)" value={`${k.throughput14d}`} sub={`30d: ${k.throughput30d}`} />
        <KPI
          label="Avg lead time"
          value={k.avgLeadTimeDays === null ? "—" : `${k.avgLeadTimeDays.toFixed(1)}d`}
          sub="Created → Resolved"
        />
      </div>

      {/* Scope Change + Goal */}
      <Card
        title="Sprint snapshot"
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone={k.scopeChange.added > 0 ? "warn" : "neutral"}>{`+${k.scopeChange.added} scope`}</Badge>
            <Badge tone={k.scopeChange.removed > 0 ? "warn" : "neutral"}>{`-${k.scopeChange.removed} scope`}</Badge>
            <Badge tone={k.agingWip.over7d > 0 ? "bad" : k.agingWip.over3d > 0 ? "warn" : "good"}>
              {`Aging 3d+:${k.agingWip.over3d} · 7d+:${k.agingWip.over7d}`}
            </Badge>
          </div>
        }
      >
        <div className="text-sm text-slate-600 dark:text-slate-300">
          <span className="font-medium text-slate-500 dark:text-slate-400">Goal:</span>{" "}
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {s.sprint.goal?.trim() ? s.sprint.goal : "—"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Risks */}
          <div>
            <SectionTitle title="Top risks" subtitle="Heuristic alerts for daily standups." />
            <div className="space-y-2">
              {s.risks.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-3 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-800 dark:text-white">{r.title}</div>
                    <Badge tone={r.severity === "high" ? "bad" : r.severity === "med" ? "warn" : "neutral"}>
                      {r.severity.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">{r.detail}</div>
                </div>
              ))}
              {s.risks.length === 0 && <EmptyState text="No risks detected." />}
            </div>
          </div>

          {/* Blockers */}
          <div>
            <SectionTitle title="Blockers list" subtitle="Issues flagged or matched by heuristic." />
            <div className="space-y-2 max-h-[310px] overflow-auto pr-1">
              {blockers.slice(0, 8).map((b) => (
                <div
                  key={b.key}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-3 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold font-mono text-accent-600 dark:text-accent-400">{b.key}</div>
                    <Badge tone={b.ageDays >= 7 ? "bad" : b.ageDays >= 3 ? "warn" : "neutral"}>{`${b.ageDays}d`}</Badge>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 mt-1">{b.summary}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-500 mt-1">{b.assignee}</div>
                </div>
              ))}
              {blockers.length === 0 && <EmptyState text="No blockers found." />}
            </div>
          </div>
        </div>
      </Card>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Burndown */}
        <Card title="Sprint burndown" right={<span className="text-xs">Cumulative done points</span>}>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={burndown}>
                <defs>
                  <linearGradient id="burnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipProps} />
                <Area type="monotone" dataKey="doneCumulative" stroke="#818cf8" strokeWidth={2.5} fill="url(#burnGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Status by Workstream (categories) */}
        <Card title="Status by Workstream" right={<span className="text-xs">Stacked by statusCategory</span>}>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusByWorkstream} layout="vertical" margin={{ left: 8, right: 8 }}>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="workstream" width={140} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipProps} />
                <Bar dataKey="new" stackId="a" fill="#94a3b8" radius={[0, 0, 0, 0]} />
                <Bar dataKey="indeterminate" stackId="a" fill="#fbbf24" />
                <Bar dataKey="done" stackId="a" fill="#34d399" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-4 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#94a3b8]" /> To Do</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#fbbf24]" /> In Progress</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#34d399]" /> Done</span>
          </div>
        </Card>

        {/* Issue type distribution */}
        <Card title="Issue type distribution" right={<span className="text-xs">By activity type</span>}>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={issueTypeDistribution} layout="vertical" margin={{ left: 8, right: 8 }}>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="bucket" width={100} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<IssueTypeTooltip />} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {issueTypeDistribution.map((row) => (
                    <Cell key={row.bucket} fill={typeColors[row.bucket] ?? "#94a3b8"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            {Object.entries(typeColors).map(([name, color]) => (
              <span key={name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: color }} />
                {name}
              </span>
            ))}
          </div>
        </Card>

        {/* Real status by Workstream */}
        <Card title="Workflow status (real)" right={<span className="text-xs">status.name per workstream</span>}>
          <div className="h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusByWorkstreamReal} layout="vertical" margin={{ left: 8, right: 8 }}>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="workstream" width={160} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipProps} />
                {statusKeysReal.map((key, i) => (
                  <Bar key={key} dataKey={key} stackId="a" fill={statusPalette[i % statusPalette.length]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            {statusKeysReal.slice(0, 8).map((name, i) => (
              <span key={name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: statusPalette[i % statusPalette.length] }} />
                {name}
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/10 p-4 text-center text-sm text-slate-400 dark:text-slate-500">
      {text}
    </div>
  );
}
