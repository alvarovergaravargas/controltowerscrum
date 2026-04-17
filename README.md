# Jira Scrum Command Center (React + Netlify Functions)

Un dashboard tipo *Command Center* para seguimiento ágil (Scrum) conectado a Jira, con:
- Snapshot ejecutivo
- Command Center del Sprint (progreso, burndown aproximado, scope change)
- Flow & Delivery (throughput, aging WIP, lead time aprox.)
- Epics / Initiatives (progreso por épica, top items)
- People (carga por persona)
- Auto refresh cada 5 minutos + refresh manual

> Seguridad: **NO** expongas el token en el frontend. Las llamadas a Jira se hacen desde Netlify Functions.

---

## 1) Requisitos
- Node.js 18+
- Git
- Cuenta de Netlify
- Proyecto Jira Cloud con acceso al board y API token

## 2) Configurar variables de entorno (LOCAL)
1. Copia `.env.example` a `.env`
2. Completa:
   - `JIRA_BASE_URL`
   - `JIRA_EMAIL`
   - `JIRA_API_TOKEN`
   - `JIRA_BOARD_ID`
   - `JIRA_STORY_POINTS_FIELD` (si aplica)

## 3) Correr en local
Opción A (recomendada): **Netlify Dev**
```bash
npm i
npx netlify dev
```

Opción B: solo Vite (UI) — *requiere que /api/* funcione; recomendado usar Netlify Dev.*
```bash
npm i
npm run dev
```

## 4) Encontrar el campo de Story Points (helper)
Esto imprime el campo que “parece” story points:
```bash
node scripts/find-story-points.mjs
```

## 5) Deploy en Netlify (CI desde GitHub)
1. Sube este repo a GitHub
2. En Netlify: **New site from Git**
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
4. En Netlify → Project configuration → Environment variables:
   - agrega las variables del `.env` (pero NO subas el .env al repo)

---

## Endpoints internos
- `GET /api/health`
- `GET /api/sprints?state=active,future,closed`
- `GET /api/summary?sprintId=123&force=1`

---

## License
MIT
