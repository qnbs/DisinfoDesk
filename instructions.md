# DisinfoDesk Delivery Instructions

## 1. Purpose of this document

`instructions.md` is the operational norm for people and AI agents.
It turns `PRD.md` into concrete rules for implementation, review and release.

## 2. Order of priority in conflicts

1. Security and data integrity
2. Correctness and determinism
3. Product requirements from `PRD.md`
4. Performance and developer experience

## 3. Way of working (implementation)

- Read the relevant section of the PRD before larger changes.
- Sketch the impact before changing the architecture or modules.
- Change only the files that need it; no untargeted sweeping refactors.
- Respect existing patterns before introducing new ones.

## 4. Security and secret policy

- No API keys, tokens or credentials in code, logs or test snapshots.
- Load secrets only through secure channels (the runtime key vault, controlled environments).
- Validate and sanitize input before it reaches AI calls, the DOM or persistence.
- Error messages are clear for users and technically precise internally, without sensitive details.

## 5. Architecture and code rules

- KISS and DRY are binding guardrails.
- Extract complex logic from the UI (services, utilities, store).
- Split files that are too large or mix responsibilities.
- Always encapsulate external integrations; never spread them across the component tree.

## 6. Testing policy (binding)

- Tests run isolated, reproducible and deterministic.
- Failing tests must not be commented out, silenced or skipped to force CI to pass.
- Mock or stub external dependencies.
- For bug fixes: at least one test that prevents the regression.

## 7. Definition of done

A task is done only when:

- The code compiles and lints in the expected project context.
- The affected tests are written or updated and pass.
- Changes to the architecture or workflows are documented.
- Risks, trade-offs and known remaining points are named openly.

## 8. Pull request and review standard

- Prefer small, clearly focused changes.
- The description answers: problem, solution, risks, test plan.
- Follow [`CONTRIBUTING.md` §11](CONTRIBUTING.md#11-pull-requests) and [the PR template](.github/PULL_REQUEST_TEMPLATE.md) for exact-head qualification, complete review-surface checks, visual evidence, privacy, and resource-aware verification.
- Use the active repository ruleset for required checks and approvals; verify all required checks against the final head SHA after the last push. Never treat stale results as green or bypass a required rule.
- Sign commits with the existing authorized configuration. Never disclose signing keys, credentials, personal identity details, or private data in public evidence.
- Review focus: security, regressions, data flow, test quality, and whether evidence supports each completion claim.
- When "fast" and "clean" conflict, prefer the maintainable solution.

## 9. Incident and hotfix process

- Understand the cause before a workaround.
- Deliver the smallest safe fix, then plan the lasting one.
- Record what an incident taught in its issue or pull request.
- Secure recurring errors with rules and tests.

## 10. Documentation duty

- Record architecture decisions and open questions in issues and pull requests.
- Reflect product changes within the scope of the PRD in `PRD.md`.
- When a new lasting working norm arises, add a matching `.cursor/rules/*.mdc`.
- Write documentation, code comments and rules in English; German appears only in the German part of `README.md` and in the German locales.
- For contributors and detailed toolchain and CI explanations: `CONTRIBUTING.md`, `docs/INDEX.md`, `docs/I18N_MIGRATION.md` (UI strings).

## 11. MCP, graphify and codegraph (Cursor, agents)

- The **graphify MCP server** is configured for this repository (`.cursor/mcp.json` for Cursor, `.mcp.json` for Claude Code, server `graphify`). Full setup, tool list and troubleshooting: **`docs/GRAPHIFY_MCP.md`** and rule **`860-graphify-master.mdc`**. A local codegraph index (`codegraph init`) adds symbols and call paths.
- Before calling a tool, check its schema or descriptor; never guess parameters.
- No irreversible or production side effects without explicit approval.
- Record results briefly (source, time, relevance).
- Command-line fallback without MCP: `graphify query`, `path`, `explain`; keep the graph current with `graphify update .` or `pnpm run graphify:update`.

## 12. Communication style for implementations

- Short, precise, focused on the implementation.
- No claims without verification.
- Escalate uncertainty early instead of assuming silently.
