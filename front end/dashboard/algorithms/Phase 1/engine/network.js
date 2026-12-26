/* How the algorithms read the graph of the Graph module. Nothing here changes it. */
import { toAdjacencyList } from '../../../graph/model/representations.js';

/* An edge of an unweighted graph counts as 1; its stored weight is hidden and must not be used. */
export const costOf = (graph, edge) => (graph.weighted ? edge.weight : 1);

/* Map: vertex id -> [{ from, to, edge, cost }], in the order of the adjacency list. */
export function outgoing(graph) {
  const edges = new Map(graph.edges.map((e) => [e.id, e]));
  return new Map(toAdjacencyList(graph).map(({ vertex, neighbors }) => [
    vertex.id,
    neighbors.map((n) => ({ from: vertex.id, to: n.vertex.id, edge: n.edge, cost: costOf(graph, edges.get(n.edge)) })),
  ]));
}

/* The same graph with every edge reversed. */
export const transpose = (graph) => ({ ...graph, edges: graph.edges.map((e) => ({ ...e, from: e.to, to: e.from })) });

/* The same as outgoing, for the reversed graph: `to` is the vertex from which the edge comes. */
export const incoming = (graph) => outgoing(transpose(graph));

/* Every way to cross an edge: one per directed edge, two per undirected edge. */
export const arcsOf = (graph) => graph.edges.flatMap((e) => {
  const arc = { from: e.from, to: e.to, edge: e.id, cost: costOf(graph, e) };
  return graph.directed ? [arc] : [arc, { ...arc, from: e.to, to: e.from }];
});

/* Names for texts. */
export function namesOf(graph) {
  const labels = new Map(graph.vertices.map((v) => [v.id, v.label]));
  const name = (id) => labels.get(id) ?? '–';
  const link = graph.directed ? '→' : '—';
  return {
    name,
    edge: ({ from, to }) => `${name(from)} ${link} ${name(to)}`,
    list: (ids) => [...ids].map(name).join(', ') || 'none',
    path: (ids) => ids.map(name).join(' → '),
  };
}

export const show = (n) => (n === null || n === undefined ? '–' : n === Infinity ? '∞' : n === -Infinity ? '−∞' : String(n));
export const sum = (a, b) => `${show(a)} + ${b < 0 ? `(${b})` : b}`;
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* parent: Map vertex id -> { from, edge }. Returns { vertices, edges } from the root to the vertex. */
export function pathFrom(parent, id) {
  const vertices = [id];
  const edges = [];
  for (let at = parent.get(id); at; at = parent.get(at.from)) {
    vertices.unshift(at.from);
    edges.unshift(at.edge);
  }
  return { vertices, edges };
}

export const mark = (ids, role) => Object.fromEntries([...ids].map((id) => [id, role]));
export const treeEdges = (parent, role = 'selected') => mark([...parent.values()].map((p) => p.edge), role);
/* { id: role } for every vertex that has a role. */
export const roles = (graph, roleOf) => Object.fromEntries(graph.vertices.map((v) => [v.id, roleOf(v.id)]).filter(([, role]) => role));
