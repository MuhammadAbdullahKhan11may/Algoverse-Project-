import { namesOf, outgoing, plural, roles, treeEdges } from '../../Phase 1/engine/network.js';
import { recorder } from '../../Phase 1/engine/recorder.js';
import { finishGroups, groupList, groupRole } from './groups.js';

export const name = 'Connected components';
export const requires = {
  directed: false, ignoresWeights: true,
  directionReason: 'In a directed graph a path can lead there but not back. Use Strongly Connected Components for this graph.',
};

export function run({ graph }) {
  const { name: n, edge, list } = namesOf(graph);
  const out = outgoing(graph);
  const component = new Map(); // vertex id -> number of its component, from 0
  const parent = new Map();
  const groups = [];
  const queue = [];
  const rec = recorder();

  const view = ({ current, arc, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : component.has(id) ? groupRole(component.get(id)) : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }) },
    badges: Object.fromEntries([...component].map(([id, c]) => [id, `C${c + 1}`])),
    data: [
      { kind: 'list', title: 'Queue (front at the left)', empty: 'empty', items: queue.map((id) => ({ key: id, text: n(id) })) },
      groupList(graph, groups, 'C'),
      {
        kind: 'table', title: 'Vertices', columns: ['Vertex', 'Component', 'Reached from'],
        rows: graph.vertices.map(({ id }) => ({ key: id, tone: id === current ? 'active' : id === arc?.to ? 'target' : component.has(id) ? 'visited' : undefined, cells: [n(id), component.has(id) ? `C${component.get(id) + 1}` : 'not visited', n(parent.get(id)?.from)] })),
      },
    ],
  });

  rec.ready({
    title: 'Explore one component after another', ...view(),
    explanation: 'Two vertices belong to the same component when a path connects them. A BFS from any vertex reaches exactly its own component, so every new start opens a new one.',
    facts: [{ label: 'Vertices', value: graph.vertices.length }, { label: 'Edges', value: graph.edges.length }],
  });
  for (const { id: start } of graph.vertices) {
    if (component.has(start)) continue;
    const c = groups.length;
    groups.push([start]);
    component.set(start, c);
    queue.push(start);
    rec.step({
      title: `Component C${c + 1} starts at ${n(start)}`, summary: `${n(start)} is not visited`, ...view(),
      explanation: `${c ? `No earlier search reached ${n(start)}, so no path connects it to the components before.` : `${n(start)} is the first vertex.`} It opens component C${c + 1} and enters the queue.`,
      facts: [{ label: 'New component', value: `C${c + 1}` }, { label: 'Start vertex', value: n(start) }],
    });
    while (queue.length) {
      const u = queue.shift();
      rec.step({
        title: `Take ${n(u)} from the queue`, summary: plural(out.get(u).length, 'edge'), ...view({ current: u }),
        explanation: out.get(u).length ? `All edges of ${n(u)} are checked. Every neighbor belongs to C${c + 1}, too.` : `${n(u)} has no edges. An isolated vertex is a component of its own.`,
        facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Component', value: `C${c + 1}` }],
      });
      for (const arc of out.get(u)) {
        const v = arc.to;
        const fresh = !component.has(v);
        if (fresh) {
          component.set(v, c);
          groups[c].push(v);
          parent.set(v, { from: u, edge: arc.edge });
          queue.push(v);
        }
        rec.step({
          title: fresh ? `${n(v)} joins C${c + 1}` : `Check ${edge(arc)}`, summary: fresh ? `through ${edge(arc)}` : `${n(v)} already in C${c + 1}`, ...view({ current: u, arc, role: fresh ? 'relaxed' : 'rejected' }),
          explanation: fresh ? `${edge(arc)} connects ${n(v)} with ${n(u)}, so both are in the same component. ${n(v)} enters the queue.` : `${n(v)} was already visited in this component, so nothing changes.`,
          facts: [{ label: 'Edge', value: edge(arc) }, { label: 'Vertex', value: n(v) }, { label: 'Component', value: `C${c + 1}`, tone: fresh ? 'is-true' : undefined }],
        });
      }
    }
    rec.step({
      title: `Component C${c + 1} is complete`, summary: `{${list(groups[c])}}`, ...view(),
      explanation: `The queue is empty, so everything connected to ${n(start)} was found: ${list(groups[c])}.`,
      facts: [{ label: 'Component', value: `C${c + 1}` }, { label: 'Vertices', value: groups[c].length }],
    });
  }
  return finishGroups(rec, graph, groups, { prefix: 'C', word: 'connected component', why: 'Within a component a path connects any two vertices, and no edge leads from one component to another.' });
}
