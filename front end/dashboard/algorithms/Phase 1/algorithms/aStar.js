import { MinHeap } from '../engine/MinHeap.js';
import { incoming, mark, namesOf, outgoing, pathFrom, roles, show, sum, treeEdges } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';
import { readHeuristic } from '../engine/validation.js';

export const name = 'A* search';
export const requires = {
  inputs: ['source', 'destination'], heuristic: true,
  nonNegative: 'This A* stops when it takes the destination from the open set, which is only correct without negative weights. Use Bellman-Ford for this graph.',
};

/* Real distances to the destination, to judge the heuristic. */
function distancesTo(graph, destination) {
  const into = incoming(graph);
  const distance = new Map(graph.vertices.map((v) => [v.id, Infinity]));
  const queue = new MinHeap();
  distance.set(destination, 0);
  queue.set(destination, 0);
  while (queue.size) {
    const { key, priority } = queue.pop();
    for (const { to, cost } of into.get(key)) if (priority + cost < distance.get(to)) { distance.set(to, priority + cost); queue.set(to, priority + cost); }
  }
  return distance;
}

/* Admissible: h never exceeds the real distance. Consistent: h(u) ≤ cost(u, v) + h(v) for every edge. */
export function judgeHeuristic(graph, h, destination) {
  const real = distancesTo(graph, destination);
  const tooHigh = graph.vertices.filter((v) => h.get(v.id) > real.get(v.id)).map((v) => ({ id: v.id, h: h.get(v.id), real: real.get(v.id) }));
  const consistent = [...outgoing(graph).values()].flat().every((a) => h.get(a.from) <= a.cost + h.get(a.to));
  return { admissible: !tooHigh.length, consistent, tooHigh, real };
}

export function run({ graph, source, destination, heuristic }) {
  const { name: n, edge, path } = namesOf(graph);
  const out = outgoing(graph);
  const { values: h } = readHeuristic(graph, heuristic, destination);
  const quality = judgeHeuristic(graph, h, destination);
  const g = new Map(graph.vertices.map((v) => [v.id, Infinity]));
  const f = (id) => g.get(id) + h.get(id);
  const parent = new Map();
  const closed = new Set();
  const open = new MinHeap();
  const rec = recorder();

  const view = ({ active, arc, role = 'current', found } = {}) => ({
    nodes: roles(graph, (id) => (found?.vertices.includes(id) ? 'path' : id === active ? 'active' : id === arc?.to ? 'target' : closed.has(id) ? 'visited' : open.has(id) ? 'frontier' : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }), ...(found && mark(found.edges, 'path')) },
    badges: Object.fromEntries(graph.vertices.map(({ id }) => [id, `f=${show(f(id))}`])),
    data: [
      { kind: 'list', title: 'Open set (smallest f first)', empty: 'empty', items: open.sorted().map((q) => ({ key: q.key, text: `${n(q.key)}: ${q.priority}` })) },
      { kind: 'list', title: 'Closed set', empty: 'empty', items: [...closed].map((id) => ({ key: id, text: n(id) })) },
      {
        kind: 'table', title: 'Costs', columns: ['Vertex', 'g', 'h', 'f = g + h', 'Previous'],
        rows: graph.vertices.map(({ id }) => ({
          key: id, tone: found?.vertices.includes(id) ? 'path' : id === active ? 'active' : id === arc?.to ? 'target' : closed.has(id) ? 'visited' : undefined,
          cells: [n(id), show(g.get(id)), h.get(id), show(f(id)), n(parent.get(id)?.from)],
        })),
      },
    ],
  });

  const zero = !heuristic;
  rec.ready({
    title: `Path from ${n(source)} to ${n(destination)}`, ...view(),
    explanation: `g(n) is the cost of the best known path from ${n(source)} to n, h(n) is the estimated rest to ${n(destination)}, and f(n) = g(n) + h(n). A* always continues with the smallest f.${zero ? " Here h(n) = 0 everywhere, so A* behaves like Dijkstra's algorithm." : ''}`,
    facts: [{ label: 'Heuristic', value: zero ? 'h(n) = 0' : 'own values' }, { label: 'Admissible', value: quality.admissible ? 'yes' : 'no', tone: quality.admissible ? 'is-true' : 'is-false' },
      { label: 'Consistent', value: quality.consistent ? 'yes' : 'no', tone: quality.consistent ? 'is-true' : 'is-false' }],
  });
  g.set(source, 0);
  open.set(source, f(source));
  rec.step({
    title: `Start at ${n(source)}`, summary: `f(${n(source)}) = ${f(source)}`, ...view(),
    explanation: `g(${n(source)}) = 0 and h(${n(source)}) = ${h.get(source)}, so f(${n(source)}) = ${f(source)}. ${n(source)} enters the open set.`,
    facts: [{ label: 'g', value: 0 }, { label: 'h', value: h.get(source) }, { label: 'f', value: f(source) }],
  });

  let reached = false;
  while (open.size) {
    const { key: u } = open.pop();
    closed.add(u);
    reached = u === destination;
    rec.step({
      title: `Select ${n(u)}`, summary: `f = ${g.get(u)} + ${h.get(u)} = ${f(u)}`, ...view({ active: u }),
      explanation: `${n(u)} has the smallest f in the open set: ${g.get(u)} + ${h.get(u)} = ${f(u)}. It moves to the closed set.${reached ? ` ${n(u)} is the destination, so the search ends.` : ''}`,
      facts: [{ label: 'Current vertex', value: n(u) }, { label: 'g', value: g.get(u) }, { label: 'h', value: h.get(u) }, { label: 'f', value: f(u) }],
    });
    if (reached) break;
    for (const arc of out.get(u)) {
      const v = arc.to;
      const old = g.get(v);
      const next = g.get(u) + arc.cost;
      const better = next < old;
      rec.step({
        title: `Check edge ${edge(arc)}`, summary: `g: ${next} ${better ? '<' : '≥'} ${show(old)}`, ...view({ active: u, arc, role: better ? 'current' : 'rejected' }),
        explanation: `Through ${n(u)}, the cost to ${n(v)} is ${sum(g.get(u), arc.cost)} = ${next}. ${better ? `That is less than ${show(old)}, so it is an improvement.` : `That is not less than ${old}, so nothing changes.`}`,
        facts: [{ label: 'Edge', value: edge(arc) }, { label: 'Weight', value: arc.cost }, { label: `Known g(${n(v)})`, value: show(old) }, { label: 'New g', value: next, tone: better ? 'is-true' : 'is-false' }],
      });
      if (!better) continue;
      const reopened = closed.delete(v);
      g.set(v, next);
      parent.set(v, { from: u, edge: arc.edge });
      open.set(v, f(v));
      rec.step({
        title: `Update ${n(v)}`, summary: `f(${n(v)}) = ${next} + ${h.get(v)} = ${f(v)}`, ...view({ active: u, arc, role: 'relaxed' }),
        explanation: `g(${n(v)}) becomes ${next} and the previous vertex becomes ${n(u)}. f(${n(v)}) = ${next} + ${h.get(v)} = ${f(v)}.${reopened ? ` ${n(v)} was already closed, so it is opened again. This happens only when the heuristic is not consistent.` : ''}`,
        facts: [{ label: `g(${n(v)})`, value: `${show(old)} → ${next}`, tone: 'is-true' }, { label: `h(${n(v)})`, value: h.get(v) }, { label: `f(${n(v)})`, value: f(v) }, { label: 'Previous vertex', value: n(u) }],
      });
    }
  }

  const found = reached ? { ...pathFrom(parent, destination), cost: g.get(destination) } : null;
  const best = quality.real.get(source);
  const optimal = found ? found.cost === best : null;
  const verdict = !found ? '' : quality.admissible ? 'The heuristic is admissible, so this path is the shortest.'
    : optimal ? 'The heuristic is not admissible, so A* could not guarantee the shortest path. This time the path is still the shortest.'
      : `The heuristic is not admissible, and this path is not the shortest: a path of cost ${best} exists.`;
  rec.complete({
    title: found ? 'Path found' : 'No path exists', summary: found ? `cost ${found.cost}` : 'open set is empty', outcome: found ? undefined : 'not-found', ...view({ found }),
    explanation: found ? `Following the previous vertices back from ${n(destination)} gives ${path(found.vertices)} with the total cost ${found.cost}. ${verdict}`
      : `The open set is empty and ${n(destination)} was never reached, so there is no path.`,
    facts: found ? [{ label: 'Path', value: path(found.vertices) }, { label: 'Total cost', value: found.cost }, { label: 'Shortest', value: optimal ? 'yes' : 'no', tone: optimal ? 'is-true' : 'is-false' }]
      : [{ label: 'Path', value: 'none', tone: 'is-false' }],
  });
  return rec.finish({
    path: found, optimal, quality, closed: [...closed], failed: !found,
    headline: found ? `${path(found.vertices)}` : `No path from ${n(source)} to ${n(destination)}`,
    text: found ? `Total cost ${found.cost}. ${verdict}` : 'Every reachable vertex was explored.',
  });
}
