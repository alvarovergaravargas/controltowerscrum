import { Card } from "../ui/card";
import { SectionTitle } from "../ui/sectionTitle";
import { Badge } from "../ui/badge";
import type { Summary } from "../api/types";
import { Activity, Clock, AlertTriangle, Lightbulb } from "lucide-react";

export function FlowPage({ s }: { s: Summary }) {
  const k = s.kpis;

  return (
    <div className="space-y-5">
      <Card title="Flow Metrics">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FlowCard
            icon={<Activity size={18} />}
            title="Throughput"
            subtitle="Issues completed"
            iconColor="text-emerald-600 dark:text-emerald-400"
            iconBg="bg-emerald-50 dark:bg-emerald-500/15"
          >
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Last 14 days</span>
                <span className="font-bold text-slate-800 dark:text-white">{k.throughput14d}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Last 30 days</span>
                <span className="font-bold text-slate-800 dark:text-white">{k.throughput30d}</span>
              </div>
              {k.throughput14d > 0 && k.throughput30d > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-white/10">
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    Velocity ratio:{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {((k.throughput14d / 14) / (k.throughput30d / 30) * 100).toFixed(0)}%
                    </span>
                    {" "}of 30d avg
                  </span>
                </div>
              )}
            </div>
          </FlowCard>

          <FlowCard
            icon={<AlertTriangle size={18} />}
            title="Aging WIP"
            subtitle="Items stale by 'updated' timestamp"
            iconColor="text-amber-600 dark:text-amber-400"
            iconBg="bg-amber-50 dark:bg-amber-500/15"
          >
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Over 3 days</span>
                <Badge tone={k.agingWip.over3d > 0 ? "warn" : "good"}>{String(k.agingWip.over3d)}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Over 7 days</span>
                <Badge tone={k.agingWip.over7d > 0 ? "bad" : "good"}>{String(k.agingWip.over7d)}</Badge>
              </div>
            </div>
          </FlowCard>

          <FlowCard
            icon={<Clock size={18} />}
            title="Lead Time"
            subtitle="Created → Resolved (done only)"
            iconColor="text-blue-600 dark:text-blue-400"
            iconBg="bg-blue-50 dark:bg-blue-500/15"
          >
            <div className="text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Average</span>
                <span className="text-lg font-extrabold text-slate-800 dark:text-white">
                  {k.avgLeadTimeDays === null ? "—" : `${k.avgLeadTimeDays.toFixed(1)}d`}
                </span>
              </div>
            </div>
          </FlowCard>

          <FlowCard
            icon={<Lightbulb size={18} />}
            title="Daily Insights"
            subtitle="What to watch in daily standup"
            iconColor="text-violet-600 dark:text-violet-400"
            iconBg="bg-violet-50 dark:bg-violet-500/15"
          >
            <div className="space-y-2 text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
              <InsightRow
                alert={k.agingWip.over3d > 2}
                text="High WIP + high aging → risk of bottleneck."
              />
              <InsightRow
                alert={k.scopeChange.added > 3}
                text="Throughput drops + scope rises → sprint becomes uncertain."
              />
              <InsightRow
                alert={k.unassigned > 2}
                text="Many unassigned → lack of ownership or grooming."
              />
            </div>
          </FlowCard>
        </div>
      </Card>
    </div>
  );
}

function FlowCard({
  icon,
  title,
  subtitle,
  iconColor,
  iconBg,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  iconColor: string;
  iconBg: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-4 animate-slide-up">
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-8 h-8 rounded-lg ${iconBg} ${iconColor} flex items-center justify-center`}>
          {icon}
        </div>
        <div>
          <div className="text-sm font-bold text-slate-800 dark:text-white">{title}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</div>
        </div>
      </div>
      {children}
    </div>
  );
}

function InsightRow({ alert, text }: { alert: boolean; text: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${alert ? "bg-amber-500" : "bg-slate-300 dark:bg-slate-600"}`} />
      <span className={alert ? "font-medium text-amber-700 dark:text-amber-300" : ""}>{text}</span>
    </div>
  );
}
