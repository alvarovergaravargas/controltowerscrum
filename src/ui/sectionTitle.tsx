export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-3">
      <div className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100">{title}</div>
      {subtitle && (
        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{subtitle}</div>
      )}
    </div>
  );
}
