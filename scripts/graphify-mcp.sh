#!/usr/bin/env bash
# Startet den Graphify stdio-MCP-Server für Cursor und Claude Code (liest graphify-out/graph.json).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GRAPH_JSON="${ROOT}/graphify-out/graph.json"

if [[ ! -f "$GRAPH_JSON" ]]; then
  echo "graphify-mcp: Datei fehlt: ${GRAPH_JSON}" >&2
  echo "graphify-mcp: Im Projektroot ausführen: graphify update ." >&2
  exit 1
fi

if [[ -n "${GRAPHIFY_PYTHON:-}" ]]; then
  exec "${GRAPHIFY_PYTHON}" -m graphify.serve "$GRAPH_JSON"
fi

graphify_bin="$(command -v graphify 2>/dev/null || true)"
if [[ -n "${graphify_bin}" && -f "${graphify_bin}" ]]; then
  shebang="$(head -n1 "${graphify_bin}" | sed 's/^#!//' | tr -d '\r')"
  if [[ -x "${shebang}" ]] && "${shebang}" -c "import graphify.serve, mcp" 2>/dev/null; then
    exec "${shebang}" -m graphify.serve "$GRAPH_JSON"
  fi
fi

if command -v uv >/dev/null 2>&1; then
  exec uv tool run --with graphifyy --with mcp python -m graphify.serve "${GRAPH_JSON}"
fi

echo "graphify-mcp: Kein lauffähiges Setup: graphify (mit mcp im gleichen Python) oder uv mit graphifyy+mcp, oder GRAPHIFY_PYTHON setzen." >&2
exit 1
