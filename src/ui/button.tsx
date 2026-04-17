import React from "react";

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled,
  size = "md",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "accent";
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  const base = "rounded-xl font-semibold transition-all duration-200 border inline-flex items-center justify-center gap-2";
  const sizeClass = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm";

  const variants: Record<string, string> = {
    primary:
      "bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200",
    ghost:
      "bg-transparent hover:bg-slate-100 dark:hover:bg-white/10 border-transparent text-slate-600 dark:text-slate-300",
    accent:
      "bg-accent-500 hover:bg-accent-600 border-accent-500 text-white shadow-sm",
  };

  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${sizeClass} ${variants[variant]} ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      {children}
    </button>
  );
}
