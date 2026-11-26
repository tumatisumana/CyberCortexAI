<<<<<<< HEAD
# CyberCortex AI — Frontend

**CyberCortex AI: A Cognitive Multi-Agent Framework for Predictive and Explainable Cyber Defense**

An enterprise-style Security Operations Center (SOC) frontend built with React, TypeScript and Vite. It runs entirely in the browser on a deterministic synthetic dataset, behind a typed API layer that is ready to connect to a Python FastAPI backend.

## Quick start

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
npm run preview    # serve the production build
```

Copy `.env.example` to `.env` to change configuration:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_DEMO_MODE=true     # false = call the backend instead of the bundled dataset
```

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS v4 · React Router · TanStack Query · Zustand · Axios · Recharts · React Flow (`@xyflow/react`) · Cytoscape.js · Framer Motion · jsPDF · Lucide icons

## Modules

| Route | Module | Highlights |
|---|---|---|
| `/` | Overview Dashboard | 6 KPI cards, threat timeline (24h/7d/30d), severity donut, live events, agent activity, recent incidents, ATT&CK overview |
| `/monitoring` | Live Security Monitoring | Simulated event stream, pause/resume, search, severity/source/time filters, auto-updating charts, event drawer |
| `/events` | Security Events & Logs | Advanced search (`user:` `ip:` `device:` `incident:` `mitre:` `type:`), sorting, pagination, raw + normalized JSON, related incidents, CSV export, pipeline stages |
| `/threats` | Threat Detection | 9 threat categories, confidence & risk, ATT&CK mappings, evidence and investigation panel |
| `/incidents`, `/incidents/:id` | Incident Management | Status tabs, filters, 7 detail tabs (Overview, Timeline, Evidence, Related Entities, AI Agent Findings, Attack Path, Recommendations), editable status/assignee, analyst notes |
| `/agents` | Multi-Agent AI Center | 6 agents, React Flow workflow, execution detail and history, **Run Demo Investigation** playback |
| `/knowledge-graph` | Knowledge Graph | Cytoscape graph, zoom/pan, node details, search, type filters, neighbour highlighting, per-incident views |
| `/attack-paths` | Attack Path Analysis | React Flow path, observed vs hypothesised stages, stage details, **Predict Next Possible Stage** (scenario-based) |
| `/threat-intel` | Threat Intelligence | IOC search, type/source/confidence filters, ATT&CK technique panel, linked incidents |
| `/explainable-ai` | Explainable AI | Why flagged, evidence contribution, risk factors, confidence & uncertainty, timeline, analyst feedback |
| `/reports` | Investigation Reports | 14-section preview, print layout, PDF export, JSON download, report filters |
| `/analytics` | Analytics | 8 chart families with range/source/severity filters, data export |
| `/case-study` | Case Study Simulation | Deterministic 10-step healthcare ransomware scenario with progress, timeline, agent activity, risk and final report |
| `/settings` | Settings | Profile, theme & accent, notifications, log display, simulation speed, API configuration, agent configuration |

Global features: collapsible sidebar, mobile navigation, `Ctrl/⌘ + K` global search, notification center, user menu, loading skeletons, empty and error states.

## Project structure

```text
src/
├── components/
│   ├── agents/       Agent workflow graph and metadata
│   ├── charts/       Recharts wrappers (shared palette + tooltip)
│   ├── events/       Event table columns and detail drawer
│   ├── graphs/       Cytoscape knowledge graph, React Flow attack path
│   ├── incidents/    Incident timeline
│   ├── layout/       App shell: sidebar, top bar, search, notifications
│   └── ui/           Card, Badge, Button, DataTable, Drawer/Modal, Tabs, form controls, states
├── data/             Synthetic, cross-linked dataset (events, incidents, threats, IOCs, agents, graph, paths)
├── hooks/            TanStack Query hooks, table state, live stream simulator, agent runner
├── pages/            One file per route
├── services/         Axios client, demo adapter and typed service functions
├── store/            Zustand store (settings, incident edits, notes, notifications, feedback, reports)
├── types/            Domain interfaces
└── utils/            Formatting, analytics, CSV/JSON download, PDF export, report builder
```

## Backend integration

Every service call goes through `resolve(demo, live)` in `src/services/api.ts`. With `VITE_DEMO_MODE=true` the bundled dataset is returned after a short simulated latency; with `false` the typed Axios request is sent to `VITE_API_BASE_URL`.

Proposed contracts (not yet implemented by any backend):

```text
GET    /api/dashboard/overview          GET    /api/knowledge-graph
GET    /api/events                      GET    /api/attack-paths/{incident_id}
GET    /api/events/{id}                 GET    /api/threat-intelligence
GET    /api/threats                     GET    /api/explanations/{incident_id}
GET    /api/incidents                   GET    /api/reports
GET    /api/incidents/{id}              POST   /api/reports/generate
PATCH  /api/incidents/{id}              POST   /api/agents/investigate
GET    /api/agents
```

Response shapes are defined in `src/types/index.ts`. No API keys or secrets are stored in the frontend.

## Data and honesty notes

- **All data is synthetic.** The organisation ("Northwind Health Services") is fictional; IPs use RFC 1918 / RFC 5737 ranges and domains use `.example`. The dataset is generated by a seeded PRNG and is identical on every load.
- **Agent execution is simulated playback** of findings authored for each incident. No LLM is called, and the UI shows result summaries, not model reasoning.
- **Explanations** use authored evidence weights (`demo-weighted-evidence`). They are not SHAP or LIME outputs.
- **Next-stage predictions** are predefined, scenario-based playbook hypotheses, not model predictions.
- **The case study** is inspired by the general context of the 2024 Change Healthcare ransomware incident. Its events are not historical records.
- Incident edits, notes, feedback and generated reports are saved in browser storage only; *Settings → Reset demo state* clears them.
=======
# CyberCortexAI
A cognitive multi-agent AI framework for predictive and explainable cyber defense, designed to automate threat detection, investigation, risk assessment, and security decision-making for SOC analysts.
>>>>>>> f72c1e8c007badb0bb11cba67f4c26a1b2abd4e1
