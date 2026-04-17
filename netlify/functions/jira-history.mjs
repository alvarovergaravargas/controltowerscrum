import { getJiraCfg, searchJql } from "./_jira.mjs";
import { cacheGet, cacheSet } from "./_cache.mjs";

/**
 * /api/history?from=2025-01-01&to=2025-12-31&groupBy=week
 *
 * Returns historical task volume per assignee grouped by week or month.
 * Uses JQL "created" + "resolved" date ranges to pull all issues
 * that were either created or resolved within the period.
 */

function weekKey(iso) {
  const d = new Date(iso);
  // ISO week: Monday-based
  const day = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - day);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNum = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}

function monthKey(iso) {
  return iso.slice(0, 7); // "2025-03"
}

function groupKey(iso, groupBy) {
  return groupBy === "month" ? monthKey(iso) : weekKey(iso);
}

function daysBetween(a, b) {
  return (b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24);
}

export async function handler(event) {
  try {
    const cfg = getJiraCfg();
    if (!cfg.projectKey) {
      return {
        statusCode: 400,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ error: "JIRA_PROJECT_KEY is required for history queries." }),
      };
    }

    const qs = event.queryStringParameters ?? {};
    const from = qs.from || defaultFrom();
    const to = qs.to || todayIso();
    const groupBy = qs.groupBy === "month" ? "month" : "week";
    const force = qs.force === "1";

    const cacheKeyStr = `history:${cfg.projectKey}:${from}:${to}:${groupBy}`;

    if (!force) {
      const cached = cacheGet(cacheKeyStr);
      if (cached) {
        return {
          statusCode: 200,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ cached: true, ...cached }),
        };
      }
    }

    // Fetch all issues created OR resolved within the period
    // We need: assignee, created, resolutiondate, status, issuetype
    const fields = ["assignee", "created", "resolutiondate", "status", "issuetype", "summary"];

    // Query 1: issues created in period
    const createdJql = `project = ${cfg.projectKey} AND created >= "${from}" AND created <= "${to}" ORDER BY created ASC`;
    const createdResult = await searchJql(cfg, createdJql, fields, 1000);
    const createdIssues = createdResult.issues ?? [];

    // Query 2: issues resolved in period (may overlap with created)
    const resolvedJql = `project = ${cfg.projectKey} AND resolved >= "${from}" AND resolved <= "${to}" ORDER BY resolved ASC`;
    const resolvedResult = await searchJql(cfg, resolvedJql, fields, 1000);
    const resolvedIssues = resolvedResult.issues ?? [];

    // Merge: deduplicate by key
    const issueMap = new Map();
    for (const it of [...createdIssues, ...resolvedIssues]) {
      issueMap.set(it.key, it);
    }
    const allIssues = Array.from(issueMap.values());

    // ── Aggregation structures ──
    // 1) Volume by assignee over time (created date)
    //    { period: "2025-W12", "Alice": 3, "Bob": 5, ... }
    const volumeByPeriod = new Map(); // period -> Map(assignee -> count)
    const assigneeSet = new Set();

    // 2) Status breakdown per assignee over full range
    //    { assignee: "Alice", created: 10, resolved: 8, open: 2 }
    const assigneeTotals = new Map(); // assignee -> { created, resolved, open }

    // 3) Issue type breakdown per assignee
    const assigneeByType = new Map(); // assignee -> Map(type -> count)

    // 4) Resolution time data per assignee
    const assigneeResolution = new Map(); // assignee -> { times: number[], count: number }

    for (const it of allIssues) {
      const f = it.fields ?? {};
      const assignee = f?.assignee?.displayName ?? "Unassigned";
      assigneeSet.add(assignee);

      const createdDate = f.created ? f.created.slice(0, 10) : null;
      const resolvedDate = f.resolutiondate ? f.resolutiondate.slice(0, 10) : null;
      const isDone = f?.status?.statusCategory?.key === "done";
      const issueType = f?.issuetype?.name ?? "Other";

      // ── Volume by period (based on created date) ──
      if (createdDate && createdDate >= from && createdDate <= to) {
        const pk = groupKey(createdDate, groupBy);
        if (!volumeByPeriod.has(pk)) volumeByPeriod.set(pk, new Map());
        const periodMap = volumeByPeriod.get(pk);
        periodMap.set(assignee, (periodMap.get(assignee) ?? 0) + 1);
      }

      // ── Assignee totals ──
      if (!assigneeTotals.has(assignee)) {
        assigneeTotals.set(assignee, { created: 0, resolved: 0, open: 0 });
      }
      const t = assigneeTotals.get(assignee);
      if (createdDate && createdDate >= from && createdDate <= to) t.created += 1;
      if (resolvedDate && resolvedDate >= from && resolvedDate <= to) t.resolved += 1;
      if (!isDone) t.open += 1;

      // ── Issue type per assignee ──
      if (!assigneeByType.has(assignee)) assigneeByType.set(assignee, new Map());
      const typeMap = assigneeByType.get(assignee);
      typeMap.set(issueType, (typeMap.get(issueType) ?? 0) + 1);

      // ── Resolution time ──
      if (createdDate && resolvedDate) {
        if (!assigneeResolution.has(assignee)) {
          assigneeResolution.set(assignee, { times: [], count: 0 });
        }
        const r = assigneeResolution.get(assignee);
        const days = daysBetween(new Date(createdDate), new Date(resolvedDate));
        if (Number.isFinite(days) && days >= 0) {
          r.times.push(days);
          r.count += 1;
        }
      }
    }

    // ── Build response arrays ──
    const assignees = Array.from(assigneeSet).sort();

    // Timeline data sorted by period
    const periods = Array.from(volumeByPeriod.keys()).sort();
    const timeline = periods.map((period) => {
      const row = { period };
      const periodMap = volumeByPeriod.get(period);
      for (const a of assignees) {
        row[a] = periodMap.get(a) ?? 0;
      }
      return row;
    });

    // Totals table
    const totals = assignees.map((name) => {
      const t = assigneeTotals.get(name) ?? { created: 0, resolved: 0, open: 0 };
      const r = assigneeResolution.get(name);
      const avgResolutionDays =
        r && r.times.length > 0
          ? Number((r.times.reduce((a, b) => a + b, 0) / r.times.length).toFixed(1))
          : null;

      // Issue types for this assignee
      const typeMap = assigneeByType.get(name) ?? new Map();
      const types = {};
      for (const [typeName, count] of typeMap.entries()) {
        types[typeName] = count;
      }

      return {
        name,
        created: t.created,
        resolved: t.resolved,
        open: t.open,
        avgResolutionDays,
        types,
      };
    }).sort((a, b) => b.created - a.created);

    // Issue type keys (union across all assignees)
    const typeSet = new Set();
    for (const [, typeMap] of assigneeByType) {
      for (const typeName of typeMap.keys()) typeSet.add(typeName);
    }
    const issueTypes = Array.from(typeSet).sort();

    const payload = {
      generatedAt: new Date().toISOString(),
      from,
      to,
      groupBy,
      totalIssues: allIssues.length,
      assignees,
      issueTypes,
      timeline,
      totals,
    };

    cacheSet(cacheKeyStr, payload, 5 * 60 * 1000);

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

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function defaultFrom() {
  const d = new Date();
  d.setMonth(d.getMonth() - 3);
  return d.toISOString().slice(0, 10);
}
