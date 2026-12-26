import { DisjointSet } from '../engine/DisjointSet.js';
import { mark, namesOf, plural, roles } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';
import { chosenList, finishForest } from './forest.js';

export const name = "Kruskal's algorithm";
export const requires = { directed: false, weighted: true };

export function run({ graph }) {
  const { name: n, edge, list } = namesOf(graph);
  const sets = new DisjointSet(graph.vertices.map((v) => v.id));
  let order = graph.edges;
  const chosen = [];
  const rejected = new Set();
  const rec = recorder();

  const view = ({ now, role = 'current', sorted = true } = {}) => ({
    nodes: roles(graph, (id) => (now && (id === now.from || id === now.to) ? 'active' : chosen.some((e) => e.from === id || e.to === id) ? 'visited' : null)),
    edges: { ...mark(rejected, 'rejected'), ...mark(chosen.map((e) => e.id), 'selected'), ...(now && { [now.id]: role }) },
    data: [
      {
        kind: 'list', title: sorted ? 'Edges, sorted by weight' : 'Edges, not sorted yet', empty: 'no edges',
        items: order.map((e) => ({ key: e.id, text: `${edge(e)}: ${e.weight}`, tone: e === now ? 'active' : chosen.includes(e) ? 'good' : rejected.has(e.id) ? 'bad' : undefined })),
      },
      { kind: 'list', title: 'Components', items: sets.sets().map(({ root, members }) => ({ key: root, text: `{${list(members)}}` })) },
      chosenList(graph, chosen),
    ],
  });

  rec.ready({
    title: 'Take the cheapest edges first', ...view({ sorted: false }),
    explanation: 'Every vertex starts as its own component. Edges are taken from cheap to expensive, and an edge is kept only if it joins two different components.',
    facts: [{ label: 'Components', value: graph.vertices.length }, { label: 'Edges', value: graph.edges.length }],
  });
  order = [...graph.edges].sort((a, b) => a.weight - b.weight);
  rec.step({
    title: 'Sort the edges', summary: plural(order.length, 'edge'), ...view(),
    explanation: order.length ? 'The edges are sorted by weight, the smallest first. Negative weights come before 0. Edges with equal weight keep their order.' : 'The graph has no edges, so there is nothing to sort.',
    facts: [{ label: 'Edges', value: order.length }],
  });

  for (const e of order) {
    if (chosen.length === graph.vertices.length - 1) {
      const rest = order.length - chosen.length - rejected.size;
      rec.step({
        title: 'Everything is connected', summary: `${plural(rest, 'edge')} left`, ...view(),
        explanation: `${plural(chosen.length, 'edge')} connect${chosen.length === 1 ? 's' : ''} all ${graph.vertices.length} vertices. Every remaining edge would close a cycle, so the algorithm can stop.`,
        facts: [{ label: 'Components', value: 1 }, { label: 'Edges not needed', value: rest }],
      });
      break;
    }
    const [a, b] = [e.from, e.to].map((id) => sets.sets().find((s) => s.members.includes(id)).members);
    rec.step({
      title: `Consider ${edge(e)}`, summary: `weight ${e.weight}`, ...view({ now: e }),
      explanation: `${edge(e)} is the cheapest edge not considered yet. Find: ${n(e.from)} is in {${list(a)}} and ${n(e.to)} is in {${list(b)}}.`,
      facts: [{ label: 'Edge', value: edge(e) }, { label: 'Weight', value: e.weight }, { label: 'Same component', value: a === b || a.includes(e.to) ? 'yes' : 'no' }],
    });
    if (sets.union(e.from, e.to)) {
      chosen.push(e);
      rec.step({
        title: `Accept ${edge(e)}`, summary: 'components merge', ...view({ now: e, role: 'relaxed' }),
        explanation: `The ends are in different components, so the edge cannot close a cycle. It is accepted, and the components merge into {${list([...a, ...b])}}.`,
        facts: [{ label: 'Decision', value: 'accepted', tone: 'is-true' }, { label: 'Components left', value: sets.sets().length }],
      });
    } else {
      rejected.add(e.id);
      rec.step({
        title: `Reject ${edge(e)}`, summary: 'would close a cycle', ...view({ now: e, role: 'rejected' }),
        explanation: `${n(e.from)} and ${n(e.to)} are already connected, so this edge would close a cycle. It is rejected.`,
        facts: [{ label: 'Decision', value: 'rejected', tone: 'is-false' }, { label: 'Components left', value: sets.sets().length }],
      });
    }
  }
  return finishForest(rec, graph, chosen);
}
