# DisinfoDesk — Dokumentationsindex

Zentrale Einstiege für Menschen und Agenten (ergänzend zu `README.md`, `PRD.md`, `instructions.md`).

| Dokument | Thema |
| --- | --- |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Mitwirkung: Node/pnpm, ESLint/TS strict, Tests, Lighthouse (`lighthouserc`/`budget`), CI, Security, Graphify |
| [GRAPHIFY_MCP.md](./GRAPHIFY_MCP.md) | Knowledge-Graph (`graphify-out/`), Cursor-MCP (`graphify`), CLI, Troubleshooting, CI-Hinweis |
| [INDEXEDDB.md](./INDEXEDDB.md) | IndexedDB-Schema, Verschlüsselung, Performance, Migrationen |
| [CONTENT_AUDIT.md](./CONTENT_AUDIT.md) | Bestandsaufnahme der Content-Schicht (Theorien, Authors, Media); auto-generiert via `scripts/audit-content.mjs` |
| [CONTENT_SCHEMA.md](./CONTENT_SCHEMA.md) | Theory-Schemafelder (v1 + v2), Sub-Typen, Validierung, Migration v4→v5 |
| [release_checklist.md](./release_checklist.md) | Ausführbare Release-Gates |
| [SYSTEM_AUDIT_2026-03-09.md](./SYSTEM_AUDIT_2026-03-09.md) | Historischer System-Audit-Snapshot (Punkt-in-Zeit) |

## Cursor / KI-Workspace

- Projekt-Manifest: `.cursor/index.mdc`
- Regeln: `.cursor/rules/*.mdc` (nummeriert: Core, Integration, Architektur, UI, Workflows)
- MCP-Projektkonfiguration: `.cursor/mcp.json`

## Copilot (GitHub)

- `.github/copilot-instructions.md`
