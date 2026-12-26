import { MinHeap } from '../engine/MinHeap.js';
import { namesOf, outgoing, pathFrom, roles, show, sum, treeEdges } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';

export const name = "Dijkstra's algorithm";
export const requires = {
  inputs: ['source'],
  nonNegative: 'A finished vertex is never opened again, and a negative edge could still shorten its distance later. Use Bellman-Ford for this graph.',
};

export function run({ graph, source }) {
  const { name: n, edge, list, path } = namesOf(graph);
  const out = outgoing(graph);
  const distance = new Map(graph.vertices.map((v) => [v.id, Infinity]));
  const parent = new Map();
  const done = new Set();
  const queue = new MinHeap();
  const rec = recorder();

  const view = ({ active, arc, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (id === active ? 'active' : id === arc?.to ? 'target' : done.has(id) ? 'visited' : distance.get(id) < Infinity ? 'frontier' : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }) },
    badges: Object.fromEntries([...distance].map(([id, d]) => [id, show(d)])),
    data: [
      { kind: 'list', title: 'Priority queue (smallest distance first)', empty: 'empty', items: queue.sorted().map((q) => ({ key: q.key, text: `${n(q.key)}: ${q.priority}` })) },
      {
        kind: 'table', title: 'Distances', columns: ['Vertex', 'Distance', 'Previous', 'State'],
        rows: graph.vertices.map(({ id }) => ({
          key: id,
          tone: id === active ? 'active' : id === arc?.to ? 'target' : done.has(id) ? 'visited' : undefined,
          cells: [n(id), show(distance.get(id)), n(parent.get(id)?.from), done.has(id) ? 'final' : distance.get(id) < Infinity ? 'in queue' : 'not reached'],
        })),
      },
    ],
  });

  rec.ready({
    title: `Shortest paths from ${n(source)}`, ...view(),
    explanation: `The distance of every vertex is unknown (∞). The algorithm will always finish the closest open vertex first, starting at ${n(source)}.`,
    facts: [{ label: 'Source', value: n(source) }, { label: 'Vertices', value: graph.vertices.length }],
  });
  distance.set(source, 0);
  queue.set(source, 0);
  rec.step({
    title: `Start at ${n(source)}`, summary: `d(${n(source)}) = 0`, ...view(),
    explanation: `The distance from ${n(source)} to itself is 0. ${n(source)} enters the priority queue.`,
    facts: [{ label: `Distance of ${n(source)}`, value: 0 }],
  });

  while (queue.size) {
    const { key: u, priority: du } = queue.pop();
    done.add(u);
    rec.step({
      title: `Take ${n(u)} from the queue`, summary: `d(${n(u)}) = ${du} is final`, ...view({ active: u }),
      explanation: `${n(u)} has the smallest distance in the queue: ${du}. No weight is negative, so no later path can be shorter and this distance is final.`,
      facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Final distance', value: du }, { label: 'Edges to check', value: out.get(u).length }],
    });
    for (const arc of out.get(u)) {
      const v = arc.to;
      const old = distance.get(v);
      const next = du + arc.cost;
      const better = !done.has(v) && next < old;
      rec.step({
        title: `Check edge ${edge(arc)}`,
        summary: done.has(v) ? `${n(v)} is final` : `${next} ${better ? '<' : '≥'} ${show(old)}`,
        ...view({ active: u, arc, role: better ? 'current' : 'rejected' }),
        explanation: done.has(v)
          ? `${n(v)} already has its final distance ${old}, so this edge is skipped.`
          : `Through ${n(u)}, the distance to ${n(v)} is ${sum(du, arc.cost)} = ${next}. ${better ? `That is less than ${show(old)}, so it is an improvement.` : `That is not less than ${old}, so nothing changes.`}`,
        facts: [{ label: 'Edge', value: edge(arc) }, { label: 'Weight', value: arc.cost }, { label: `Known distance of ${n(v)}`, value: show(old) },
          ...(done.has(v) ? [] : [{ label: 'New distance', value: next, tone: better ? 'is-true' : 'is-false' }])],
      });
      if (!better) continue;
      distance.set(v, next);
      parent.set(v, { from: u, edge: arc.edge });
      queue.set(v, next);
      rec.step({
        title: `Update ${n(v)}`, summary: `d(${n(v)}): ${show(old)} → ${next}`, ...view({ active: u, arc, role: 'relaxed' }),
        explanation: `The edge ${edge(arc)} is relaxed: the distance of ${n(v)} becomes ${next}, its previous vertex becomes ${n(u)}, and ${n(v)} ${old === Infinity ? 'enters the queue' : 'moves forward in the queue'}.`,
        facts: [{ label: `Distance of ${n(v)}`, value: `${show(old)} → ${next}`, tone: 'is-true' }, { label: 'Previous vertex', value: n(u) }],
      });
    }
  }

  const unreached = graph.vertices.filter((v) => !done.has(v.id)).map((v) => v.id);
  const pathTo = (id) => (distance.get(id) < Infinity ? { ...pathFrom(parent, id), cost: distance.get(id) } : null);
  rec.complete({
    title: 'All distances are final', summary: `${done.size} of ${graph.vertices.length} reached`, ...view(),
    explanation: `The queue is empty. The highlighted edges form the shortest-path tree of ${n(source)}.${unreached.length ? ` Not reachable: ${list(unreached)}.` : ''}`,
    facts: [{ label: 'Reached vertices', value: `${done.size} of ${graph.vertices.length}` }, { label: 'Not reachable', value: list(unreached) }],
  });
  return rec.finish({
    source, distance, parent, pathTo, headline: `Shortest paths from ${n(source)}`,
    text: unreached.length ? `There is no path to ${list(unreached)}.` : 'Every vertex can be reached.',
    describe: (p) => path(p.vertices),
  });
}
