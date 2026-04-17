import { getJiraCfg, getBoardSprints } from "./_jira.mjs";
import { cacheGet, cacheSet } from "./_cache.mjs";

export async function handler(event) {
  try {
    const cfg = getJiraCfg();
    const state = event.queryStringParameters?.state ?? "active,future,closed";

    const key = `sprints:${cfg.boardId}:${state}`;
    const cached = cacheGet(key);
    if (cached) {
      return { statusCode: 200, headers: { "content-type": "application/json" }, body: JSON.stringify({ cached: true, ...cached }) };
    }

    const data = await getBoardSprints(cfg, state);
    const payload = { generatedAt: new Date().toISOString(), boardId: cfg.boardId, values: data.values ?? [] };

    cacheSet(key, payload, 5 * 60 * 1000);
    return { statusCode: 200, headers: { "content-type": "application/json" }, body: JSON.stringify({ cached: false, ...payload }) };
  } catch (e) {
    return { statusCode: 500, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: String(e?.message ?? e) }) };
  }
}
