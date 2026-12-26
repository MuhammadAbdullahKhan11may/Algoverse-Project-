/* What both topological sorts have in common: the final step and the result. */
import { mark, namesOf } from '../../Phase 1/engine/network.js';

export const directionReason = 'A topological order needs directions: "A before B" has no meaning for an undirected edge.';

/* order: vertex ids, or null when `cycle` makes an order impossible. */
export function finishOrder(rec, graph, { order, cycle, view, reason }) {
  const { path } = namesOf(graph);
  rec.complete({
    ...view,
    title: order ? 'Topological order complete' : 'No topological order exists', summary: order ? path(order) : `cycle ${path(cycle.vertices)}`, outcome: order ? undefined : 'not-found',
    nodes: order ? mark(order, 'path') : { ...view.nodes, ...mark(cycle.vertices, 'cycle') },
    edges: order ? {} : { ...view.edges, ...mark(cycle.edges, 'cycle') },
    badges: order ? Object.fromEntries(order.map((id, i) => [id, `${i + 1}.`])) : view.badges,
    explanation: reason,
    facts: order ? [{ label: 'Order', value: path(order) }, { label: 'Vertices', value: order.length }]
      : [{ label: 'Cycle', value: path(cycle.vertices), tone: 'is-false' }, { label: 'Order', value: 'impossible', tone: 'is-false' }],
  });
  return rec.finish({
    order, cycle, failed: !order,
    headline: order ? `Topological order: ${path(order)}` : 'No topological order: the graph has a cycle',
    text: order ? 'Every edge leads from an earlier to a later vertex. Other valid orders can exist.'
      : `In the cycle ${path(cycle.vertices)} every vertex would have to come before itself. That is impossible, so no order is shown.`,
  });
}
