# Cursor workspace integration

- **Projekt-Manifest (Always Apply):** `.cursor/index.mdc`
- **Modulare Regeln:** `.cursor/rules/*.mdc` — siehe `902-mdc-activation-modes.mdc`
- **MCP:** `.cursor/mcp.json` — Server **`graphify`** → `scripts/graphify-mcp.sh` (benötigt `graphify-out/graph.json`; vorher `graphify update .`)
- **User-IDE:** Globale Cursor-Einstellungen liegen außerhalb des Repos; MCP wird hier über `mcp.json` gebunden.
