import { finishCycle } from '../../Phase 1/algorithms/cycle.js';
import { DisjointSet } from '../../Phase 1/engine/DisjointSet.js';
import { mark, namesOf, outgoing, pathFrom, plural, roles } from '../../Phase 1/engine/network.js';
import { recorder } from '../../Phase 1/engine/recorder.js';

export const name = 'Cycle detection with Union-Find';
export const requires = {
  directed: false, ignoresWeights: true,
  directionReason: 'Disjoint sets do not know directions: A → B, A → C, B → C would be reported as a cycle although it is none. Use the cycle detection with DFS or BFS for directed graphs.',
};

export function run({ graph }) {
  const { name: n, edge, list, path } = namesOf(graph);
  const ids = graph.vertices.map((v) => v.id);
  const sets = new DisjointSet(ids);
  const accepted = [];
  let cycle = null;
  const rec = recorder();

  // Reads the parents without compressing them, so that showing a step does not change the structure.
  const membersOf = (root) => ids.filter((id) => sets.pathOf(id).at(-1) === root);
  const roots = () => ids.filter((id) => sets.pathOf(id).length === 1);
  const braces = (members) => `{${list(members)}}`;
  const view = ({ now, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (now && (id === now.from || id === now.to) ? 'active' : accepted.some((e) => e.from === id || e.to === id) ? 'visited' : null)),
    edges: { ...mark(accepted.map((e) => e.id), 'selected'), ...(now && { [now.id]: role }) },
    data: [
      { kind: 'list', title: 'Sets', items: roots().map((root) => ({ key: root, text: braces(membersOf(root)) })) },
      { kind: 'list', title: 'Accepted edges', empty: 'none yet', items: accepted.map((e) => ({ key: e.id, text: edge(e), tone: 'good' })) },
      {
        kind: 'table', title: 'Disjoint Set Union', columns: ['Vertex', 'Parent', 'Root', 'Size of set'],
        rows: ids.map((id) => {
          const [parent, root] = [sets.pathOf(id)[1] ?? id, sets.pathOf(id).at(-1)];
          return { key: id, tone: now && (id === now.from || id === now.to) ? 'active' : undefined, cells: [n(id), parent === id ? `${n(id)} (root)` : n(parent), n(root), root === id ? sets.sizeOf(id) : '–'] };
        }),
      },
    ],
  });

  rec.ready({
    title: 'Every vertex is its own set', ...view(),
    explanation: 'Vertices that are connected by the edges seen so far share one set. An edge whose two ends are already in the same set closes a cycle.',
    facts: [{ label: 'Sets', value: ids.length }, { label: 'Edges to check', value: graph.edges.length }],
  });

  for (const e of graph.edges) {
    const walks = [e.from, e.to].map((id) => sets.pathOf(id));
    const [a, b] = [sets.find(e.from), sets.find(e.to)];
    const compressed = [...new Set(walks.flatMap((walk) => walk.slice(0, -2)))];
    rec.step({
      title: `Check ${edge(e)}`, summary: a === b ? `same root ${n(a)}` : `roots ${n(a)} and ${n(b)}`, ...view({ now: e }),
      explanation: `Find follows the parents to the root: ${walks.map((walk) => path(walk)).join(' and ')}.${compressed.length ? ` Path compression: ${list(compressed)} now point${compressed.length === 1 ? 's' : ''} directly to the root.` : ''} ${a === b ? 'Both ends have the same root.' : 'The roots are different.'}`,
      facts: [{ label: 'Edge', value: edge(e) }, { label: `Root of ${n(e.from)}`, value: n(a) }, { label: `Root of ${n(e.to)}`, value: n(b) }, { label: 'Same set', value: a === b ? 'yes' : 'no' }],
    });
    if (a === b) {
      // The accepted edges are a forest, so there is exactly one way between the two ends.
      const out = outgoing({ ...graph, edges: accepted });
      const parent = new Map();
      const seen = new Set([e.from]);
      const stack = [e.from];
      while (stack.length) {
        const u = stack.pop();
        for (const arc of out.get(u)) if (!seen.has(arc.to)) { seen.add(arc.to); parent.set(arc.to, { from: u, edge: arc.edge }); stack.push(arc.to); }
      }
      const way = pathFrom(parent, e.to);
      cycle = { vertices: [...way.vertices, e.from], edges: [...way.edges, e.id] };
      rec.step({
        title: `${edge(e)} closes a cycle`, summary: 'cycle found', ...view({ now: e, role: 'cycle' }),
        explanation: `${n(e.from)} and ${n(e.to)} are already connected through ${path(way.vertices)}. This edge is a second connection, so it closes a cycle. The search can stop.`,
        facts: [{ label: 'Edge', value: edge(e) }, { label: 'Decision', value: 'closes a cycle', tone: 'is-false' }, { label: 'Set', value: braces(membersOf(a)) }],
      });
      break;
    }
    const [sizeA, sizeB] = [sets.sizeOf(a), sets.sizeOf(b)];
    sets.union(a, b);
    accepted.push(e);
    const root = sets.pathOf(a).at(-1);
    const child = root === a ? b : a;
    rec.step({
      title: `Accept ${edge(e)}`, summary: `${n(child)} joins ${n(root)}`, ...view({ now: e, role: 'relaxed' }),
      explanation: `The ends are in different sets, so this edge cannot close a cycle. Union by size: ${sizeA === sizeB ? 'both sets have the same size' : `the smaller set (${Math.min(sizeA, sizeB)}) joins the larger one (${Math.max(sizeA, sizeB)})`}, so the parent of ${n(child)} becomes ${n(root)}. The set is now ${braces(membersOf(root))}.`,
      facts: [{ label: 'Decision', value: 'accepted', tone: 'is-true' }, { label: `Parent of ${n(child)}`, value: n(root) }, { label: 'Sets left', value: roots().length }],
    });
  }

  return finishCycle(rec, graph, cycle, view(), cycle
    ? `An edge connected two vertices of the same set. Together with the accepted edges it forms the cycle ${path(cycle.vertices)}.`
    : `All ${plural(graph.edges.length, 'edge')} joined two different sets, so there is no cycle. ${plural(roots().length, 'set')} ${roots().length === 1 ? 'is' : 'are'} left.`);
}
