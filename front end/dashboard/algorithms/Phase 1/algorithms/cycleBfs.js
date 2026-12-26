import { mark, namesOf, outgoing, pathFrom, roles, treeEdges } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';
import { cycleAmong, finishCycle } from './cycle.js';

export const name = 'Cycle detection with BFS';
export const requires = {};

/* The two kinds of graphs need different methods: the parent check is wrong for directed graphs. */
export const run = ({ graph }) => (graph.directed ? removeSources(graph) : parentAware(graph));

function parentAware(graph) {
  const { name: n, edge, path } = namesOf(graph);
  const out = outgoing(graph);
  const seen = new Set();
  const done = new Set();
  const parent = new Map();
  const queue = [];
  let cycle = null;
  const rec = recorder();

  const view = ({ current, arc, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : done.has(id) ? 'visited' : seen.has(id) ? 'frontier' : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }) },
    data: [
      { kind: 'list', title: 'Queue (front at the left)', empty: 'empty', items: queue.map((id) => ({ key: id, text: n(id) })) },
      {
        kind: 'table', title: 'Vertices', columns: ['Vertex', 'State', 'Parent'],
        rows: graph.vertices.map(({ id }) => ({ key: id, tone: id === current ? 'active' : id === arc?.to ? 'target' : done.has(id) ? 'visited' : undefined, cells: [n(id), done.has(id) ? 'processed' : id === current ? 'current' : seen.has(id) ? 'in queue' : 'not visited', n(parent.get(id)?.from)] })),
      },
    ],
  });

  rec.ready({
    title: 'Look for a cycle, level by level', ...view(),
    explanation: 'BFS remembers through which edge it reached each vertex. If another edge leads to a visited vertex, there are two ways to that vertex, and together they form a cycle.',
    facts: [{ label: 'Graph type', value: 'undirected' }, { label: 'Method', value: 'parent check' }],
  });
  for (const { id: start } of graph.vertices) {
    if (seen.has(start) || cycle) continue;
    seen.add(start);
    queue.push(start);
    rec.step({
      title: `Start at ${n(start)}`, summary: 'enters the queue', ...view(),
      explanation: `${n(start)} has not been visited, so a new search starts here. It enters the queue.`, facts: [{ label: 'Start vertex', value: n(start) }],
    });
    while (queue.length && !cycle) {
      const u = queue.shift();
      const from = parent.get(u);
      rec.step({
        title: `Take ${n(u)} from the queue`, summary: from ? `parent ${n(from.from)}` : 'no parent', ...view({ current: u }),
        explanation: `${n(u)} is at the front of the queue. All of its edges are checked.`, facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Parent', value: n(from?.from) }],
      });
      for (const arc of out.get(u)) {
        const v = arc.to;
        const facts = (result, tone) => [{ label: 'Edge', value: edge(arc) }, { label: 'Result', value: result, tone }];
        if (arc.edge === from?.edge) {
          rec.step({
            title: `Ignore ${edge(arc)}`, summary: 'edge to the parent', ...view({ current: u, arc, role: 'rejected' }),
            explanation: `The search came to ${n(u)} through this edge. Going back over it is not a cycle.`, facts: facts('parent edge'),
          });
        } else if (!seen.has(v)) {
          seen.add(v);
          parent.set(v, { from: u, edge: arc.edge });
          queue.push(v);
          rec.step({
            title: `Discover ${n(v)}`, summary: `through ${edge(arc)}`, ...view({ current: u, arc, role: 'relaxed' }),
            explanation: `${n(v)} is new. ${n(u)} becomes its parent, and it enters the queue.`, facts: facts('new vertex'),
          });
        } else {
          // Both ways up the BFS tree, until they join.
          const [a, b] = [pathFrom(parent, u), pathFrom(parent, v)];
          let i = 0;
          while (a.vertices[i + 1] !== undefined && a.vertices[i + 1] === b.vertices[i + 1]) i += 1;
          cycle = { vertices: [...a.vertices.slice(i), ...b.vertices.slice(i).reverse()], edges: [...a.edges.slice(i), arc.edge, ...b.edges.slice(i).reverse()] };
          rec.step({
            title: `${n(v)} was already visited`, summary: 'cycle found', ...view({ current: u, arc, role: 'cycle' }),
            explanation: `${edge(arc)} leads to ${n(v)}, which was visited before, and it is not the edge to the parent. So there are two different ways to ${n(v)}: a cycle.`, facts: facts('cycle', 'is-true'),
          });
          break;
        }
      }
      if (!cycle) done.add(u);
    }
  }
  return finishCycle(rec, graph, cycle, view(), cycle
    ? `Two different ways lead to the same vertex. Together they form the cycle ${path(cycle.vertices)}.`
    : 'Every vertex was reached in only one way, so there is no cycle.');
}

function removeSources(graph) {
  const { name: n, edge, list, path } = namesOf(graph);
  const out = outgoing(graph);
  const indegree = new Map(graph.vertices.map((v) => [v.id, 0]));
  for (const e of graph.edges) indegree.set(e.to, indegree.get(e.to) + 1);
  const processed = [];
  const queue = [];
  const removed = new Set(); // edges
  const rec = recorder();

  const view = ({ current, arc, role = 'current', stuck = [] } = {}) => ({
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : processed.includes(id) ? 'visited' : queue.includes(id) ? 'frontier' : stuck.includes(id) ? 'rejected' : null)),
    edges: { ...mark(removed, 'rejected'), ...(arc && { [arc.edge]: role }) },
    badges: Object.fromEntries([...indegree].map(([id, d]) => [id, `in ${d}`])),
    data: [
      { kind: 'list', title: 'Queue: vertices without incoming edges', empty: 'empty', items: queue.map((id) => ({ key: id, text: n(id) })) },
      { kind: 'list', title: 'Processed', empty: 'none yet', items: processed.map((id) => ({ key: id, text: n(id), tone: 'good' })) },
      {
        kind: 'table', title: 'Indegrees', columns: ['Vertex', 'Incoming edges left', 'State'],
        rows: graph.vertices.map(({ id }) => ({ key: id, tone: id === current ? 'active' : id === arc?.to ? 'target' : stuck.includes(id) ? 'rejected' : processed.includes(id) ? 'visited' : undefined, cells: [n(id), indegree.get(id), processed.includes(id) ? 'processed' : queue.includes(id) ? 'in queue' : 'waiting'] })),
      },
    ],
  });

  rec.ready({
    title: 'Remove vertices without incoming edges', ...view(),
    explanation: 'In a directed graph a visited vertex does not prove a cycle, so indegrees are used instead. A vertex without incoming edges cannot lie on a cycle and is removed. If some vertices can never be removed, they contain a cycle.',
    facts: [{ label: 'Graph type', value: 'directed' }, { label: 'Method', value: 'indegrees' }],
  });
  queue.push(...graph.vertices.filter((v) => !indegree.get(v.id)).map((v) => v.id));
  rec.step({
    title: 'Find the first vertices', summary: `indegree 0: ${list(queue)}`, ...view(),
    explanation: queue.length ? `${list(queue)} ${queue.length === 1 ? 'has' : 'have'} no incoming edges and ${queue.length === 1 ? 'enters' : 'enter'} the queue.` : 'Every vertex has an incoming edge, so the queue stays empty.',
    facts: [{ label: 'In the queue', value: list(queue) }],
  });
  while (queue.length) {
    const u = queue.shift();
    processed.push(u);
    rec.step({
      title: `Process ${n(u)}`, summary: `${processed.length} of ${graph.vertices.length} processed`, ...view({ current: u }),
      explanation: `${n(u)} has no incoming edges left, so it is not on a cycle. It is removed together with its outgoing edges.`,
      facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Outgoing edges', value: out.get(u).length }],
    });
    for (const arc of out.get(u)) {
      const left = indegree.get(arc.to) - 1;
      indegree.set(arc.to, left);
      removed.add(arc.edge);
      if (!left) queue.push(arc.to);
      rec.step({
        title: `Remove ${edge(arc)}`, summary: `indegree of ${n(arc.to)}: ${left + 1} → ${left}`, ...view({ current: u, arc }),
        explanation: `${n(arc.to)} loses one incoming edge. ${left ? `It still has ${left}, so it has to wait.` : 'It has none left, so it enters the queue.'}`,
        facts: [{ label: 'Edge', value: edge(arc) }, { label: `Indegree of ${n(arc.to)}`, value: `${left + 1} → ${left}` }],
      });
    }
  }

  const stuck = graph.vertices.map((v) => v.id).filter((id) => !processed.includes(id));
  let cycle = null;
  if (stuck.length) {
    cycle = cycleAmong(graph, stuck); // every remaining vertex has a remaining predecessor
    rec.step({
      title: 'The queue is empty too early', summary: `left: ${list(stuck)}`, ...view({ stuck }),
      explanation: `${list(stuck)} still ${stuck.length === 1 ? 'has' : 'have'} incoming edges from each other and can never be processed. Going backward along these edges must return to the same vertex.`,
      facts: [{ label: 'Processed', value: `${processed.length} of ${graph.vertices.length}`, tone: 'is-false' }, { label: 'Left over', value: list(stuck) }],
    });
  }
  return finishCycle(rec, graph, cycle, view({ stuck }), cycle
    ? `Only ${processed.length} of ${graph.vertices.length} vertices could be processed. The others contain the cycle ${path(cycle.vertices)}.`
    : `All ${graph.vertices.length} vertices could be processed, so there is no directed cycle.`);
}
