export function Badge({
  children,
  tone = "neutral",
}: {
  children: string;
  tone?: "neutral" | "good" | "warn" | "bad";
}) {
  const styles: Record<string, string> = {
    neutral:
      "bg-slate-100 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300",
    good:
      "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300",
    warn:
      "bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/25 text-amber-700 dark:text-amber-300",
    bad:
      "bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles[tone]}`}
    >
      {children}
    </span>
  );
}
