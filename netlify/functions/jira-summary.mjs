import { getJiraCfg, getActiveSprint, getSprint, getAllSprintIssues, searchJql } from "./_jira.mjs";
import { cacheGet, cacheSet } from "./_cache.mjs";

const lastSnapshotBySprint = new Map(); // sprintId -> Set(keys)

function daysBetween(a, b) {
  return (b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24);
}

function dayKey(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toISOString().slice(0, 10);
}

function asLabels(raw) {
  if (!raw) return ["(No workstream)"];

  if (Array.isArray(raw)) {
    const labels = raw
      .map((x) => x?.value ?? x?.name ?? x?.label ?? String(x))
      .filter(Boolean);
    return labels.length ? labels : ["(No workstream)"];
  }

  if (typeof raw === "object") {
    return [raw?.value ?? raw?.name ?? raw?.label ?? "(No workstream)"];
  }

  return [String(raw)];
}

// ✅ EXACT buckets (según tu Jira)
const ISSUE_TYPE_BUCKETS = ["Tarea", "Historia", "Feature", "Request", "Error"];
function bucketIssueTypeExact(issueTypeName) {
  const n = String(issueTypeName ?? "").trim();
  return ISSUE_TYPE_BUCKETS.includes(n) ? n : null;
}

function computeSummary({ sprint, issues, storyPointsField, workstreamField, projectKey, lastSnapshot }) {
  const byStatusCategory = { new: 0, indeterminate: 0, done: 0 };
  let totalPoints = 0;
  let donePoints = 0;

  const now = new Date();

  const byAssignee = new Map(); // name -> { wip, remainingPoints, ages[] }
  const donePointsByDay = {};
  const issueKeys = new Set();

  let blockersCount = 0;
  let unassigned = 0;

  const epicAgg = new Map(); // name -> { total, done }

  // ✅ Status distribution by workstream (statusCategory)
  const wsAgg = new Map(); // workstream -> { new, indeterminate, done }

  // ✅ Issue type distribution
  const issueTypeAgg = new Map(ISSUE_TYPE_BUCKETS.map((b) => [b, 0]));

  // ✅ REAL status by workstream (status.name)
  const wsStatusNameAgg = new Map(); // workstream -> Map(statusName -> count)
  const statusNameTotals = new Map(); // statusName -> total count

  const blockers = [];
  let agingOver3 = 0;
  let agingOver7 = 0;

  for (const it of issues) {
    const key = it.key;
    issueKeys.add(key);

    const f = it.fields ?? {};
    const sp = Number(f?.[storyPointsField] ?? 0) || 0;

    const statusCatKey = f?.status?.statusCategory?.key ?? "new";
    const statusName = f?.status?.name ?? "Unknown";

    // totals by statusName
    statusNameTotals.set(statusName, (statusNameTotals.get(statusName) ?? 0) + 1);

    totalPoints += sp;
    if (byStatusCategory[statusCatKey] === undefined) byStatusCategory[statusCatKey] = 0;
    byStatusCategory[statusCatKey] += 1;

    const isDone = statusCatKey === "done";
    if (isDone) donePoints += sp;

    // issue type distribution
    const typeName = f?.issuetype?.name ?? "";
    const bucket = bucketIssueTypeExact(typeName);
    if (bucket) issueTypeAgg.set(bucket, (issueTypeAgg.get(bucket) ?? 0) + 1);

    // workstreams
    const wsRaw = workstreamField ? f?.[workstreamField] : null;
    const wsLabels = asLabels(wsRaw);

    for (const ws of wsLabels) {
      // statusCategory aggregation
      if (!wsAgg.has(ws)) wsAgg.set(ws, { new: 0, indeterminate: 0, done: 0 });
      const row = wsAgg.get(ws);
      if (row[statusCatKey] === undefined) row[statusCatKey] = 0;
      row[statusCatKey] += 1;

      // ✅ REAL status.name aggregation
      if (!wsStatusNameAgg.has(ws)) wsStatusNameAgg.set(ws, new Map());
      const m = wsStatusNameAgg.get(ws);
      m.set(statusName, (m.get(statusName) ?? 0) + 1);
    }

    // aging WIP
    if (!isDone && f.updated) {
      const age = daysBetween(new Date(f.updated), now);
      if (age >= 3) agingOver3 += 1;
      if (age >= 7) agingOver7 += 1;
    }

    // assignee
    const assignee = f?.assignee?.displayName ?? "Unassigned";
    if (!f?.assignee) unassigned += 1;

    if (!byAssignee.has(assignee)) byAssignee.set(assignee, { wip: 0, remainingPoints: 0, ages: [] });

    if (!isDone) {
      const a = byAssignee.get(assignee);
      a.wip += 1;
      a.remainingPoints += sp;
      if (f.updated) a.ages.push(daysBetween(new Date(f.updated), now));
    } else {
      const dk = dayKey(f?.resolutiondate);
      if (dk) donePointsByDay[dk] = (donePointsByDay[dk] ?? 0) + sp;
    }

    // blockers
    const flagged = f?.flagged === true || (Array.isArray(f?.flagged) && f.flagged.length > 0);
    if (flagged) {
      blockersCount += 1;
      const ageDays = f.updated ? Math.max(0, Math.floor(daysBetween(new Date(f.updated), now))) : 0;
      blockers.push({ key, summary: f.summary ?? "", assignee, ageDays });
    }

    // epic grouping (heurística)
    const epicName = f?.parent?.fields?.summary ?? "No epic";
    if (!epicAgg.has(epicName)) epicAgg.set(epicName, { total: 0, done: 0 });
    const e = epicAgg.get(epicName);
    e.total += 1;
    if (isDone) e.done += 1;
  }

  // scope change
  let added = 0;
  let removed = 0;
  if (lastSnapshot) {
    for (const k of issueKeys) if (!lastSnapshot.has(k)) added += 1;
    for (const k of lastSnapshot) if (!issueKeys.has(k)) removed += 1;
  }

  // burndown cumulative
  const days = Object.keys(donePointsByDay).sort();
  let cumulative = 0;
  const burndown = days.map((d) => {
    cumulative += donePointsByDay[d];
    return { day: d, doneCumulative: Number(cumulative.toFixed(2)) };
  });

  const end = sprint.endDate ? new Date(sprint.endDate) : null;
  const daysRemaining = end ? Math.max(0, Math.ceil(daysBetween(new Date(), end))) : null;

  const completionPct = totalPoints > 0 ? Math.round((donePoints / totalPoints) * 100) : 0;

  const statusCounts = Object.entries(byStatusCategory).map(([k, count]) => ({ key: k, count }));

  // statusByWorkstream (statusCategory) top 12 + Other
  let statusByWorkstream = Array.from(wsAgg.entries())
    .map(([workstream, v]) => ({
      workstream,
      new: v.new ?? 0,
      indeterminate: v.indeterminate ?? 0,
      done: v.done ?? 0,
      total: (v.new ?? 0) + (v.indeterminate ?? 0) + (v.done ?? 0),
    }))
    .sort((a, b) => b.total - a.total);

  const MAX_WS = 12;
  if (statusByWorkstream.length > MAX_WS) {
    const head = statusByWorkstream.slice(0, MAX_WS - 1);
    const tail = statusByWorkstream.slice(MAX_WS - 1);
    const other = tail.reduce(
      (acc, r) => {
        acc.new += r.new;
        acc.indeterminate += r.indeterminate;
        acc.done += r.done;
        return acc;
      },
      { workstream: "Other", new: 0, indeterminate: 0, done: 0, total: 0 }
    );
    other.total = other.new + other.indeterminate + other.done;
    statusByWorkstream = [...head, other];
  }

  // ✅ issueTypeDistribution
  const issueTypeDistribution = ISSUE_TYPE_BUCKETS
    .map((bucket) => ({ bucket, count: issueTypeAgg.get(bucket) ?? 0 }))
    .sort((a, b) => b.count - a.count);

  // ✅ REAL status by workstream (status.name) – top statuses + Other (para que sea legible)
  const statusKeysRealBase = Array.from(statusNameTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  const TOP_STATUSES = 10; // ajusta si quieres ver más/menos
  const topStatusKeys = statusKeysRealBase.slice(0, TOP_STATUSES);

  let hasOtherStatus = false;

  let statusByWorkstreamReal = Array.from(wsStatusNameAgg.entries())
    .map(([workstream, map]) => {
      const row = { workstream, total: 0 };

      for (const c of map.values()) row.total += c;

      let sumTop = 0;
      for (const st of topStatusKeys) {
        const c = map.get(st) ?? 0;
        row[st] = c;
        sumTop += c;
      }

      const other = row.total - sumTop;
      if (other > 0) {
        row.Other = other;
        hasOtherStatus = true;
      }

      return row;
    })
    .sort((a, b) => b.total - a.total);

  // top workstreams + aggregated tail
  if (statusByWorkstreamReal.length > MAX_WS) {
    const head = statusByWorkstreamReal.slice(0, MAX_WS - 1);
    const tail = statusByWorkstreamReal.slice(MAX_WS - 1);

    const merged = { workstream: "Other workstreams", total: 0 };
    for (const r of tail) {
      merged.total += r.total;
      for (const st of topStatusKeys) merged[st] = (merged[st] ?? 0) + (r[st] ?? 0);
      if (hasOtherStatus) merged.Other = (merged.Other ?? 0) + (r.Other ?? 0);
    }
    statusByWorkstreamReal = [...head, merged];
  }

  const statusKeysReal = hasOtherStatus ? [...topStatusKeys, "Other"] : topStatusKeys;

  const assignees = Array.from(byAssignee.entries())
    .map(([name, v]) => {
      const avgAge = v.ages.length ? v.ages.reduce((a, b) => a + b, 0) / v.ages.length : null;
      return {
        name,
        wip: v.wip,
        remainingPoints: Number(v.remainingPoints.toFixed(2)),
        avgAgeDays: avgAge === null ? null : Number(avgAge.toFixed(2)),
      };
    })
    .sort((a, b) => b.remainingPoints - a.remainingPoints);

  const epics = Array.from(epicAgg.entries())
    .filter(([name]) => name !== "No epic")
    .map(([name, v]) => {
      const pct = v.total > 0 ? Math.round((v.done / v.total) * 100) : 0;
      return { name, total: v.total, done: v.done, pct };
    })
    .sort((a, b) => b.total - a.total);

  // risks heuristic
  const risks = [];
  if (blockersCount > 0) risks.push({ id: "r1", title: "Blockers detected", severity: "high", detail: `There are ${blockersCount} flagged items. Prioritize unblock actions.` });
  if (unassigned > 0) risks.push({ id: "r2", title: "Unassigned work", severity: unassigned >= 3 ? "med" : "low", detail: `${unassigned} issues are unassigned. Check grooming/ownership.` });
  if (agingOver7 > 0) risks.push({ id: "r3", title: "Aging WIP > 7 days", severity: "med", detail: `${agingOver7} WIP items have not moved for 7+ days (based on 'updated').` });
  if (daysRemaining !== null && daysRemaining <= 3 && completionPct < 80) risks.push({ id: "r4", title: "Sprint at risk", severity: "high", detail: `Only ${daysRemaining} days left and completion is ${completionPct}%. Consider descoping.` });
  if (added + removed >= 5) risks.push({ id: "r5", title: "High scope volatility", severity: "med", detail: `Scope change since last snapshot: +${added} / -${removed}.` });

  return {
    sprint: {
      id: sprint.id,
      name: sprint.name,
      state: sprint.state,
      startDate: sprint.startDate,
      endDate: sprint.endDate,
      goal: sprint.goal ?? "",
    },
    kpis: {
      totalIssues: issues.length,
      byStatusCategory,
      totalPoints: Number(totalPoints.toFixed(2)),
      donePoints: Number(donePoints.toFixed(2)),
      completionPct,
      daysRemaining,
      blockers: blockersCount,
      unassigned,
      scopeChange: { added, removed },
      throughput14d: 0,
      throughput30d: 0,
      avgLeadTimeDays: null,
      agingWip: { over3d: agingOver3, over7d: agingOver7 },
    },
    risks,
    charts: {
      burndown,
      statusCounts,
      statusByWorkstream,
      issueTypeDistribution,
      // ✅ NUEVO
      statusByWorkstreamReal,
      statusKeysReal,
    },
    tables: {
      assignees,
      epics,
      blockers: blockers.sort((a, b) => b.ageDays - a.ageDays),
    },
    _snapshotKeys: Array.from(issueKeys),
  };
}

function averageLeadTimeDays(doneIssues) {
  const times = [];
  for (const it of doneIssues) {
    const f = it.fields ?? {};
    if (!f.created || !f.resolutiondate) continue;
    const d = daysBetween(new Date(f.created), new Date(f.resolutiondate));
    if (Number.isFinite(d) && d >= 0) times.push(d);
  }
  if (!times.length) return null;
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  return avg;
}

export async function handler(event) {
  try {
    const cfg = getJiraCfg();
    if (!cfg.boardId) throw new Error("JIRA_BOARD_ID is missing or invalid.");

    const workstreamField =
      (cfg.workstreamField && String(cfg.workstreamField)) ||
      (process.env.JIRA_WORKSTREAM_FIELD && String(process.env.JIRA_WORKSTREAM_FIELD)) ||
      "customfield_10124";

    const sprintIdParam = event.queryStringParameters?.sprintId;
    const force = event.queryStringParameters?.force === "1";
    const cacheKey = `summary:${cfg.boardId}:${sprintIdParam ?? "active"}`;

    if (!force) {
      const cached = cacheGet(cacheKey);
      if (cached) {
        return {
          statusCode: 200,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ cached: true, ...cached }),
        };
      }
    }

    const active = await getActiveSprint(cfg);
    const sprintId = sprintIdParam ? Number(sprintIdParam) : (active?.id ?? null);
    if (!sprintId) {
      return {
        statusCode: 404,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ error: "No active sprint found and no sprintId provided." }),
      };
    }

    const sprint = await getSprint(cfg, sprintId);

    const fields = [
      "summary",
      "status",
      "assignee",
      "issuetype",
      "priority",
      "created",
      "updated",
      "resolutiondate",
      "parent",
      cfg.storyPointsField,
      workstreamField,
      "flagged",
    ];

    const issues = await getAllSprintIssues(cfg, sprintId, fields);

    const lastSnap = lastSnapshotBySprint.get(sprintId);
    const summary = computeSummary({
      sprint,
      issues,
      storyPointsField: cfg.storyPointsField,
      workstreamField,
      projectKey: cfg.projectKey,
      lastSnapshot: lastSnap,
    });

    lastSnapshotBySprint.set(sprintId, new Set(summary._snapshotKeys));

    if (cfg.projectKey) {
      const q14 = await searchJql(cfg, `project = ${cfg.projectKey} AND statusCategory = Done AND resolved >= -14d`, ["resolutiondate"], 500);
      const q30 = await searchJql(cfg, `project = ${cfg.projectKey} AND statusCategory = Done AND resolved >= -30d`, ["resolutiondate"], 500);
      summary.kpis.throughput14d = q14.issues?.length ?? 0;
      summary.kpis.throughput30d = q30.issues?.length ?? 0;
    }

    const doneIssues = issues.filter((x) => (x.fields?.status?.statusCategory?.key ?? "") === "done");
    summary.kpis.avgLeadTimeDays = averageLeadTimeDays(doneIssues);

    const payload = { generatedAt: new Date().toISOString(), summary };
    cacheSet(cacheKey, payload, 5 * 60 * 1000);

    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cached: false, ...payload }),
    };
  } catch (e) {
    return {
      statusCode: 500,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ error: String(e?.message ?? e) }),
    };
  }
}
