import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import type { Summary } from "../api/types";
import { ShieldAlert } from "lucide-react";

export function QualityPage({ s }: { s: Summary }) {
  const blockers = s.tables.blockers ?? [];

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <QStat label="Blockers" value={String(s.kpis.blockers)} tone={s.kpis.blockers > 0 ? "bad" : "good"} />
        <QStat label="Unassigned" value={String(s.kpis.unassigned)} tone={s.kpis.unassigned > 2 ? "warn" : "good"} />
        <QStat label="Aging WIP 3d+" value={String(s.kpis.agingWip.over3d)} tone={s.kpis.agingWip.over3d > 0 ? "warn" : "good"} />
        <QStat label="Aging WIP 7d+" value={String(s.kpis.agingWip.over7d)} tone={s.kpis.agingWip.over7d > 0 ? "bad" : "good"} />
      </div>

      <Card title="Quality · Blockers & Flags">
        <div className="text-sm text-slate-500 dark:text-slate-400 mb-4">
          This module can be extended with JQL for Bugs (open/created/resolved) and severity tracking.
        </div>

        {blockers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/10 p-8 text-center">
            <ShieldAlert size={32} className="mx-auto text-emerald-500 mb-2" />
            <div className="text-sm font-semibold text-slate-800 dark:text-white">All clear</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">No blockers detected.</div>
          </div>
        ) : (
          <div className="overflow-auto -mx-5 px-5">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10">
                  <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Key</th>
                  <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Summary</th>
                  <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Assignee</th>
                  <th className="py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Age</th>
                </tr>
              </thead>
              <tbody>
                {blockers.map((b) => (
                  <tr key={b.key} className="border-b border-slate-100 dark:border-white/[0.06] table-row-hover transition-colors">
                    <td className="py-3 pr-4 font-semibold font-mono text-accent-600 dark:text-accent-400 text-xs">{b.key}</td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300 max-w-[300px] truncate">{b.summary}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-400">{b.assignee}</td>
                    <td className="py-3">
                      <Badge tone={b.ageDays >= 7 ? "bad" : b.ageDays >= 3 ? "warn" : "neutral"}>{`${b.ageDays}d`}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function QStat({ label, value, tone }: { label: string; value: string; tone: "good" | "warn" | "bad" }) {
  const colors = {
    good: "border-emerald-200 dark:border-emerald-500/25 bg-emerald-50 dark:bg-emerald-500/10",
    warn: "border-amber-200 dark:border-amber-500/25 bg-amber-50 dark:bg-amber-500/10",
    bad: "border-rose-200 dark:border-rose-500/25 bg-rose-50 dark:bg-rose-500/10",
  };
  const textColors = {
    good: "text-emerald-700 dark:text-emerald-400",
    warn: "text-amber-700 dark:text-amber-400",
    bad: "text-rose-700 dark:text-rose-400",
  };
  return (
    <div className={`rounded-xl border p-3 animate-slide-up ${colors[tone]}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</div>
      <div className={`mt-1 text-xl font-extrabold ${textColors[tone]}`}>{value}</div>
    </div>
  );
}
