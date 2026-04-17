import React from "react";
import { RefreshCcw, Sun, Moon, Menu, Wifi, WifiOff } from "lucide-react";
import { Button } from "../ui/button";
import { useTheme } from "../ThemeContext";
import type { Sprint } from "../api/types";

type RefreshMode = "cached" | "force";

export function Topbar({
  sprint,
  sprints,
  sprintId,
  setSprintId,
  onRefresh,
  isFetching,
  generatedAt,
  onMenuClick,
}: {
  sprint?: Sprint;
  sprints?: Sprint[];
  sprintId?: number;
  setSprintId: (id?: number) => void;
  onRefresh: (mode: RefreshMode) => void;
  isFetching: boolean;
  generatedAt?: string;
  onMenuClick: () => void;
}) {
  const [mode, setMode] = React.useState<RefreshMode>("cached");
  const { theme, toggle } = useTheme();

  const updatedLabel = React.useMemo(() => {
    if (!generatedAt) return null;
    const d = new Date(generatedAt);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `${diffH}h ago`;
    return d.toLocaleDateString();
  }, [generatedAt]);

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 bg-white/80 dark:bg-surface-950/80 backdrop-blur-xl px-4 lg:px-6 py-3">
      {/* Left: menu + sprint info */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-400"
        >
          <Menu size={20} />
        </button>

        <div>
          <div className="text-base font-bold tracking-tight text-slate-800 dark:text-white">
            {sprint ? sprint.name : "Loading…"}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            {sprint?.state && (
              <span
                className={`
                  inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide
                  ${sprint.state === "active"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : sprint.state === "closed"
                    ? "text-slate-500 dark:text-slate-400"
                    : "text-amber-600 dark:text-amber-400"
                  }
                `}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${
                  sprint.state === "active" ? "bg-emerald-500" : sprint.state === "closed" ? "bg-slate-400" : "bg-amber-500"
                }`} />
                {sprint.state}
              </span>
            )}
            {updatedLabel && (
              <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                <Wifi size={10} />
                {updatedLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Sprint selector */}
        <select
          value={sprintId ?? ""}
          onChange={(e) => setSprintId(e.target.value ? Number(e.target.value) : undefined)}
          className="
            rounded-xl border px-3 py-2 text-sm font-medium
            bg-slate-50 dark:bg-white/[0.06]
            border-slate-200 dark:border-white/10
            text-slate-700 dark:text-slate-200
            focus:outline-none focus:ring-2 focus:ring-accent/30
          "
          title="Select sprint"
        >
          <option value="">Active sprint</option>
          {(sprints ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              [{s.state}] {s.name}
            </option>
          ))}
        </select>

        {/* Refresh mode */}
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as RefreshMode)}
          className="
            rounded-xl border px-3 py-2 text-sm font-medium
            bg-slate-50 dark:bg-white/[0.06]
            border-slate-200 dark:border-white/10
            text-slate-700 dark:text-slate-200
            focus:outline-none focus:ring-2 focus:ring-accent/30
          "
          title="Refresh mode"
        >
          <option value="cached">Cached</option>
          <option value="force">Force</option>
        </select>

        {/* Refresh button */}
        <Button onClick={() => onRefresh(mode)} disabled={isFetching}>
          <RefreshCcw size={15} className={isFetching ? "animate-spin" : ""} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>

        {/* Theme toggle */}
        <button
          onClick={toggle}
          className="
            p-2 rounded-xl border transition-all duration-200
            border-slate-200 dark:border-white/10
            bg-slate-50 dark:bg-white/[0.06]
            hover:bg-slate-100 dark:hover:bg-white/10
            text-slate-600 dark:text-slate-300
          "
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
