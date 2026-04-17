import { Card } from "../ui/card";
import { SectionTitle } from "../ui/sectionTitle";
import { Badge } from "../ui/badge";
import type { Summary } from "../api/types";

export function SprintPage({ s }: { s: Summary }) {
  const a = s.tables.assignees ?? [];
  const totalWip = a.reduce((acc, r) => acc + r.wip, 0);
  const totalRemaining = a.reduce((acc, r) => acc + r.remainingPoints, 0);

  return (
    <div className="space-y-5">
      {/* Summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat label="Team members" value={String(a.length)} />
        <MiniStat label="Total WIP" value={String(totalWip)} />
        <MiniStat label="Remaining pts" value={totalRemaining.toFixed(1)} />
        <MiniStat label="Sprint completion" value={`${s.kpis.completionPct}%`} />
      </div>

      <Card title="Sprint Progress — People View">
        <SectionTitle title="Assignees" subtitle="WIP + remaining points + aging per person" />
        <div className="overflow-auto -mx-5 px-5">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10">
                <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Person</th>
                <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">WIP</th>
                <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Remaining pts</th>
                <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Avg age</th>
                <th className="py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Load</th>
              </tr>
            </thead>
            <tbody>
              {a.map((row) => {
                const loadTone = row.wip >= 5 ? "bad" : row.wip >= 3 ? "warn" : "good";
                return (
                  <tr key={row.name} className="border-b border-slate-100 dark:border-white/[0.06] table-row-hover transition-colors">
                    <td className="py-3 pr-4 font-semibold text-slate-800 dark:text-white">{row.name}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{row.wip}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{row.remainingPoints.toFixed(1)}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {row.avgAgeDays === null ? "—" : `${row.avgAgeDays.toFixed(1)}d`}
                    </td>
                    <td className="py-3">
                      <Badge tone={loadTone}>{row.wip >= 5 ? "Overloaded" : row.wip >= 3 ? "High" : "OK"}</Badge>
                    </td>
                  </tr>
                );
              })}
              {a.length === 0 && (
                <tr>
                  <td className="py-6 text-center text-slate-400 dark:text-slate-500" colSpan={5}>
                    No assignee data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] p-3 shadow-card dark:shadow-card-dark animate-slide-up">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-lg font-extrabold text-slate-800 dark:text-white">{value}</div>
    </div>
  );
}
