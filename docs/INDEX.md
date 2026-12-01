# DisinfoDesk — Dokumentationsindex

Zentrale Einstiege für Menschen und Agenten (ergänzend zu `README.md`, `PRD.md`, `instructions.md`).

## Mitwirkung & Release

| Dokument | Thema |
| --- | --- |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Node/pnpm, ESLint/TS strict, Tests, Lighthouse, CI, Security, Graphify |
| [release_checklist.md](./release_checklist.md) | Ausführbare Release-Gates |
| [CONTENT_AUDIT.md](./CONTENT_AUDIT.md) | Content-Bestand (Theorien, Authors, Media); `scripts/audit-content.mjs` |
| [CONTENT_SCHEMA.md](./CONTENT_SCHEMA.md) | Theory-Schema v1/v2, Validierung, Migration v4→v5 |

## Architektur & Daten

| Dokument | Thema |
| --- | --- |
| [INDEXEDDB.md](./INDEXEDDB.md) | IndexedDB-Schema, Verschlüsselung, Performance, Migrationen |
| [I18N_MIGRATION.md](./I18N_MIGRATION.md) | i18next: 24 JSON-Namespaces, `buildResources`, `useDomainTranslation` |
| [GRAPHIFY_MCP.md](./GRAPHIFY_MCP.md) | Knowledge-Graph (`graphify-out/`), Cursor-MCP, CLI |

## Audits & Status

| Dokument | Thema |
| --- | --- |
| [CHANGELOG.md](../CHANGELOG.md) | Notable changes per version; source of the release notes |
| [SYSTEM_AUDIT_2026-12-01.md](./SYSTEM_AUDIT_2026-12-01.md) | Current verified findings, baseline and work packages |
| [SYSTEM_AUDIT_2026-06-02.md](./SYSTEM_AUDIT_2026-06-02.md) | Historisch, überholt: Die Bewertung war falsch |
| [SYSTEM_AUDIT_2026-05-07.md](./SYSTEM_AUDIT_2026-05-07.md) | Historischer Master-Plan (P2-Härtung) |
| [SYSTEM_AUDIT_2026-03-09.md](./SYSTEM_AUDIT_2026-03-09.md) | Pre-`apps/web/`-Migration Snapshot |

## Agent-Workspace

| Dokument | Thema |
| --- | --- |
| [../AGENTS.md](../AGENTS.md) | Cursor Cloud / Agent-Schnellstart |
| [../CLAUDE.md](../CLAUDE.md) | Claude Code: Architektur, Guardrails, Commands |
| [../instructions.md](../instructions.md) | Lieferprioritäten (Security > Correctness > PRD) |
| [../PRD.md](../PRD.md) | Produktanforderungen |
| `.cursor/rules/*.mdc` | Cursor-Regeln (Security, AI, IndexedDB, Testing, Graphify) |
| `.cursor/mcp.json` | Graphify MCP |

## Copilot (GitHub)

- [../.github/copilot-instructions.md](../.github/copilot-instructions.md) — aligned to `apps/web/` layout (2026-06-02)
