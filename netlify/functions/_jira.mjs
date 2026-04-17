function must(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export function getJiraCfg() {
  return {
    baseUrl: must("JIRA_BASE_URL"),
    email: must("JIRA_EMAIL"),
    token: must("JIRA_API_TOKEN"),
    boardId: Number(process.env.JIRA_BOARD_ID ?? 0),
    projectKey: String(process.env.JIRA_PROJECT_KEY ?? ""),
    storyPointsField: String(process.env.JIRA_STORY_POINTS_FIELD ?? "customfield_10016"),
    // Workstream field (single or multi-select). Default aligns with your request.
    workstreamField: String(process.env.JIRA_WORKSTREAM_FIELD ?? "customfield_10124"),
    sprintsMax: Number(process.env.JIRA_SPRINTS_MAX ?? 50),
  };
}

function authHeader(email, token) {
  const b64 = Buffer.from(`${email}:${token}`, "utf8").toString("base64");
  return `Basic ${b64}`;
}

export async function jiraGet(cfg, path) {
  const url = `${cfg.baseUrl}${path}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: authHeader(cfg.email, cfg.token),
    },
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Jira GET failed ${res.status} ${res.statusText}: ${path} :: ${txt}`);
  }
  return res.json();
}

export async function getActiveSprint(cfg) {
  const data = await jiraGet(cfg, `/rest/agile/1.0/board/${cfg.boardId}/sprint?state=active`);
  return data?.values?.[0] ?? null;
}

export async function getSprint(cfg, sprintId) {
  return jiraGet(cfg, `/rest/agile/1.0/sprint/${sprintId}`);
}

export async function getBoardSprints(cfg, stateCsv = "active,future,closed") {
  const qs = new URLSearchParams({ state: stateCsv, maxResults: String(cfg.sprintsMax) });
  return jiraGet(cfg, `/rest/agile/1.0/board/${cfg.boardId}/sprint?${qs.toString()}`);
}

export async function getAllSprintIssues(cfg, sprintId, fields) {
  const pageSize = 100;
  let startAt = 0;
  let all = [];

  while (true) {
    const qs = new URLSearchParams({
      startAt: String(startAt),
      maxResults: String(pageSize),
      fields: fields.join(","),
    });
    const page = await jiraGet(cfg, `/rest/agile/1.0/sprint/${sprintId}/issue?${qs.toString()}`);
    all = all.concat(page.issues ?? []);
    startAt += page.maxResults ?? pageSize;
    if (all.length >= (page.total ?? 0)) break;
  }

  return all;
}

export async function searchJql(cfg, jql, fields, maxResults = 200) {
  const qs = new URLSearchParams({
    jql,
    maxResults: String(maxResults),
    fields: fields.join(","),
  });
  return jiraGet(cfg, `/rest/api/3/search?${qs.toString()}`);
}
