/* Adjacency list and adjacency matrix, computed from the graph. */

/* One row per vertex: [{ vertex, neighbors: [{ vertex, weight, edge }] }], neighbors in the order their edges were added. */
export function toAdjacencyList({ vertices, edges, directed }) {
  const rows = new Map(vertices.map((vertex) => [vertex.id, { vertex, neighbors: [] }]));
  const link = (from, to, e) => rows.get(from).neighbors.push({ vertex: rows.get(to).vertex, weight: e.weight, edge: e.id });
  for (const e of edges) {
    link(e.from, e.to, e);
    if (!directed) link(e.to, e.from, e);
  }
  return [...rows.values()];
}

/* cells[row][column] is the weight, or 1 in an unweighted graph; null means no edge, so that 0 can be a weight. */
export function toAdjacencyMatrix({ vertices, edges, directed, weighted }) {
  const index = new Map(vertices.map((v, i) => [v.id, i]));
  const cells = vertices.map(() => vertices.map(() => null));
  for (const e of edges) {
    const value = weighted ? e.weight : 1;
    cells[index.get(e.from)][index.get(e.to)] = value;
    if (!directed) cells[index.get(e.to)][index.get(e.from)] = value;
  }
  return { vertices, cells };
}
