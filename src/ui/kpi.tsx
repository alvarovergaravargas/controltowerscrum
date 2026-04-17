export function KPI({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`
        rounded-2xl border p-4 animate-slide-up
        ${accent
          ? "bg-accent/10 dark:bg-accent/15 border-accent/20 dark:border-accent/25"
          : "bg-white dark:bg-white/[0.04] border-slate-200 dark:border-white/10 shadow-card dark:shadow-card-dark"
        }
      `}
    >
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div
        className={`
          mt-2 text-2xl font-extrabold tracking-tight
          ${accent ? "text-accent-600 dark:text-accent-400" : "text-slate-800 dark:text-white"}
        `}
      >
        {value}
      </div>
      {sub && (
        <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {sub}
        </div>
      )}
    </div>
  );
}
