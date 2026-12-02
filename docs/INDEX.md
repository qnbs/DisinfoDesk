# DisinfoDesk — Documentation index

Central entry points for people and agents (in addition to `README.md`, `PRD.md`, `instructions.md`).
Documentation is written in English; German appears only in the German part of `README.md` and in the German locales.

## Contributing and releases

| Document | Topic |
| --- | --- |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Node and pnpm, strict ESLint and TypeScript, tests, Lighthouse, CI, security, graphify |
| [release_checklist.md](./release_checklist.md) | Executable release gates |
| [releases/](./releases/) | Release notes per version, derived from the changelog |
| [CONTENT_AUDIT.md](./CONTENT_AUDIT.md) | The content inventory (theories, authors, media); `scripts/audit-content.mjs` |
| [CONTENT_SCHEMA.md](./CONTENT_SCHEMA.md) | Theory schema v1/v2, validation, migration v4→v5 |

## Architecture and data

| Document | Topic |
| --- | --- |
| [INDEXEDDB.md](./INDEXEDDB.md) | IndexedDB schema, encryption, performance, migrations |
| [I18N_MIGRATION.md](./I18N_MIGRATION.md) | i18next: JSON namespaces, `buildResources`, `useDomainTranslation` |
| [GRAPHIFY_MCP.md](./GRAPHIFY_MCP.md) | Knowledge graph (`graphify-out/`), MCP, CLI, codegraph |

## Audits and status

| Document | Topic |
| --- | --- |
| [CHANGELOG.md](../CHANGELOG.md) | Notable changes per version; source of the release notes |
| [SYSTEM_AUDIT_2026-12-01.md](./SYSTEM_AUDIT_2026-12-01.md) | Current verified findings, baseline and work packages |
| [CREATIVE_AUDIT_2026-12-02.md](./CREATIVE_AUDIT_2026-12-02.md) | What de-slopping removed, classified, and the plan to restore the creative identity |
| [SYSTEM_AUDIT_2026-06-02.md](./SYSTEM_AUDIT_2026-06-02.md) | Historical, superseded: its assessment was wrong |
| [SYSTEM_AUDIT_2026-05-07.md](./SYSTEM_AUDIT_2026-05-07.md) | Historical master plan (P2 hardening) |
| [SYSTEM_AUDIT_2026-03-09.md](./SYSTEM_AUDIT_2026-03-09.md) | Historical snapshot before the move to `apps/web/`; not reliable |

## Agent workspace

| Document | Topic |
| --- | --- |
| [../AGENTS.md](../AGENTS.md) | Quick start for agents, the principle of creative identity, the language rule |
| [../CLAUDE.md](../CLAUDE.md) | Claude Code: architecture, guardrails, commands |
| [../instructions.md](../instructions.md) | Delivery priorities (security > correctness > PRD) |
| [../PRD.md](../PRD.md) | Product requirements and vision |
| `.cursor/rules/*.mdc` | Cursor rules (security, AI, IndexedDB, UI, testing, graphify) |
| `.cursor/mcp.json` | graphify MCP |

## Copilot (GitHub)

- [../.github/copilot-instructions.md](../.github/copilot-instructions.md) — aligned to the `apps/web/` layout (2026-06-02)
