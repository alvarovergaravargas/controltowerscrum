import { Card } from "../ui/card";
import { useTheme } from "../ThemeContext";
import { Sun, Moon, Monitor } from "lucide-react";

export function SettingsPage() {
  const { theme, toggle } = useTheme();

  const envVars = [
    { name: "JIRA_BASE_URL", desc: "Your Jira Cloud instance URL" },
    { name: "JIRA_EMAIL", desc: "Email for API authentication" },
    { name: "JIRA_API_TOKEN", desc: "API token (never expose in frontend)" },
    { name: "JIRA_BOARD_ID", desc: "Scrum board ID" },
    { name: "JIRA_STORY_POINTS_FIELD", desc: "Custom field for story points" },
    { name: "JIRA_WORKSTREAM_FIELD", desc: "Custom field for workstream labels" },
    { name: "JIRA_PROJECT_KEY", desc: "Project key for throughput JQL" },
  ];

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Appearance */}
      <Card title="Appearance">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-800 dark:text-white">Theme</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Switch between light and dark mode.</div>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.06]">
            <button
              onClick={() => theme !== "light" && toggle()}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                theme === "light"
                  ? "bg-white dark:bg-white/15 text-slate-800 dark:text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
              }`}
            >
              <Sun size={14} /> Light
            </button>
            <button
              onClick={() => theme !== "dark" && toggle()}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                theme === "dark"
                  ? "bg-white dark:bg-white/15 text-slate-800 dark:text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
              }`}
            >
              <Moon size={14} /> Dark
            </button>
          </div>
        </div>
      </Card>

      {/* Environment variables */}
      <Card title="Configuration">
        <div className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          This dashboard reads configuration from environment variables in Netlify Functions.
        </div>
        <div className="space-y-2">
          {envVars.map((v) => (
            <div
              key={v.name}
              className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-3"
            >
              <code className="text-xs font-mono font-semibold text-accent-600 dark:text-accent-400 bg-accent/10 dark:bg-accent/15 px-2 py-0.5 rounded-md shrink-0">
                {v.name}
              </code>
              <span className="text-xs text-slate-500 dark:text-slate-400 pt-0.5">{v.desc}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-3 text-xs text-amber-700 dark:text-amber-300">
          <strong>Security:</strong> Never place API tokens in the frontend code. All secrets should remain in Netlify environment variables only.
        </div>
      </Card>
    </div>
  );
}
