# Cursor workspace integration

- **Project manifest (always applied):** `.cursor/index.mdc`
- **Modular rules:** `.cursor/rules/*.mdc`; see `902-mdc-activation-modes.mdc`
- **MCP:** `.cursor/mcp.json`, server **`graphify`** → `scripts/graphify-mcp.sh` (needs `graphify-out/graph.json`; run `graphify update .` first). Claude Code reads the same server from `.mcp.json`.
- **User IDE:** global Cursor settings live outside the repository; this repository binds MCP through `mcp.json`.
