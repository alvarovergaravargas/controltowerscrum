/**
 * Helper: prints fields that look like "Story Points".
 * Requires .env present locally (not for production).
 */
import fs from "node:fs";

function loadEnv() {
  if (!fs.existsSync(".env")) return;
  const txt = fs.readFileSync(".env", "utf8");
  for (const line of txt.split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    const k = m[1];
    const v = m[2].replace(/^"(.*)"$/, "$1");
    process.env[k] ??= v;
  }
}
loadEnv();

const baseUrl = process.env.JIRA_BASE_URL;
const email = process.env.JIRA_EMAIL;
const token = process.env.JIRA_API_TOKEN;

if (!baseUrl || !email || !token) {
  console.error("Missing JIRA_BASE_URL / JIRA_EMAIL / JIRA_API_TOKEN in .env");
  process.exit(1);
}

const auth = Buffer.from(`${email}:${token}`, "utf8").toString("base64");
const res = await fetch(`${baseUrl}/rest/api/3/field`, {
  headers: { Accept: "application/json", Authorization: `Basic ${auth}` },
});

if (!res.ok) {
  console.error("Failed:", res.status, res.statusText);
  console.error(await res.text());
  process.exit(1);
}

const fields = await res.json();
const matches = fields.filter((f) => String(f.name).toLowerCase().includes("story") || String(f.name).toLowerCase().includes("point"));
console.log("Candidate fields:");
for (const f of matches) {
  console.log(`- ${f.id} :: ${f.name}`);
}
