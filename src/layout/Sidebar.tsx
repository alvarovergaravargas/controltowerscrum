import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Timer,
  GitBranch,
  Layers,
  Users,
  ShieldCheck,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Zap,
  X,
  TrendingUp,
} from "lucide-react";

const items = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/sprint", label: "Sprint", icon: Timer },
  { to: "/flow", label: "Flow", icon: GitBranch },
  { to: "/epics", label: "Epics", icon: Layers },
  { to: "/people", label: "People", icon: Users },
  { to: "/history", label: "History", icon: TrendingUp },
  { to: "/quality", label: "Quality", icon: ShieldCheck },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}) {
  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`
          fixed lg:sticky top-0 z-50 lg:z-auto
          h-screen shrink-0 flex flex-col
          border-r border-slate-200 dark:border-white/10
          bg-white dark:bg-surface-900/80
          backdrop-blur-xl
          transition-all duration-300 ease-in-out
          ${collapsed ? "w-[68px]" : "w-64"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent-500 text-white shrink-0">
            <Zap size={16} />
          </div>
          {!collapsed && (
            <div className="overflow-hidden animate-fade-in">
              <div className="text-sm font-extrabold tracking-tight text-slate-800 dark:text-white truncate">
                Command Center
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 tracking-wide uppercase">
                Scrum · Delivery · Risk
              </div>
            </div>
          )}

          {/* Mobile close */}
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto lg:hidden p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 flex flex-col gap-0.5 overflow-y-auto">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.to === "/"}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                [
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-accent/10 dark:bg-accent/15 text-accent-600 dark:text-accent-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-800 dark:hover:text-slate-200",
                  collapsed ? "justify-center" : "",
                ].join(" ")
              }
              title={collapsed ? it.label : undefined}
            >
              <it.icon size={18} className="shrink-0" />
              {!collapsed && <span className="truncate">{it.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Collapse toggle */}
        <div className="hidden lg:flex px-3 py-3 border-t border-slate-100 dark:border-white/10">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`
              flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium w-full
              text-slate-500 dark:text-slate-400
              hover:bg-slate-100 dark:hover:bg-white/[0.06]
              hover:text-slate-700 dark:hover:text-slate-300
              transition-all duration-200
              ${collapsed ? "justify-center" : ""}
            `}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
