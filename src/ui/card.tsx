import React from "react";

export function Card({
  title,
  right,
  children,
  className = "",
  noPad = false,
}: {
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPad?: boolean;
}) {
  return (
    <div
      className={`
        rounded-2xl border
        bg-white dark:bg-white/[0.04]
        border-slate-200 dark:border-white/10
        shadow-card dark:shadow-card-dark
        animate-slide-up
        ${className}
      `}
    >
      {(title || right) && (
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 dark:border-white/10">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 tracking-tight">{title}</h3>
          <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">{right}</div>
        </div>
      )}
      <div className={noPad ? "" : "p-5"}>{children}</div>
    </div>
  );
}
