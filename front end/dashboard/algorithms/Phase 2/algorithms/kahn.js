import { cycleAmong } from '../../Phase 1/algorithms/cycle.js';
import { mark, namesOf, outgoing, plural, roles } from '../../Phase 1/engine/network.js';
import { recorder } from '../../Phase 1/engine/recorder.js';
import { directionReason, finishOrder } from './order.js';

export const name = "Kahn's algorithm";
export const requires = { directed: true, ignoresWeights: true, directionReason };

export function run({ graph }) {
  const { name: n, edge, list, path } = namesOf(graph);
  const out = outgoing(graph);
  const total = graph.vertices.length;
  const indegree = new Map(graph.vertices.map((v) => [v.id, 0]));
  const queue = [];
  const order = [];
  const used = new Set(); // edges
  const rec = recorder();

  const stateOf = (id) => (order.includes(id) ? `position ${order.indexOf(id) + 1}` : queue.includes(id) ? 'in queue' : 'waiting');
  const view = ({ current, arc, stuck = [] } = {}) => ({
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : order.includes(id) ? 'visited' : queue.includes(id) ? 'frontier' : stuck.includes(id) ? 'rejected' : null)),
    edges: { ...mark(used, 'rejected'), ...(arc && { [arc.edge]: 'current' }) },
    badges: Object.fromEntries([...indegree].map(([id, d]) => [id, `in ${d}`])),
    data: [
      { kind: 'list', title: 'Queue: indegree 0 (front at the left)', empty: 'empty', items: queue.map((id) => ({ key: id, text: n(id) })) },
      { kind: 'list', title: 'Order so far', empty: 'none yet', items: order.map((id, i) => ({ key: id, text: `${i + 1}. ${n(id)}`, tone: 'good' })) },
      {
        kind: 'table', title: 'Indegrees', columns: ['Vertex', 'Indegree', 'State'],
        rows: graph.vertices.map(({ id }) => ({ key: id, tone: id === current ? 'active' : id === arc?.to ? 'target' : stuck.includes(id) ? 'rejected' : order.includes(id) ? 'visited' : undefined, cells: [n(id), indegree.get(id), stateOf(id)] })),
      },
    ],
  });

  for (const e of graph.edges) indegree.set(e.to, indegree.get(e.to) + 1);
  rec.ready({
    title: 'Take vertices that wait for nothing', ...view(),
    explanation: 'The indegree is the number of incoming edges: how many vertices must still come before this one. A vertex with indegree 0 waits for nothing, so it can be next in the order.',
    facts: [{ label: 'Vertices', value: total }, { label: 'Edges', value: graph.edges.length }],
  });
  queue.push(...graph.vertices.filter((v) => !indegree.get(v.id)).map((v) => v.id));
  rec.step({
    title: 'Fill the queue', summary: `indegree 0: ${list(queue)}`, ...view(),
    explanation: queue.length ? `${list(queue)} ${queue.length === 1 ? 'has' : 'have'} no incoming edges and ${queue.length === 1 ? 'enters' : 'enter'} the queue.` : 'Every vertex has an incoming edge, so none can be first and the queue stays empty.',
    facts: [{ label: 'In the queue', value: list(queue) }],
  });

  while (queue.length) {
    const u = queue.shift();
    order.push(u);
    rec.step({
      title: `Process ${n(u)}`, summary: `position ${order.length}`, ...view({ current: u }),
      explanation: `${n(u)} leaves the queue. Everything that must come before it is already placed, so it gets position ${order.length}. ${out.get(u).length ? `Its ${plural(out.get(u).length, 'outgoing edge')} no longer hold${out.get(u).length === 1 ? 's' : ''} back other vertices.` : 'It has no outgoing edges.'}`,
      facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Position', value: order.length }, { label: 'Outgoing edges', value: out.get(u).length }],
    });
    for (const arc of out.get(u)) {
      const left = indegree.get(arc.to) - 1;
      indegree.set(arc.to, left);
      used.add(arc.edge);
      if (!left) queue.push(arc.to);
      rec.step({
        title: `Use ${edge(arc)}`, summary: `indegree of ${n(arc.to)}: ${left + 1} → ${left}`, ...view({ current: u, arc }),
        explanation: `${n(u)} is placed, so ${n(arc.to)} waits for one vertex less. ${left ? `It still waits for ${left}.` : 'It waits for nothing any more and enters the queue.'}`,
        facts: [{ label: 'Edge', value: edge(arc) }, { label: `Indegree of ${n(arc.to)}`, value: `${left + 1} → ${left}` }, { label: 'Queue', value: list(queue) }],
      });
    }
  }

  const stuck = graph.vertices.map((v) => v.id).filter((id) => !order.includes(id));
  if (!stuck.length) return finishOrder(rec, graph, { order, cycle: null, view: view(), reason: `All ${total} vertices were processed, so ${path(order)} is a valid order: every edge leads from an earlier to a later vertex.` });
  const cycle = cycleAmong(graph, stuck);
  rec.step({
    title: 'The queue is empty too early', summary: `${order.length} of ${total} processed`, ...view({ stuck }),
    explanation: `${list(stuck)} still wait${stuck.length === 1 ? 's' : ''} for each other. Fewer than ${total} vertices were processed, so the graph has a cycle.`,
    facts: [{ label: 'Processed', value: `${order.length} of ${total}`, tone: 'is-false' }, { label: 'Left over', value: list(stuck) }],
  });
  return finishOrder(rec, graph, {
    order: null, cycle, view: view({ stuck }),
    reason: `Only ${order.length} of ${total} vertices could be processed. The rest contains the cycle ${path(cycle.vertices)}, so there is no topological order. The vertices processed so far are not a result.`,
  });
}
