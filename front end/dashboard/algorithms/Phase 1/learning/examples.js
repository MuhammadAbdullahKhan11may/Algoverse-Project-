/* One small graph per algorithm that shows what is special about it. Loaded only when the user asks for it. */
import { addEdge, addVertex, clearGraph, moveVertex } from '../../../graph/model/graph.js';

const HEXAGON = { A: [0.03, 0.5], B: [0.3, 0.08], C: [0.3, 0.92], D: [0.7, 0.08], E: [0.7, 0.92], F: [0.97, 0.5] };
const TWO_PARTS = { A: [0.05, 0.15], B: [0.42, 0.08], C: [0.08, 0.88], D: [0.45, 0.8], E: [0.75, 0.15], F: [0.95, 0.85] };

/* edges: 'AB4' is an edge from A to B with weight 4. */
const SPECS = {
  dijkstra: { directed: true, weighted: true, spots: HEXAGON, edges: 'AB4 AC2 CB1 BD5 CD8 CE10 DE2 DF6 EF3' },
  'bellman-ford': { directed: true, weighted: true, spots: HEXAGON, edges: 'AB6 AC7 BD5 CB-3 CE9 DF-2 DE0 EF7' },
  'floyd-warshall': { directed: true, weighted: true, spots: { A: [0.1, 0.12], B: [0.9, 0.12], C: [0.9, 0.88], D: [0.1, 0.88] }, edges: 'AB3 BC-2 CD2 DB1 AD5 CA4' },
  'a-star': { directed: false, weighted: true, spots: HEXAGON, edges: 'AB4 AC3 BD5 BC2 CE7 DE1 DF3 EF6', heuristic: { A: 11, B: 8, C: 9, D: 3, E: 4, F: 0 } },
  'bidirectional-bfs': {
    directed: false, weighted: false, edges: 'AB AC BD CE DG EG FG FH GI HI',
    spots: { A: [0.02, 0.5], B: [0.2, 0.1], C: [0.2, 0.9], D: [0.42, 0.1], E: [0.42, 0.9], G: [0.6, 0.5], F: [0.75, 0.05], H: [0.96, 0.15], I: [0.98, 0.65] },
  },
  prim: { directed: false, weighted: true, spots: HEXAGON, edges: 'AB4 AC3 BC1 BD2 CE6 DE5 DF7 EF0' },
  kruskal: { directed: false, weighted: true, spots: HEXAGON, edges: 'AB4 AC3 BC1 BD2 CE6 DE5 DF7 EF0' },
  boruvka: { directed: false, weighted: true, spots: HEXAGON, edges: 'AB4 AC3 BC1 BD2 CE6 DE5 DF7 EF0' },
  'cycle-dfs': { directed: true, weighted: false, spots: TWO_PARTS, edges: 'AB AC CD BD DE EF FD' },
  'cycle-bfs': { directed: true, weighted: false, spots: TWO_PARTS, edges: 'AB AC CD BD DE EF FD' },
};

export const exampleOf = (id) => buildExample(SPECS[id]);

export function buildExample({ directed, weighted, spots, edges, heuristic }) {
  let graph = clearGraph({ directed, weighted });
  const ids = {};
  for (const [label, [x, y]] of Object.entries(spots)) {
    graph = addVertex(graph, label).graph;
    ids[label] = graph.vertices.at(-1).id;
    graph = moveVertex(graph, ids[label], x, y);
  }
  for (const edge of edges.split(' ')) graph = addEdge(graph, { from: ids[edge[0]], to: ids[edge[1]], weight: edge.slice(2) }).graph;
  return { graph, heuristic: heuristic && Object.fromEntries(Object.entries(heuristic).map(([label, h]) => [ids[label], String(h)])) };
}
