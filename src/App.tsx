import React from "react";
import { Routes, Route } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sidebar } from "./layout/Sidebar";
import { Topbar } from "./layout/Topbar";
import { fetchSprints, fetchSummary } from "./api/client";
import { Overview } from "./pages/Overview";
import { SprintPage } from "./pages/Sprint";
import { FlowPage } from "./pages/Flow";
import { EpicsPage } from "./pages/Epics";
import { PeoplePage } from "./pages/People";
import { QualityPage } from "./pages/Quality";
import { HistoryPage } from "./pages/History";
import { SettingsPage } from "./pages/Settings";
import { KPISkeleton, CardSkeleton } from "./ui/skeleton";

export default function App() {
  const queryClient = useQueryClient();
  const [sprintId, setSprintId] = React.useState<number | undefined>(undefined);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const sprintsQ = useQuery({
    queryKey: ["sprints"],
    queryFn: fetchSprints,
    staleTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const summaryQ = useQuery({
    queryKey: ["summary", sprintId],
    queryFn: () => fetchSummary({ sprintId }),
    staleTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const summary = summaryQ.data?.summary;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-surface-950 text-slate-800 dark:text-slate-100 transition-colors duration-300">
      <div className="flex min-h-screen">
        <Sidebar
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />

        <main className="flex-1 min-w-0">
          <Topbar
            sprint={summary?.sprint}
            sprints={sprintsQ.data?.values}
            sprintId={sprintId}
            setSprintId={setSprintId}
            onRefresh={(mode) => {
              if (mode === "force") {
                queryClient.fetchQuery({
                  queryKey: ["summary", sprintId],
                  queryFn: () => fetchSummary({ sprintId, force: true }),
                });
              } else {
                summaryQ.refetch();
              }
            }}
            isFetching={summaryQ.isFetching}
            generatedAt={summaryQ.data?.generatedAt}
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="p-4 lg:p-6 max-w-[1600px] mx-auto">
            {!summary && !summaryQ.error && (
              <div className="space-y-4 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <KPISkeleton key={i} />
                  ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <CardSkeleton lines={6} />
                  <CardSkeleton lines={5} />
                </div>
              </div>
            )}

            {summaryQ.error && (
              <div className="rounded-2xl border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 p-6 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400 text-lg font-bold">!</div>
                  <div>
                    <div className="text-sm font-bold text-rose-800 dark:text-rose-300">Connection Error</div>
                    <div className="text-sm text-rose-700 dark:text-rose-400 mt-0.5">
                      {(summaryQ.error as any).message}
                    </div>
                    <div className="text-xs text-rose-600/70 dark:text-rose-400/60 mt-1">
                      Check your environment variables in Netlify Functions.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {summary && (
              <div className="animate-fade-in">
                <Routes>
                  <Route path="/" element={<Overview s={summary} />} />
                  <Route path="/sprint" element={<SprintPage s={summary} />} />
                  <Route path="/flow" element={<FlowPage s={summary} />} />
                  <Route path="/epics" element={<EpicsPage s={summary} />} />
                  <Route path="/people" element={<PeoplePage s={summary} />} />
                  <Route path="/quality" element={<QualityPage s={summary} />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Routes>
              </div>
            )}

            {/* History and Settings are independent — accessible even without summary */}
            {!summary && (
              <Routes>
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
