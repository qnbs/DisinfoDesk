# Graphify, codegraph and MCP: setup, configuration and operation

This document is the canonical reference for the knowledge graph in `graphify-out/`, the graphify MCP server for
Cursor and Claude Code, the command-line fallback, and the local codegraph index. The short agent rule is
`.cursor/rules/860-graphify-master.mdc`.

---

## 1. Purpose

| Component | Role |
| --- | --- |
| `graphify-out/graph.json` | The graph: nodes, edges, communities, file and symbol metadata. |
| `graphify-out/GRAPH_REPORT.md` | A readable report: central nodes, communities, statistics, the commit it was built from. |
| `graphify-out/graph.html` | An interactive view; open it locally in a browser. |
| graphify MCP server | A stdio server over `graph.json` (tools in section 6). |
| graphify CLI | `graphify query`, `graphify path`, `graphify explain`, `graphify update`, without MCP. |
| codegraph | A local index of symbols and call paths for agents (section 12). Not committed. |

**Team policy (Omni-Archive):** commit the three final outputs of `graphify-out/`; never commit
`graphify-out/cache/` or the local state files (see `.gitignore`).

---

## 2. Requirements

- `graphify` (PyPI package `graphifyy`), installed with `uv tool install 'graphifyy==0.9.122' --with 'mcp==2.3.0'`.
- For MCP: the package `mcp` in the same Python environment as `graphify` (section 4).
- `graphify-out/graph.json` in the repository root, for example after `graphify update .`.

Tool versions are adopted like dependencies: only once a release is at least 72 hours old. As of 2026-12-02:
graphifyy 0.9.122, mcp 2.3.0, codegraph 1.6.5. The commands in this guide and `scripts/graphify-mcp.sh` pin these
versions; raise them together.

---

## 3. Build or update the graph locally

```bash
cd /path/to/DisinfoDesk
pnpm run graphify:update
```

- Incremental, from the syntax trees only, with no model and no cost.
- Run it after larger changes to code or structure, so that the report and the MCP server match the code.
- The repository wrapper corrects Graphify's generated freshness hint; a different HEAD alone does not establish staleness.
- Since 0.9.12x the command writes local state next to the outputs (`graphify-out/.graphify_*`,
  `graphify-out/manifest.json`); it is ignored. The same versions also refresh the installed graphify skill when they
  run; `GRAPHIFY_NO_AUTO_REFRESH=1` turns that off.

To check whether the committed graph is stale, compare the sources, not the commit: `git diff --stat <commit> -- .
':!graphify-out'` lists what changed since the commit recorded in `GRAPH_REPORT.md`. The report's own hint to compare
`git rev-parse HEAD` is text of graphify; it calls a graph stale as soon as the graph itself is committed.

`graphify hook install` adds git hooks that rebuild the graph after commits and checkouts. It is optional: on a
machine with two cores, a rebuild with a warm cache takes about 30 seconds and 170 MB of memory (2026-12-02).

---

## 4. The Python package `mcp` (required for MCP)

The server (`python -m graphify.serve`) imports `mcp`, which a plain installation of `graphifyy` does not include.
Install both in one tool environment:

```bash
uv tool install 'graphifyy==0.9.122' --with 'mcp==2.3.0'
```

Check:

```bash
PY="$(head -1 "$(command -v graphify)" | tr -d '#!')"
"$PY" -c "import graphify.serve, mcp; print('ok')"
```

---

## 5. MCP configuration

### 5.1 Cursor

File: `.cursor/mcp.json`

```json
{
  "mcpServers": {
    "graphify": {
      "type": "stdio",
      "command": "bash",
      "args": ["${workspaceFolder}/scripts/graphify-mcp.sh"]
    }
  }
}
```

- Cursor resolves `${workspaceFolder}` ([interpolation](https://cursor.com/docs/context/mcp)).
- After a change, restart Cursor or reload MCP. Connection and tool errors appear in the output panel "MCP Logs".

### 5.2 Claude Code

File: `.mcp.json` in the repository root. It starts the same launcher; the path is relative to the root. Claude Code
asks on first use whether the project server may run.

```json
{
  "mcpServers": {
    "graphify": { "type": "stdio", "command": "bash", "args": ["scripts/graphify-mcp.sh"] }
  }
}
```

### 5.3 Launcher

File: `scripts/graphify-mcp.sh`. It resolves the Python runtime in this order:

1. The environment variable `GRAPHIFY_PYTHON` (absolute path to `python`), if set.
2. The Python of the `graphify` executable's shebang (usually the uv tool environment), if it can import `mcp`.
3. `uv tool run --with 'graphifyy==0.9.122' --with 'mcp==2.3.0' python -m graphify.serve …`, which works without `mcp` in the tool
   environment but starts more slowly.

The script exits with a message if `graphify-out/graph.json` is missing.

### 5.4 Manual start

From the repository root:

```bash
python -m graphify.serve graphify-out/graph.json
```

---

## 6. MCP tools (graphifyy 0.9.122)

| Tool | Purpose |
| --- | --- |
| `query_graph` | Traversal from the nodes that match a question; parameters include `question`, `mode` (`bfs`/`dfs`), `depth`, `token_budget`. |
| `get_node` | Details of one node, by `label`. |
| `get_neighbors` | Neighbours with their edges, by `label`; optional `relation_filter`. |
| `get_community` | All nodes of a community, by `community_id`. |
| `get_section` | The text of a Markdown section (a heading with its subsections) or of a whole page. |
| `god_nodes` | The most connected nodes; optional `top_n`. |
| `graph_stats` | Counts of nodes, edges and communities, and the share of each confidence level. |
| `shortest_path` | The shortest path between `source` and `target`; optional `max_hops`. |
| `affected` | Reverse traversal: the nodes a change to a node would affect (callers, importers, referencing files). |
| `list_prs`, `get_pr_impact`, `triage_prs` | Open pull requests with CI and review state and the communities they touch; the impact of one pull request; the actionable ones by review order and conflict risk. These three query GitHub. |

Command-line equivalents without MCP: `graphify query "…"`, `graphify path "A" "B"`, `graphify explain "…"`.

---

## 7. Edge types and confidence

Edges carry a `confidence`: `EXTRACTED`, `INFERRED` or `AMBIGUOUS`.

- Prefer `EXTRACTED` edges; check `INFERRED` ones in the code.
- `graph_stats` reports the share of each.

---

## 8. Troubleshooting

| Symptom | Remedy |
| --- | --- |
| The MCP server does not start: "graph.json missing" | Run `graphify update .` in the repository root. |
| `ImportError: mcp` | Section 4. |
| `graphify` is not on `PATH` | `uv tool install 'graphifyy==0.9.122' --with 'mcp==2.3.0'`, or set `GRAPHIFY_PYTHON` to a Python with `graphifyy` and `mcp`. |
| The MCP server starts slowly | Install `mcp` in the tool environment instead of relying on the `uv tool run` fallback. |
| Windows without Bash | In the MCP configuration, set `command` to a suitable `python` and `args` to `["-m", "graphify.serve", "<repo>/graphify-out/graph.json"]`. |
| Duplicate rules after `graphify cursor install` | `graphify.mdc` can be overwritten; the canonical rule is `860-graphify-master.mdc` (see `.cursor/rules/graphify.mdc`). |

---

## 9. CI/CD

- The standard pipeline (lint, tests, build, deployment) does not need graphify.
- Optional: the manual workflow `.github/workflows/graphify-graph.yml` rebuilds the graph in GitHub Actions and uploads
  `graphify-out/` as an artifact, for reviews without a local Python.

---

## 10. Related files and rules

| Path | Content |
| --- | --- |
| `.cursor/rules/860-graphify-master.mdc` | The graphify-first workflow for agents. |
| `.cursor/rules/850-mcp-and-prd.mdc` | MCP and the PRD. |
| `.cursor/mcp.json`, `.mcp.json` | The graphify MCP server for Cursor and Claude Code. |
| `scripts/graphify-mcp.sh` | The stdio launcher. |
| `CLAUDE.md` | The graphify policy of the repository. |

---

## 11. Product and delivery documents

- `CONTRIBUTING.md`: contribution, typecheck, Lighthouse budgets, CI matrix, security.
- `instructions.md`: operational norms, including MCP and graphify.
- `PRD.md`: the product frame.
- `docs/release_checklist.md`: the release checklist.

---

## 12. codegraph (local symbol index)

graphify describes the architecture (communities, central nodes) and is committed.
[codegraph](https://github.com/colbymchenry/codegraph) adds a local SQLite index of symbols and call paths, which agents
query with the MCP tool `codegraph_explore`.

- Set up: `codegraph init` in the repository root builds `.codegraph/` in one step (2026-12-02: 305 files, 4,117
  nodes, 10,037 edges, 26 s on two cores).
- Keep current: the MCP server syncs changes by itself. `codegraph status` lists pending files; `codegraph sync`
  updates them by hand.
- `.codegraph/` is local and listed in `.gitignore`. The MCP connection is a setting of each person
  (`codegraph install`), not of the repository; it may also add a marked block to the person's agent instructions.
- Telemetry: `codegraph telemetry off` (or `DO_NOT_TRACK=1`) turns it off.
