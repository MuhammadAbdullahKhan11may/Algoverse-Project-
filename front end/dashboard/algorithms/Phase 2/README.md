# Algorithms · Phase 2

Seven more graph algorithms in the workspace of Phase 1. Route: `/app/algorithms/<id>`.

| Category | Algorithm | `id` | Graph | Time | Extra space |
| --- | --- | --- | --- | --- | --- |
| Graph Analysis | Cycle Detection using Union-Find | `cycle-union-find` | undirected | O(V + E α(V)) amortized | O(V) |
| Graph Analysis | Topological Sorting using DFS | `topological-dfs` | directed | O(V + E) | O(V + E) with adjacency list |
| Graph Analysis | Kahn's Algorithm | `kahn` | directed | O(V + E) | O(V) |
| Connectivity | Connected Components | `connected-components` | undirected | O(V + E) | O(V) |
| Connectivity | Strongly Connected Components: Kosaraju | `scc-kosaraju` | directed | O(V + E) | O(V + E) |
| Connectivity | Strongly Connected Components: Tarjan | `scc-tarjan` | directed | O(V + E) | O(V) |
| Graph Structure | Bridges and Articulation Points | `bridges` | undirected | O(V + E) | O(V) |

For Union-Find, O(V) prepares the sets and O(E α(V)) is the work on the edges.

## Architecture

Phase 2 contains only what is new. Graph state, canvas, editors, workspace, playback and Learning Panel are those of Phase 1 and the Graph module.

| File | Content |
| --- | --- |
| `algorithms/*.js` | One file per algorithm with `name`, `requires` and `run`, without React |
| `algorithms/order.js`, `algorithms/groups.js` | Final step of both topological sorts, and of the three component algorithms |
| `learning/content.js`, `learning/examples.js` | Texts, legends and example graphs |
| `styles/phase2.css` | Colours for components, bridges and articulation points |
| `catalog.js` | Sidebar entries |
| `../catalog.js`, `../registry.js` | Join both phases. The dashboard loads the first one, the module the second one |

Additions to the Phase 1 engine:

- `validation.js`: the rule `directed: true`, a reason for the direction, and `ignoresWeights` for the note in the workspace.
- `DisjointSet.js`: `pathOf` and `sizeOf` read the structure without compressing paths, so showing a step does not change it.
- `network.js`: `transpose`. A state with `transposed: true` makes the workspace draw the reversed graph, under the title "Transpose graph". The stored graph is never reversed.
- `cycle.js`: `cycleAmong`, moved out of `cycleBfs.js`, finds the cycle for Kahn as well.

## Input rules

- The direction must fit. Otherwise the workspace explains why and what to choose, and nothing runs. The graph is never converted.
- Weighted and unweighted graphs are accepted. Zero and negative weights make no difference.
- An empty graph is refused. A single vertex, isolated vertices and separate parts are fine.
- The limits of the Graph module apply: at most 15 vertices, no self-loops, no parallel edges.

## Choices in the implementations

- Union-Find uses union by size and path compression, and stops at the first cycle.
- With a cycle, neither topological sort offers an order. They show one cycle instead. Kahn's queue keeps the order in which vertices become ready, so the two algorithms can give different valid orders.
- Connected Components uses BFS.
- Tarjan and the search for bridges both have low values, but different ones. Tarjan counts only vertices on its stack.
- Four colours repeat for the components. The number at the vertex (C1, S1, …) is always unique.
- In the search for bridges, a root is judged at the end by its number of children in the DFS tree.

## Tests

`node "tests/logic.test.mjs" [random rounds] [seed]`; each round creates one undirected and one directed graph.

The results are compared with references written separately: reachability for cycles and components, every possible order for topological sorting on small graphs, and removing each edge and each vertex for bridges and articulation points. The algorithms are also compared with each other and with Phase 1, and every step is checked for clean text, unique keys and roles that the legend explains.

Results of 2026-12-26, all with 0 failures:

| Check | Result |
| --- | --- |
| Logic, 700 rounds each with seeds 42 and 2026 | 2,800 random graphs, 2,762,895 checks |
| Logic of Phase 1, test unchanged | 482,429 checks |
| Every step in the browser equals the engine, dark and light | 5,900 checks |
| Input, validation, switching, transpose, empty and single-vertex graphs | 99 checks in each theme |
| 320, 375, 768, 1024 and 1440 px in both themes: overflow, clipping, contrast | 856 checks |

The browser checks ran in Chrome with temporary scripts that are not part of the project.

## Known limitations

- Union-Find and the topological sorts show one cycle, not all of them.
- Only one topological order is shown, even if there are others.
- Long runs: a complete directed graph with 15 vertices gives up to 482 steps. The slider and the step list help to move through them.

## Deferred

- A view of the condensed graph, in which each strongly connected component is one vertex.
- A drawing of the Union-Find trees. Parents are shown in a table.
