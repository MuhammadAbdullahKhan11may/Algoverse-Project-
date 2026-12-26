import { DisjointSet } from '../engine/DisjointSet.js';
import { mark, namesOf, plural, roles } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';
import { chosenList, finishForest } from './forest.js';

export const name = "Borůvka's algorithm";
export const requires = { directed: false, weighted: true };

export function run({ graph }) {
  const { edge, list } = namesOf(graph);
  const sets = new DisjointSet(graph.vertices.map((v) => v.id));
  const chosen = [];
  let picks = []; // of this phase: { members, edge, state }
  const rec = recorder();
  const braces = (members) => `{${list(members)}}`;

  const view = ({ now, members, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (members?.includes(id) ? 'active' : chosen.some((e) => e.from === id || e.to === id) ? 'visited' : null)),
    edges: { ...mark(picks.filter((p) => p.edge).map((p) => p.edge.id), 'candidate'), ...mark(chosen.map((e) => e.id), 'selected'), ...(now && { [now.id]: role }) },
    data: [
      { kind: 'list', title: 'Components', items: sets.sets().map((s) => ({ key: s.root, text: braces(s.members) })) },
      ...(picks.length ? [{
        kind: 'table', title: 'Cheapest edge of each component in this phase', columns: ['Component', 'Cheapest edge', 'Weight', 'State'],
        rows: picks.map((p) => ({ key: p.members[0], tone: p.members === members ? 'active' : undefined, cells: [braces(p.members), p.edge ? edge(p.edge) : 'none', p.edge?.weight ?? '–', p.state] })),
      }] : []),
      chosenList(graph, chosen),
    ],
  });

  rec.ready({
    title: 'Every component picks its cheapest edge', ...view(),
    explanation: 'Every vertex starts as its own component. In each phase, every component picks its cheapest edge to another component, and all picked edges are added together.',
    facts: [{ label: 'Components', value: graph.vertices.length }, { label: 'Edges', value: graph.edges.length }],
  });

  for (let phase = 1; ; phase += 1) {
    const components = sets.sets();
    // Equal weights are decided by the position of the edge. Without one fixed rule, ties could close a cycle.
    const cheapest = new Map();
    for (const e of graph.edges) {
      const [a, b] = [sets.find(e.from), sets.find(e.to)];
      if (a === b) continue;
      for (const root of [a, b]) if (!cheapest.has(root) || e.weight < cheapest.get(root).weight) cheapest.set(root, e);
    }
    if (!cheapest.size) break;
    picks = [];
    rec.step({
      title: `Phase ${phase} begins`, summary: plural(components.length, 'component'), ...view(),
      explanation: `There are ${plural(components.length, 'component')}: ${components.map((c) => braces(c.members)).join(', ')}. Each one looks for its cheapest edge to another component.`,
      facts: [{ label: 'Phase', value: phase }, { label: 'Components', value: components.length }],
    });
    for (const { root, members } of components) {
      const e = cheapest.get(root);
      const tie = e && graph.edges.some((o) => o !== e && o.weight === e.weight && (sets.find(o.from) === root) !== (sets.find(o.to) === root));
      picks.push({ members, edge: e, state: e ? 'picked' : 'finished' });
      rec.step({
        title: e ? `${braces(members)} picks ${edge(e)}` : `${braces(members)} is finished`, summary: e ? `weight ${e.weight}` : 'no outgoing edge', ...view({ now: e, members }),
        explanation: e ? `${edge(e)} (${e.weight}) is the cheapest edge that leaves ${braces(members)}.${tie ? ' Another edge has the same weight; the one entered first wins.' : ''}`
          : `No edge leaves ${braces(members)}, so it is a complete tree of the forest.`,
        facts: [{ label: 'Component', value: braces(members) }, { label: 'Cheapest edge', value: e ? edge(e) : 'none' }, ...(e ? [{ label: 'Weight', value: e.weight }] : [])],
      });
    }
    for (const pick of picks) {
      const e = pick.edge;
      if (!e) continue;
      if (sets.union(e.from, e.to)) {
        chosen.push(e);
        pick.state = 'added';
        const merged = sets.sets().find((s) => s.members.includes(e.from)).members;
        rec.step({
          title: `Add ${edge(e)}`, summary: 'components merge', ...view({ now: e, members: merged, role: 'relaxed' }),
          explanation: `${edge(e)}, picked by ${braces(pick.members)}, is added. Its two components merge into ${braces(merged)}.`,
          facts: [{ label: 'Edge', value: edge(e) }, { label: 'Decision', value: 'accepted', tone: 'is-true' }, { label: 'Components left', value: sets.sets().length }],
        });
      } else {
        pick.state = 'duplicate';
        rec.step({
          title: `${edge(e)} is already there`, summary: 'duplicate pick', ...view({ now: e, members: pick.members, role: 'selected' }),
          explanation: `${braces(pick.members)} picked ${edge(e)} too, but the component at its other end picked the same edge and it was already added. It counts only once.`,
          facts: [{ label: 'Edge', value: edge(e) }, { label: 'Decision', value: 'redundant', tone: 'is-false' }, { label: 'Components left', value: sets.sets().length }],
        });
      }
    }
  }
  picks = [];
  rec.step({
    title: 'No component can grow', summary: plural(sets.sets().length, 'component'), ...view(),
    explanation: sets.sets().length === 1 ? 'Only one component is left, so the tree is complete.' : 'No edge connects two different components any more, so the forest is complete.',
    facts: [{ label: 'Components', value: sets.sets().length }],
  });
  return finishForest(rec, graph, chosen);
}
