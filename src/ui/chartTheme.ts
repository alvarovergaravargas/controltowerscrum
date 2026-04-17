// Chart theme helpers - reads CSS variables for proper theming

export function getTooltipStyle() {
  return {
    contentStyle: {
      background: "var(--tooltip-bg)",
      border: "1px solid var(--tooltip-border)",
      borderRadius: 12,
      boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
      padding: "10px 14px",
    } as React.CSSProperties,
    labelStyle: { color: "var(--tooltip-text)", fontWeight: 600, fontSize: 12 } as React.CSSProperties,
    itemStyle: { color: "var(--text-secondary)", fontSize: 12 } as React.CSSProperties,
  };
}

export const gridStroke = "var(--chart-grid)";

export const chartColors = {
  blue: "#60a5fa",
  indigo: "#818cf8",
  emerald: "#34d399",
  amber: "#fbbf24",
  rose: "#fb7185",
  teal: "#2dd4bf",
  slate: "#94a3b8",
  violet: "#a78bfa",
  pink: "#f472b6",
  cyan: "#22d3ee",
};

export const statusPalette = [
  "#818cf8", "#60a5fa", "#fbbf24", "#34d399", "#fb7185",
  "#2dd4bf", "#a78bfa", "#f472b6", "#22d3ee", "#94a3b8",
];

export const typeColors: Record<string, string> = {
  Tarea: "#94a3b8",
  Historia: "#60a5fa",
  Feature: "#a78bfa",
  Request: "#fbbf24",
  Error: "#fb7185",
};
