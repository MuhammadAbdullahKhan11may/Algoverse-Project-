import { namesOf, outgoing, pathFrom, roles, treeEdges } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';
import { finishCycle } from './cycle.js';

export const name = 'Cycle detection with DFS';
export const requires = {};

const STATES = { active: 'on the current path', done: 'finished' };

export function run({ graph }) {
  const { directed } = graph;
  const { name: n, edge, path } = namesOf(graph);
  const out = outgoing(graph);
  const state = new Map(); // vertex id -> 'active' (gray) or 'done' (black); missing = not visited (white)
  const parent = new Map();
  const stack = [];
  let cycle = null;
  const rec = recorder();

  const view = ({ current, arc, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : state.get(id) === 'active' ? 'frontier' : state.get(id) === 'done' ? 'visited' : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }) },
    data: [
      { kind: 'list', title: 'Current path (recursion stack, top at the right)', empty: 'empty', items: stack.map((id) => ({ key: id, text: n(id) })) },
      {
        kind: 'table', title: 'Vertices', columns: ['Vertex', 'State', 'Parent'],
        rows: graph.vertices.map(({ id }) => ({ key: id, tone: id === current ? 'active' : id === arc?.to ? 'target' : state.get(id) === 'done' ? 'visited' : undefined, cells: [n(id), STATES[state.get(id)] ?? 'not visited', n(parent.get(id)?.from)] })),
      },
    ],
  });

  rec.ready({
    title: 'Look for a cycle, depth first', ...view(),
    explanation: directed
      ? 'In a directed graph there is a cycle exactly when an edge leads back to a vertex on the current path. An edge to a finished vertex is harmless.'
      : 'In an undirected graph there is a cycle exactly when an edge leads to a visited vertex and is not the edge we came through.',
    facts: [{ label: 'Graph type', value: directed ? 'directed' : 'undirected' }, { label: 'Vertices', value: graph.vertices.length }, { label: 'Edges', value: graph.edges.length }],
  });

  function visit(u) {
    const from = parent.get(u);
    state.set(u, 'active');
    stack.push(u);
    rec.step({
      title: `Visit ${n(u)}`, summary: from ? `from ${n(from.from)}` : 'new start', ...view({ current: u }),
      explanation: `${from ? `The search goes deeper to ${n(u)}.` : `${n(u)} has not been visited, so a search starts here.`} It is now on the current path: ${path(stack)}.`,
      facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Parent', value: n(from?.from) }, { label: 'Depth', value: stack.length }],
    });
    for (const arc of out.get(u)) {
      const v = arc.to;
      const facts = (result, tone) => [{ label: 'Edge', value: edge(arc) }, { label: `State of ${n(v)}`, value: STATES[state.get(v)] ?? 'not visited' }, { label: 'Result', value: result, tone }];
      if (!directed && arc.edge === from?.edge) {
        rec.step({
          title: `Ignore ${edge(arc)}`, summary: 'edge to the parent', ...view({ current: u, arc, role: 'rejected' }),
          explanation: `This is the edge through which the search came to ${n(u)}. Going back over it is not a cycle.`, facts: facts('parent edge'),
        });
      } else if (!state.has(v)) {
        rec.step({
          title: `Follow ${edge(arc)}`, summary: `${n(v)} is new`, ...view({ current: u, arc }),
          explanation: `${n(v)} has not been visited yet, so the search continues there.`, facts: facts('tree edge'),
        });
        parent.set(v, { from: u, edge: arc.edge });
        if (visit(v)) return true;
        rec.step({
          title: `Back at ${n(u)}`, summary: `${n(v)} is finished`, ...view({ current: u }),
          explanation: `The search returns from ${n(v)} to ${n(u)} and continues with its next edge.`, facts: [{ label: 'Current vertex', value: n(u) }],
        });
      } else if (!directed || state.get(v) === 'active') {
        const down = pathFrom(parent, u);
        const at = down.vertices.indexOf(v);
        cycle = { vertices: [...down.vertices.slice(at), v], edges: [...down.edges.slice(at), arc.edge] };
        rec.step({
          title: `Back edge ${edge(arc)}`, summary: 'cycle found', ...view({ current: u, arc, role: 'cycle' }),
          explanation: `${n(v)} is already on the current path, ${directed ? 'and this edge leads back to it' : `and ${edge(arc)} is not the edge to the parent`}. The path from ${n(v)} to ${n(u)} together with this edge is a cycle.`,
          facts: facts('back edge: cycle', 'is-true'),
        });
        return true;
      } else {
        rec.step({
          title: `Skip ${edge(arc)}`, summary: `${n(v)} is finished`, ...view({ current: u, arc, role: 'rejected' }),
          explanation: `${n(v)} was visited before, but it is finished and not on the current path. No path leads from it back to ${n(u)}, so this is not a cycle.`, facts: facts('no cycle'),
        });
      }
    }
    state.set(u, 'done');
    stack.pop();
    rec.step({
      title: `Finish ${n(u)}`, summary: 'no cycle through it', ...view(),
      explanation: `All edges of ${n(u)} are checked, so it leaves the current path.`, facts: [{ label: 'Finished vertex', value: n(u) }],
    });
    return false;
  }
  graph.vertices.some(({ id }) => !state.has(id) && visit(id));

  return finishCycle(rec, graph, cycle, view(), cycle
    ? `The search met a vertex that was still on its current path. Following the path gives the cycle ${path(cycle.vertices)}.`
    : `Every vertex is finished and no back edge was found, so there is no ${directed ? 'directed ' : ''}cycle.`);
}
