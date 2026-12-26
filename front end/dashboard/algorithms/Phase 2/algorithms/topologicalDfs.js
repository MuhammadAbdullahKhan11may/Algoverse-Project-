import { namesOf, outgoing, pathFrom, roles, treeEdges } from '../../Phase 1/engine/network.js';
import { recorder } from '../../Phase 1/engine/recorder.js';
import { directionReason, finishOrder } from './order.js';

export const name = 'Topological sorting';
export const requires = { directed: true, ignoresWeights: true, directionReason };

export function run({ graph }) {
  const { name: n, edge, list, path } = namesOf(graph);
  const out = outgoing(graph);
  const found = new Map(); // discovery time
  const finished = new Map(); // finishing time
  const parent = new Map();
  const stack = [];
  const finishing = [];
  let order = null;
  let cycle = null;
  let time = 0;
  const rec = recorder();

  const stateOf = (id) => (finished.has(id) ? 'finished' : found.has(id) ? 'on the stack' : 'not visited');
  const view = ({ current, arc, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : finished.has(id) ? 'visited' : found.has(id) ? 'frontier' : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }) },
    badges: Object.fromEntries([...found].map(([id, t]) => [id, `${t}/${finished.get(id) ?? '…'}`])),
    data: [
      { kind: 'list', title: 'Recursion stack (top at the right)', empty: 'empty', items: stack.map((id) => ({ key: id, text: n(id) })) },
      { kind: 'list', title: 'Finishing order (first finished at the left)', empty: 'none yet', items: finishing.map((id) => ({ key: id, text: n(id), tone: 'good' })) },
      ...(order ? [{ kind: 'list', title: 'Topological order (finishing order reversed)', items: order.map((id, i) => ({ key: id, text: `${i + 1}. ${n(id)}`, tone: 'active' })) }] : []),
      {
        kind: 'table', title: 'Vertices', columns: ['Vertex', 'State', 'Discovered', 'Finished'],
        rows: graph.vertices.map(({ id }) => ({ key: id, tone: id === current ? 'active' : id === arc?.to ? 'target' : finished.has(id) ? 'visited' : undefined, cells: [n(id), stateOf(id), found.get(id) ?? '–', finished.get(id) ?? '–'] })),
      },
    ],
  });

  rec.ready({
    title: 'Finish every vertex after its successors', ...view(),
    explanation: 'DFS finishes a vertex only when everything reachable from it is finished. So each vertex finishes after its successors, and the reversed finishing order puts it before them.',
    facts: [{ label: 'Vertices', value: graph.vertices.length }, { label: 'Edges', value: graph.edges.length }],
  });

  function visit(u) {
    const from = parent.get(u);
    found.set(u, time += 1);
    stack.push(u);
    rec.step({
      title: `Discover ${n(u)}`, summary: `time ${time}`, ...view({ current: u }),
      explanation: `${from ? `The search goes deeper from ${n(from.from)} to ${n(u)}.` : `${n(u)} has not been visited, so a search starts here.`} It goes on the recursion stack at time ${time}.`,
      facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Discovery time', value: time }, { label: 'Stack', value: list(stack) }],
    });
    for (const arc of out.get(u)) {
      const v = arc.to;
      const facts = (result, tone) => [{ label: 'Edge', value: edge(arc) }, { label: `State of ${n(v)}`, value: stateOf(v) }, { label: 'Result', value: result, tone }];
      if (!found.has(v)) {
        rec.step({ title: `Follow ${edge(arc)}`, summary: `${n(v)} is new`, ...view({ current: u, arc }), explanation: `${n(v)} must come after ${n(u)}, and it is not finished yet. So the search handles ${n(v)} first.`, facts: facts('go deeper') });
        parent.set(v, { from: u, edge: arc.edge });
        if (visit(v)) return true;
      } else if (finished.has(v)) {
        rec.step({ title: `Skip ${edge(arc)}`, summary: `${n(v)} is finished`, ...view({ current: u, arc, role: 'rejected' }), explanation: `${n(v)} is already finished, so it will stand after ${n(u)} in the final order, as this edge demands.`, facts: facts('order is fine') });
      } else {
        const down = pathFrom(parent, u);
        const at = down.vertices.indexOf(v);
        cycle = { vertices: [...down.vertices.slice(at), v], edges: [...down.edges.slice(at), arc.edge] };
        rec.step({ title: `Back edge ${edge(arc)}`, summary: 'cycle found', ...view({ current: u, arc, role: 'cycle' }), explanation: `${n(v)} is still on the stack, so there is a path from ${n(v)} to ${n(u)}, and this edge leads back. ${n(v)} would have to come before itself.`, facts: facts('cycle', 'is-false') });
        return true;
      }
    }
    stack.pop();
    finished.set(u, time += 1);
    finishing.push(u);
    rec.step({
      title: `Finish ${n(u)}`, summary: `time ${time}`, ...view({ current: u }),
      explanation: `${out.get(u).length ? `Everything that can be reached from ${n(u)} is finished` : `${n(u)} has no outgoing edges`}, so ${n(u)} is added to the finishing order at time ${time}.${from ? ` The search returns to ${n(from.from)}.` : ''}`,
      facts: [{ label: 'Finished vertex', value: n(u) }, { label: 'Finishing time', value: time }, { label: 'Finishing order', value: list(finishing) }],
    });
    return false;
  }
  graph.vertices.some(({ id }) => !found.has(id) && visit(id));

  if (!cycle) {
    order = [...finishing].reverse();
    rec.step({
      title: 'Reverse the finishing order', summary: path(order), ...view(),
      explanation: `The last finished vertex comes first: ${path(order)}.`,
      facts: [{ label: 'Finishing order', value: list(finishing) }, { label: 'Reversed', value: list(order) }],
    });
  }
  return finishOrder(rec, graph, {
    order, cycle, view: view(),
    reason: order ? `Every edge leads from an earlier to a later vertex, so ${path(order)} is a valid order.`
      : `The graph contains the cycle ${path(cycle.vertices)}. Every vertex in it would have to come before itself, so there is no topological order. The finishing order so far is not a result.`,
  });
}
