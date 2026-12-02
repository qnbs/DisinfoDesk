# Graphify & MCP — Setup, Konfiguration und Betrieb (DisinfoDesk)

Dieses Dokument ist die **kanonische Referenz** für den Knowledge-Graph unter `graphify-out/`, die **Cursor-MCP-Anbindung** (`graphify`-Server) und den **CLI-Fallback**. Agenten-Regeln: `.cursor/rules/860-graphify-master.mdc` (kurz), PRD-/Instructions-Verweise unten.

---

## 1. Zweck

| Komponente | Rolle |
| --- | --- |
| **`graphify-out/graph.json`** | GraphRAG-tauglicher Graph (Knoten, Kanten, Communities, Datei-/Symbol-Metadaten). |
| **`graphify-out/GRAPH_REPORT.md`** | Menschenlesbarer Report (God-Nodes, Communities, Statistik). |
| **`graphify-out/graph.html`** | Interaktive Visualisierung (lokal im Browser öffnen). |
| **`graphify-out/wiki/`** | Optional: Agent-Crawl-Wiki (`index.md` + Community-Artikel), falls mit `graphify … --wiki` erzeugt. |
| **Graphify MCP** | Stdio-Server: Tools `query_graph`, `get_node`, `get_neighbors`, `get_community`, `god_nodes`, `graph_stats`, `shortest_path` über `graph.json`. |
| **Graphify CLI** | `graphify query`, `graphify path`, `graphify explain`, `graphify update` ohne MCP. |

**Team-Politik (Omni-Archive):** Finale Graph-Artefakte unter `graphify-out/` teilen; **`graphify-out/cache/` nicht versionieren** (siehe `.gitignore`).

---

## 2. Voraussetzungen

- **`graphify`** installiert (Paketname PyPI: **`graphifyy`**), typisch via `uv tool install graphifyy` oder `pip install graphifyy`.
- Für **MCP**: Python-Umgebung, in der sowohl **`graphify`** als auch das Paket **`mcp`** importierbar sind (siehe Abschnitt 4).
- Im Repo-Root existiert **`graphify-out/graph.json`** (z. B. nach `graphify update .`).

---

## 3. Graph lokal erzeugen / aktualisieren

```bash
cd /path/to/DisinfoDesk
graphify update .
```

- Inkrementell, **AST-only**, **ohne LLM-Kosten** (laut Graphify-CLI).
- Nach größeren Code- oder Strukturänderungen ausführen, damit MCP und Report zur Codebasis passen.

**Git-Hooks (empfohlen):**

```bash
graphify hook install
```

Installiert u. a. `post-commit` / `post-checkout`-Hooks, die den Graph bei Bedarf neu bauen.

---

## 4. Python-Paket `mcp` (Pflicht für MCP)

Der Server (`python -m graphify.serve`) importiert **`mcp`**. Das ist **nicht** immer in der gleichen Umgebung wie `graphify` enthalten.

**Empfohlen:** `mcp` in dieselbe Python-Umgebung installieren, die die `graphify`-Binary nutzt:

```bash
PY="$(head -1 "$(command -v graphify)" | tr -d '#!')"
uv pip install mcp --python "$PY"
# alternativ, falls pip im venv vorhanden:
# "$PY" -m pip install mcp
```

**Prüfung:**

```bash
"$PY" -c "import graphify.serve, mcp; print('ok')"
```

---

## 5. Cursor: MCP-Konfiguration

### 5.1 Projektdatei

Datei: **`.cursor/mcp.json`**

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

- **`${workspaceFolder}`** wird von Cursor in Pfade aufgelöst ([Interpolation](https://cursor.com/docs/context/mcp)).
- Nach Änderungen: **Cursor neu starten** oder MCP neu laden.
- **Logs:** Ausgabebereich „MCP Logs“ bei Verbindungs- oder Toolfehlern.

### 5.2 Launcher-Skript

Datei: **`scripts/graphify-mcp.sh`**

Auflösung der Python-Runtime (in dieser Reihenfolge):

1. Umgebungsvariable **`GRAPHIFY_PYTHON`** (absoluter Pfad zu `python`), wenn gesetzt.
2. Python aus dem **Shebang** der `graphify`-Executable (typisch UV-Tool-venv).
3. **`uv tool run --with graphifyy --with mcp python -m graphify.serve …`** — funktioniert ohne manuelles `mcp` im Tool-Venv, Start oft **langsamer**.

Das Skript beendet sich mit Fehlermeldung, wenn **`graphify-out/graph.json`** fehlt.

### 5.3 Manuelles Starten (ohne Cursor)

Vom Repo-Root (Pfad zur `graph.json` ggf. absolut):

```bash
python -m graphify.serve graphify-out/graph.json
```

---

### 5.4 Claude Code

`.mcp.json` im Projektroot startet denselben Launcher; der Pfad ist relativ zum Projektroot. Claude Code fragt beim
ersten Start, ob der Projekt-Server verwendet werden darf.

```json
{ "mcpServers": { "graphify": { "type": "stdio", "command": "bash", "args": ["scripts/graphify-mcp.sh"] } } }
```

Ab graphify 0.9.12x legt `graphify update .` neben den drei Ausgaben Zustandsdateien an (`graphify-out/.graphify_*`,
`graphify-out/manifest.json`). Sie gelten nur lokal und stehen in `.gitignore`; committet werden weiterhin nur
`GRAPH_REPORT.md`, `graph.json` und `graph.html`. Dieselbe Version aktualisiert beim Lauf auch den installierten
graphify-Skill (abschaltbar mit `GRAPHIFY_NO_AUTO_REFRESH=1`).

## 6. Exponierte MCP-Tools (graphifyy ≥ 0.5)

| Tool | Kurzbeschreibung |
| --- | --- |
| `query_graph` | BFS/DFS-Traversierung ab zur Frage passender Knoten; Parameter u. a. `question`, `mode` (`bfs`/`dfs`), `depth`, `token_budget`. |
| `get_node` | Details zu einem Knoten: `label` (Name/ID). |
| `get_neighbors` | Nachbarn inkl. Kanten: `label`, optional `relation_filter`. |
| `get_community` | Alle Knoten einer Community: `community_id`. |
| `god_nodes` | Stärkst vernetzte Kern-Knoten: optional `top_n`. |
| `graph_stats` | Knoten-/Kanten-/Community-Zahlen, Confidence-Anteile. |
| `shortest_path` | Kürzester Pfad: **`source`**, **`target`**, optional `max_hops`. |

**CLI-Äquivalente (ohne MCP):** `graphify query "…"`, `graphify path "A" "B"`, `graphify explain "…"`.

---

## 7. Kanten-Typen und Vertrauen

Kanten tragen u. a. **`confidence`**: `EXTRACTED`, `INFERRED`, `AMBIGUOUS`.

- **EXTRACTED** bevorzugt gegenüber **INFERRED**; letztere im Quellcode verifizieren.
- **`graph_stats`** gibt prozentuale Verteilung aus.

---

## 8. Troubleshooting

| Symptom | Maßnahme |
| --- | --- |
| MCP startet nicht, „graph.json fehlt“ | `graphify update .` im Projektroot. |
| `ImportError: mcp` / `mcp not installed` | Abschnitt 4 (Installation in Graphify-Python). |
| `graphify` nicht auf PATH | `uv tool install graphifyy` oder PATH setzen; oder `GRAPHIFY_PYTHON` auf ein Python mit installiertem `graphifyy`+`mcp`. |
| Langsamer MCP-Start | Direktes `mcp` im gleichen venv wie `graphify` statt reinem `uv tool run`-Fallback. |
| Windows ohne Bash | `mcp.json` anpassen: `command` auf passendes `python`, `args`: `["-m","graphify.serve","${workspaceFolder}/graphify-out/graph.json"]`. |
| Doppelte Regeln nach `graphify cursor install` | `graphify.mdc` kann überschrieben werden; im Repo: Verweis-Datei + **`860-graphify-master.mdc`** als Kanon (siehe `.cursor/rules/graphify.mdc`). |

---

## 9. CI/CD

- Die **Standard-Pipeline** (Lint, Test, Build, Deploy) **benötigt** Graphify nicht.
- Optional: manueller Workflow **`.github/workflows/graphify-graph.yml`** — regeneriert den Graph in GitHub Actions und lädt `graphify-out/` als Artefakt hoch (z. B. für Reviews ohne lokales Python).

---

## 10. Verwandte Dateien und Regeln

| Pfad | Inhalt |
| --- | --- |
| `.cursor/rules/860-graphify-master.mdc` | Verbindlicher Graphify-first-Workflow für Agenten. |
| `.cursor/rules/850-mcp-and-prd.mdc` | MCP + PRD-Bezug. |
| `.cursor/mcp.json` | Cursor MCP Server `graphify`. |
| `scripts/graphify-mcp.sh` | Stdio-Launcher. |
| `CLAUDE.md` / Root-Policies | Graphify-Omni-Archive-Hinweise (falls vorhanden). |

---

## 11. Produkt- und Lieferdokumente

- **`CONTRIBUTING.md`** — Mitwirkung, `tsconfig`/Typecheck, Lighthouse-Budgets, CI-Matrix, Security.
- **`instructions.md`** — operative Norm; MCP-Nutzung und Graphify-Verweise.
- **`PRD.md`** — strategischer Rahmen; optionaler Verweis auf Entwickler-Tooling.
- **`docs/release_checklist.md`** — optionaler Check bei Architektur-/Graph-Relevanz.

---

*Letzte inhaltliche Ausrichtung: Graphify MCP für Cursor (stdio), graphifyy CLI v0.5.x, Paket `mcp` für den Server.*

## 12. codegraph (lokaler Symbol-Index, ergänzend)

graphify beschreibt die Architektur (Communities, zentrale Knoten) und wird committet. [codegraph](https://github.com/colbymchenry/codegraph)
ergänzt einen lokalen SQLite-Index der Symbole und Aufrufpfade, den Agenten über das MCP-Werkzeug `codegraph_explore`
abfragen.

- Einrichten: `codegraph init` im Projektroot baut `.codegraph/` in einem Schritt (Stand 2026-12-02: 305 Dateien,
  4.117 Knoten, 10.037 Kanten, 26 s auf zwei Kernen).
- Aktuell halten: Der MCP-Server gleicht Änderungen selbst ab. `codegraph status` zeigt ausstehende Dateien,
  `codegraph sync` holt sie von Hand nach.
- `.codegraph/` ist lokal und steht in `.gitignore`. Die MCP-Anbindung ist eine Einstellung der jeweiligen Person
  (`codegraph install`), nicht des Repos.
- Telemetrie: `codegraph telemetry off` (oder `DO_NOT_TRACK=1`) schaltet sie ab.
- Werkzeugversionen werden wie Abhängigkeiten erst übernommen, wenn sie mindestens 72 Stunden alt sind.
