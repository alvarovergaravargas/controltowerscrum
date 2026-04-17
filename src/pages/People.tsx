import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import type { Summary } from "../api/types";
import { User } from "lucide-react";

export function PeoplePage({ s }: { s: Summary }) {
  const a = s.tables.assignees ?? [];
  const maxWip = Math.max(...a.map((p) => p.wip), 1);

  return (
    <div className="space-y-5">
      <Card title="People · Load & WIP">
        {a.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/10 p-8 text-center text-sm text-slate-400 dark:text-slate-500">
            No people data available.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {a.map((p) => {
              const loadPct = Math.round((p.wip / maxWip) * 100);
              const loadTone = p.wip >= 5 ? "bad" : p.wip >= 3 ? "warn" : "good";
              const barColor = p.wip >= 5 ? "bg-rose-500" : p.wip >= 3 ? "bg-amber-500" : "bg-emerald-500";

              return (
                <div
                  key={p.name}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-4 animate-slide-up transition-colors hover:bg-slate-100/70 dark:hover:bg-white/[0.05]"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full bg-accent/10 dark:bg-accent/15 flex items-center justify-center text-accent-600 dark:text-accent-400">
                      <User size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-800 dark:text-white truncate">{p.name}</div>
                      <Badge tone={loadTone}>
                        {p.wip >= 5 ? "Overloaded" : p.wip >= 3 ? "High load" : "Balanced"}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">WIP</span>
                      <span className="font-semibold text-slate-800 dark:text-white">{p.wip}</span>
                    </div>
                    {/* WIP bar */}
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${loadPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Remaining pts</span>
                      <span className="font-semibold text-slate-800 dark:text-white">{p.remainingPoints.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Avg age</span>
                      <span className="font-semibold text-slate-800 dark:text-white">
                        {p.avgAgeDays === null ? "—" : `${p.avgAgeDays.toFixed(1)}d`}
                      </span>
                    </div>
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
