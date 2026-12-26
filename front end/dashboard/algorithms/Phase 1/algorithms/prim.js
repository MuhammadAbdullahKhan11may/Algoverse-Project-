import { MinHeap } from '../engine/MinHeap.js';
import { mark, namesOf, outgoing, plural, roles } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';
import { chosenList, finishForest } from './forest.js';

export const name = "Prim's algorithm";
export const requires = { directed: false, weighted: true, inputs: ['source'] };

export function run({ graph, source }) {
  const { name: n, edge, list } = namesOf(graph);
  const out = outgoing(graph);
  const byId = new Map(graph.edges.map((e) => [e.id, e]));
  const inTree = new Set();
  const chosen = [];
  const rejected = new Set();
  const heap = new MinHeap(); // edge id -> weight
  const reached = new Map(); // edge id -> the vertex outside the tree when the edge became a candidate
  const rec = recorder();

  const view = ({ active, now, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (id === active ? 'active' : inTree.has(id) ? 'visited' : heap.sorted().some((q) => reached.get(q.key) === id) ? 'frontier' : null)),
    edges: { ...mark(rejected, 'rejected'), ...mark(heap.sorted().map((q) => q.key), 'candidate'), ...mark(chosen.map((e) => e.id), 'selected'), ...(now && { [now]: role }) },
    data: [
      { kind: 'list', title: 'Candidate edges (cheapest first)', empty: 'empty', items: heap.sorted().map((q) => ({ key: q.key, text: `${edge(byId.get(q.key))}: ${q.priority}` })) },
      chosenList(graph, chosen),
    ],
  });
  const grow = (u) => {
    inTree.add(u);
    const fresh = out.get(u).filter((a) => !inTree.has(a.to));
    for (const a of fresh) { heap.set(a.edge, a.cost); reached.set(a.edge, a.to); }
    return fresh;
  };
  const freshText = (fresh, u) => (fresh.length ? `New candidates: ${fresh.map((a) => `${edge(a)} (${a.cost})`).join(', ')}.` : `${n(u)} brings no new candidates, because none of its edges leaves the tree.`);

  rec.ready({
    title: `Grow a tree from ${n(source)}`, ...view(),
    explanation: `The tree starts with ${n(source)} alone. Again and again, the cheapest edge that leaves the tree is added.`,
    facts: [{ label: 'Start vertex', value: n(source) }, { label: 'Edges', value: graph.edges.length }],
  });

  const starts = [source, ...graph.vertices.map((v) => v.id).filter((id) => id !== source)];
  for (const start of starts) {
    if (inTree.has(start)) continue;
    const first = start === source;
    const before = inTree.size;
    const fresh = grow(start);
    rec.step({
      title: first ? `Start with ${n(start)}` : `New tree from ${n(start)}`, summary: plural(fresh.length, 'new candidate'), ...view({ active: start }),
      explanation: `${first ? `${n(start)} is the first vertex of the tree.` : `No candidate is left, but ${plural(graph.vertices.length - before, 'vertex is', 'vertices are')} still outside. The graph is not connected, so a new tree begins at ${n(start)}.`} ${freshText(fresh, start)}`,
      facts: [{ label: 'Vertices in the forest', value: `${inTree.size} of ${graph.vertices.length}` }, { label: 'New candidates', value: fresh.length }],
    });
    while (heap.size) {
      const { key, priority } = heap.pop();
      const e = byId.get(key);
      const v = reached.get(key);
      if (inTree.has(v)) {
        rejected.add(key);
        rec.step({
          title: `Reject ${edge(e)}`, summary: 'would close a cycle', ...view({ now: key, role: 'rejected' }),
          explanation: `${edge(e)} (${priority}) is the cheapest candidate, but both of its ends are already in the tree. It would close a cycle, so it is rejected.`,
          facts: [{ label: 'Edge', value: edge(e) }, { label: 'Weight', value: priority }, { label: 'Decision', value: 'rejected', tone: 'is-false' }],
        });
        continue;
      }
      chosen.push(e);
      rec.step({
        title: `Choose ${edge(e)}`, summary: `weight ${priority}`, ...view({ active: v, now: key, role: 'relaxed' }),
        explanation: `${edge(e)} (${priority}) is the cheapest edge that leaves the tree. It connects ${n(v)}, which is not in the tree yet.`,
        facts: [{ label: 'Edge', value: edge(e) }, { label: 'Weight', value: priority }, { label: 'Decision', value: 'chosen', tone: 'is-true' }],
      });
      const more = grow(v);
      rec.step({
        title: `Add ${n(v)} to the tree`, summary: plural(more.length, 'new candidate'), ...view({ active: v }),
        explanation: `${n(v)} now belongs to the tree. ${freshText(more, v)}`,
        facts: [{ label: 'Vertices in the tree', value: list(inTree) }, { label: 'New candidates', value: more.length }],
      });
    }
  }
  return finishForest(rec, graph, chosen);
}
