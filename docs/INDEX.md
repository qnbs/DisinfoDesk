# DisinfoDesk — Documentation index

Start with the [README](../README.md) for the application, installation and development. Repository documentation
is in English. The app's English and German copy lives in [the locale resources](../apps/web/locales/).

## Using and citing DisinfoDesk

| Document | Topic |
| --- | --- |
| [SUPPORT.md](../SUPPORT.md) | Troubleshooting, content corrections and reporting channels |
| [METHODOLOGY.md](METHODOLOGY.md) | How to interpret catalog references, editorial labels, AI analysis, simulation and fiction |
| [CITATION.cff](../CITATION.cff) | Software attribution. Record the tag or exact commit you used. |
| [SECURITY.md](../SECURITY.md) | Supported versions, private reports and security boundaries |
| [Dataset style guide](../apps/web/data/STYLE_GUIDE.md) | Editorial rules for the English and German catalog |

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
| [SYSTEM_AUDIT_2026-12-01.md](./SYSTEM_AUDIT_2026-12-01.md) | Dated technical baseline and work packages. See linked issues for current dispositions. |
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
| [PRODUCT.md](./PRODUCT.md) | One page: whom the app serves and what it must never do |
| [DESIGN.md](./DESIGN.md) | One page: the rules for look, language and behaviour |
| [Cursor rules](../.cursor/rules/) and [manifest](../.cursor/index.mdc) | Scoped rules for security, AI, IndexedDB, UI, testing and Graphify |
| [Cursor setup](../.cursor/README.md) and [MCP configuration](../.cursor/mcp.json) | IDE tooling and paths |

## Copilot (GitHub)

- [Copilot instructions](../.github/copilot-instructions.md) describe the application layout and boundaries.

## Inventory and review triggers

The inventory starts at [`b2f71c2`](https://github.com/qnbs/DisinfoDesk/tree/b2f71c2cdc02dfa8236e523897bbd2011daa595e).
The documents listed above and the groups below cover root and nested Markdown and the scoped Cursor rules.
The [documentation epic](https://github.com/qnbs/DisinfoDesk/issues/194) owns the ongoing work, with scope and
dispositions tracked in [#286](https://github.com/qnbs/DisinfoDesk/issues/286).

| Documents | Audience and maintenance | Status, authority and review trigger |
| --- | --- | --- |
| README, SUPPORT, CODE_OF_CONDUCT, SECURITY, CITATION | Users, contributors and maintainers | Public entry points. README tracks deployed capabilities and checked-in scripts, Security and Conduct own reporting policy, and CFF owns citation metadata. Review with capability, distribution or policy changes. |
| CONTRIBUTING, instructions, AGENTS, CLAUDE, Copilot instructions, Cursor manifest and rules | Contributors and agents | Operational guidance with intentional overlap. Link to the authoritative policy and code instead of maintaining separate workflow or provider tables in each guide. Review changes in commands, architecture and policy with the scoped owner. |
| PRD and the [Cursor plans](../.cursor/plans/) | Maintainers and agents | PRD records product intent. The two Cursor plans cover past toolchain work. Preserve them as history and consult current manifests, CONTRIBUTING and linked issues for status. |
| CHANGELOG, [release notes](releases/), checklist, [release template](../.github/RELEASE_TEMPLATE.md) | Users and release maintainers | CHANGELOG owns change history. Version notes derive from it and record checks for their tags. Review the checklist and template when the real release gates change, and preserve the historical receipts. |
| INDEX, INDEXEDDB, I18N_MIGRATION, GRAPHIFY_MCP | Contributors and maintainers | Current navigation and technical references. Storage code, locale tests and the MCP configuration are authoritative for behavior. Review with schema, toolchain and routing changes. |
| CONTENT_SCHEMA, CONTENT_AUDIT, METHODOLOGY and dataset style guide | Researchers, editors and maintainers | Schema code defines accepted records, the audit records an inventory, and methodology and the style guide explain interpretation and editorial policy. Regenerate inventory from the audit script when catalog data changes. |
| System and creative audits | Maintainers and reviewers | Dated evidence. Keep superseded conclusions visible as historical; record current findings and delivery evidence in their canonical issues. |
| [Graph report](../graphify-out/GRAPH_REPORT.md) | Contributors and agents | Generated from source. Regenerate for code changes under the graph's guidance. |
| [PR template](../.github/PULL_REQUEST_TEMPLATE.md) and [issue forms](../.github/ISSUE_TEMPLATE/) | Contributors and reviewers | Review and reporting entry points. Review if validation, ownership or routing changes. |
