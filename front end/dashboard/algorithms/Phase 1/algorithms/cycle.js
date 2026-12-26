/* What both cycle detections have in common: the final step and the result. */
import { incoming, mark, namesOf } from '../engine/network.js';

/* A cycle among vertices that all have a predecessor in the same set: walking backward must repeat a vertex. */
export function cycleAmong(graph, stuck) {
  const into = incoming(graph);
  const back = [stuck[0]];
  const edges = [];
  for (;;) {
    const arc = into.get(back.at(-1)).find((a) => stuck.includes(a.to));
    edges.push(arc.edge);
    const at = back.indexOf(arc.to);
    back.push(arc.to);
    if (at >= 0) return { vertices: back.slice(at).reverse(), edges: edges.slice(at).reverse() };
  }
}

/* cycle: { vertices, edges } with the first vertex repeated at the end, or null. */
export function finishCycle(rec, graph, cycle, view, reason) {
  const { path } = namesOf(graph);
  const kind = graph.directed ? 'directed' : 'undirected';
  rec.complete({
    ...view, title: cycle ? 'The graph has a cycle' : 'The graph has no cycle', summary: cycle ? path(cycle.vertices) : 'acyclic',
    nodes: cycle ? { ...view.nodes, ...mark(cycle.vertices, 'cycle') } : view.nodes, edges: cycle ? { ...view.edges, ...mark(cycle.edges, 'cycle') } : view.edges,
    explanation: reason,
    facts: [{ label: 'Cycle', value: cycle ? path(cycle.vertices) : 'none' }, { label: 'Graph type', value: kind }],
  });
  return rec.finish({
    hasCycle: Boolean(cycle), cycle, headline: cycle ? `Cycle found: ${path(cycle.vertices)}` : `No cycle: this ${kind} graph is acyclic`, text: reason,
  });
}
