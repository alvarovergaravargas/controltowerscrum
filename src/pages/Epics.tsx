import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import type { Summary } from "../api/types";

export function EpicsPage({ s }: { s: Summary }) {
  const epics = s.tables.epics ?? [];

  return (
    <div className="space-y-5">
      <Card title="Epics / Initiatives Progress">
        {epics.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/10 p-8 text-center text-sm text-slate-400 dark:text-slate-500">
            No epic grouping available. Check the 'parent' field or epic settings in Jira.
          </div>
        ) : (
          <div className="space-y-3">
            {epics.map((e) => {
              const tone = e.pct >= 80 ? "good" : e.pct >= 50 ? "warn" : "neutral";
              const barColor =
                e.pct >= 80
                  ? "bg-emerald-500"
                  : e.pct >= 50
                  ? "bg-amber-500"
                  : "bg-slate-400 dark:bg-slate-500";
              return (
                <div
                  key={e.name}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-4 animate-slide-up transition-colors hover:bg-slate-100/70 dark:hover:bg-white/[0.05]"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="text-sm font-semibold text-slate-800 dark:text-white truncate">{e.name}</div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {e.done}/{e.total}
                      </span>
                      <Badge tone={tone}>{`${e.pct}%`}</Badge>
                    </div>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all duration-500 ease-out`}
                      style={{ width: `${Math.min(e.pct, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
