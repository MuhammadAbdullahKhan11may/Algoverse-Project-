# Algorithms · Phase 1

Ten graph algorithms, executed step by step. Route: `/app/algorithms/<id>`.

| Category | Algorithms (`id`) |
| --- | --- |
| Shortest Path | Dijkstra (`dijkstra`), Bellman-Ford (`bellman-ford`), Floyd-Warshall (`floyd-warshall`), A* (`a-star`), Bidirectional BFS (`bidirectional-bfs`) |
| Minimum Spanning Tree | Prim (`prim`), Kruskal (`kruskal`), Borůvka (`boruvka`) |
| Graph Analysis | Cycle detection with DFS (`cycle-dfs`) and BFS (`cycle-bfs`) |

There are no code tabs. The Learning Panel has two tabs: the execution steps, and "About" with the idea, data structures, complexity and limits.

## One graph

The module has no graph of its own. `useGraphEditor` of the Graph module holds the graph in the dashboard's memory record `graph`, so a change in either module appears in both. The canvas, the editors and the configuration switches are the Graph module's components.

The algorithms read the graph through `engine/network.js`, which uses `toAdjacencyList`. Floyd-Warshall starts from `toAdjacencyMatrix`, where `null` is a missing edge and `0` is a real weight.

An algorithm never changes the graph. If the graph does not fit, `engine/validation.js` explains why and nothing runs.

## Execution

`execute(id, { graph, source, destination, heuristic })` returns `{ errors, invalid, states, result }`. It does not depend on React.

Each file in `algorithms/` exports `name`, `requires` (its input rules) and `run`. `run` records states with `engine/recorder.js`. A state has the fields of the shared playback and step list (`phase`, `step`, `title`, `summary`, `explanation`, `facts`, `stats`) and these:

| Field | Content |
| --- | --- |
| `nodes`, `edges` | id → role, for example `active`, `visited`, `relaxed`, `rejected`. Meanings and colours: `learning/content.js`, `styles/algorithms.css` |
| `badges` | id → short text at the vertex (distance, f, indegree) |
| `data` | the algorithm's data structures as lists, tables or a matrix |

`components/useExecution.js` gives the states to the shared `usePlayback`. Moving a vertex keeps the current step. Any other change to the graph or the inputs starts a new execution.

To add an algorithm: write its file, and add it to `algorithms/index.js`, `catalog.js`, `learning/content.js`, `learning/examples.js` and the icons in `ArrayDashboard.jsx`. The logic test reports missing texts and unknown roles.

Phase 2 uses this engine and this workspace, too. `../catalog.js` and `../registry.js` join the algorithms of both phases; the sidebar and the components read from there. See `../Phase 2/README.md`.

## Input rules

| Algorithm | Graph | Weights | Inputs |
| --- | --- | --- | --- |
| Dijkstra | any | 0 or more | source |
| Bellman-Ford | any | any | source |
| Floyd-Warshall | any | any | – |
| A* | any | 0 or more | source, destination, h(n) |
| Bidirectional BFS | unweighted | – | source, destination |
| Prim | undirected, weighted | any | start vertex |
| Kruskal, Borůvka | undirected, weighted | any | – |
| Cycle detection | any | ignored | – |

- For the four algorithms that use distances, an unweighted graph counts every edge as 1. The workspace says so.
- An undirected edge can be crossed both ways, so a negative one is a negative cycle for Bellman-Ford and Floyd-Warshall.
- h(n) is either 0 everywhere or entered by the user: whole numbers from 0, and 0 at the destination. A heuristic that is not admissible is accepted, and the result then says whether the path is really the shortest.
- The limits of the Graph module apply: at most 15 vertices, whole weights from -999 to 999, no self-loops, no parallel edges.

## Choices in the implementations

- Dijkstra and A* use a binary heap with one entry per vertex, whose priority can be lowered. A* opens a closed vertex again when it finds a cheaper way.
- Bellman-Ford stops early when a pass changes nothing. Vertices behind a negative cycle get −∞.
- Floyd-Warshall shows one step for each k and one for each improved pair. Pairs without improvement are compared but not shown.
- Bidirectional BFS expands whole levels, so the first meeting gives a shortest path.
- Borůvka decides equal weights by the order of the edges. Otherwise ties could close a cycle.
- BFS cycle detection uses the parent check for undirected graphs and indegrees for directed graphs.

## Tests

`node tests/logic.test.mjs [random graphs per algorithm] [seed]` compares the results with references written separately: every simple path and cycle for distances, every set of edges for spanning trees, reachability for cycles. It also compares the algorithms with each other and checks every recorded step. About 20 seconds for 150.

Results of 2026-12-26: 805,313 checks with 250 rounds (seed 42), 0 failed. The browser checks (steps, playback, editing, 320 to 1440 px, both themes) ran in Chrome with temporary scripts that are not part of the project.

## Limitations

- A dense graph gives many steps: up to about 3,000 for Bellman-Ford with 15 vertices and all edges. One step then takes about 0.2 seconds to draw.
- Cycle detection shows one cycle, not all of them.
- With several equally good results, one is shown.
- As in the Graph module, nothing is saved after a reload, and in crowded graphs lines and labels can touch.

Possible later: undo and saved graphs (Graph module), skipping between passes or phases, comparing two algorithms side by side.
