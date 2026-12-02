#!/usr/bin/env bash
# Starts the graphify stdio MCP server for Cursor and Claude Code (reads graphify-out/graph.json).
set -euo pipefail
# The versions approved under the 72-hour rule of docs/GRAPHIFY_MCP.md; raise them together with that guide.
GRAPHIFY_SPEC="graphifyy==0.9.122"
MCP_SPEC="mcp==2.3.0"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GRAPH_JSON="${ROOT}/graphify-out/graph.json"

if [[ ! -f "$GRAPH_JSON" ]]; then
  echo "graphify-mcp: file missing: ${GRAPH_JSON}" >&2
  echo "graphify-mcp: run in the repository root: graphify update ." >&2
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
  exec uv tool run --with "${GRAPHIFY_SPEC}" --with "${MCP_SPEC}" python -m graphify.serve "${GRAPH_JSON}"
fi

echo "graphify-mcp: no working setup: install graphify with mcp in the same Python (uv tool install '${GRAPHIFY_SPEC}' --with '${MCP_SPEC}'), install uv, or set GRAPHIFY_PYTHON." >&2
exit 1
