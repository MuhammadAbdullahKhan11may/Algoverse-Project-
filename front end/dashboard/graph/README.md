# Graph

Builds a graph and shows it in three representations. Route: `/app/graphs/<technique>` with `bfs`, `dfs`, `iterative-dfs` or `recursive-dfs`.

The four traversal techniques are **explanations only**. They change the Learning Panel and nothing else; no algorithm runs here. Their execution belongs to the Algorithms module.

## The graph

`model/graph.js` holds the only copy of the data. The graphical view, the adjacency list and the adjacency matrix are computed from it whenever they are drawn, so they cannot disagree.

```
{ vertices: [{ id, label, x, y }], edges: [{ id, from, to, weight }], directed, weighted, placed, nextId }
```

- `from` and `to` are vertex ids. `x` and `y` run from 0 to 1 and fit every screen size.
- An undirected edge is stored once. Both directions are created by `model/representations.js`.
- `placed` is false while the vertices stand in a circle, and true once positions are chosen by hand.
- All operations are pure functions. They return `{ graph, notice? }` or `{ errors, invalid }`.

An algorithm can start from `toAdjacencyList(graph)` or `toAdjacencyMatrix(graph)`. In the matrix `null` means no edge and `0` is an edge with weight 0, so test cells with `=== null`, never by truthiness. On screen a missing edge is `–` in a weighted graph and `0` in an unweighted one.

The Algorithms module works on this same graph. It reuses `useGraphEditor`, `GraphBuilder`, `GraphConfiguration` and `GraphCanvas`, whose `marks` show an execution step.

## Rules

| Topic | Rule |
| --- | --- |
| Labels | 1 to 5 letters, digits, `-` or `_`; at most 15 vertices. `a` and `A` are the same label. |
| Self-loops | Rejected: the graph is simple. |
| Duplicate edges | Rejected. In an undirected graph A — B and B — A are the same edge; in a directed graph A → B and B → A are two. |
| Weights | Integers from -999 to 999, including 0. |
| Weighted → unweighted | Weights are hidden, not deleted. Edges that never got a weight have the weight 1. |
| Undirected → directed | Each edge points from the vertex entered first to the one entered second. |
| Directed → undirected | Opposite edges are merged after a confirmation; the earlier one keeps its weight. |
| Removing a vertex | Also removes all of its edges. |
| Clear | Empties the graph and keeps the configuration. |
| Reset | Restores the sample graph, the default configuration and the graphical view. The technique stays. |

The graph is remembered while the dashboard is open, also when another module is visited. Reloading the page starts with the sample graph, as in the other modules.

## Files

| Path | Content |
| --- | --- |
| `techniques.js` | the four techniques and their routes, for the dashboard |
| `model/` | data and operations, input rules, vertex positions, list and matrix |
| `visualization/` | the three views; `geometry.js` computes edges and weight labels |
| `components/` | workspace, editors, confirmation, Learning Panel without code tabs |
| `learning/content.js` | texts of the Learning Panel |
| `styles/graph.css` | own styles (`gr-`); everything else is shared, and all colours are Theme tokens |

An edge that would run through a third vertex bends around it. Two vertices cannot be dragged on top of each other.

## Tests

`node tests/logic.test.mjs [random operations] [seed]` checks every rule, then runs random operations and compares the graph and all three representations with a separately written model after each one.

## Limitations

- In a crowded graph a few edges can still touch a third vertex, and weight labels can touch. Moving vertices or "Arrange in a circle" helps.
- A layout made by hand on a wide screen can be tight on a phone.
- No undo, and the graph is not saved after a reload.
