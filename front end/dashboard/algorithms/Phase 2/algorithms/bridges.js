import { mark, namesOf, outgoing, plural, roles, treeEdges } from '../../Phase 1/engine/network.js';
import { recorder } from '../../Phase 1/engine/recorder.js';

export const name = 'The search for bridges and articulation points';
export const requires = {
  directed: false, ignoresWeights: true,
  directionReason: 'Bridges and articulation points are defined by the connected parts of an undirected graph.',
};

export function run({ graph }) {
  const { name: n, edge, list } = namesOf(graph);
  const out = outgoing(graph);
  const byId = new Map(graph.edges.map((e) => [e.id, e]));
  const disc = new Map();
  const low = new Map();
  const parent = new Map();
  const bridges = [];
  const points = new Set();
  const rec = recorder();

  /* The vertex and everything below it in the DFS tree. */
  const below = (id) => [id, ...[...parent].filter(([, p]) => p.from === id).flatMap(([child]) => below(child))];
  const view = ({ current, arc, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : points.has(id) ? 'cut' : disc.has(id) ? 'visited' : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }), ...mark(bridges, 'bridge') },
    badges: Object.fromEntries([...disc].map(([id, d]) => [id, `${d}/${low.get(id)}`])),
    data: [
      { kind: 'list', title: 'Bridges', empty: 'none yet', items: bridges.map((id) => ({ key: id, text: edge(byId.get(id)), tone: 'active' })) },
      { kind: 'list', title: 'Articulation points', empty: 'none yet', items: [...points].map((id) => ({ key: id, text: n(id), tone: 'active' })) },
      {
        kind: 'table', title: 'DFS tree', columns: ['Vertex', 'Disc', 'Low', 'Parent'],
        rows: graph.vertices.map(({ id }) => ({ key: id, tone: id === current ? 'active' : id === arc?.to ? 'target' : disc.has(id) ? 'visited' : undefined, cells: [n(id), disc.get(id) ?? '–', low.get(id) ?? '–', disc.has(id) && !parent.has(id) ? 'root' : n(parent.get(id)?.from)] })),
      },
    ],
  });

  rec.ready({
    title: 'Look for detours', ...view(),
    explanation: 'disc is the time at which DFS discovers a vertex. low is the smallest disc that a vertex or anything below it can reach with one extra edge. If the part below an edge has no detour upward, that edge is critical.',
    facts: [{ label: 'Vertices', value: graph.vertices.length }, { label: 'Edges', value: graph.edges.length }],
  });

  function visit(u) {
    const from = parent.get(u);
    const children = [];
    disc.set(u, disc.size + 1);
    low.set(u, disc.get(u));
    rec.step({
      title: `Visit ${n(u)}`, summary: `disc = low = ${disc.get(u)}`, ...view({ current: u }),
      explanation: `${from ? `The search goes deeper from ${n(from.from)} to ${n(u)}.` : `${n(u)} has not been visited, so it becomes the root of a DFS tree.`} It gets disc = ${disc.get(u)}, and low starts with the same value.`,
      facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Parent', value: from ? n(from.from) : 'none (root)' }, { label: 'disc', value: disc.get(u) }],
    });
    for (const arc of out.get(u)) {
      const v = arc.to;
      const before = low.get(u);
      if (arc.edge === from?.edge) {
        rec.step({
          title: `Ignore ${edge(arc)}`, summary: 'edge to the parent', ...view({ current: u, arc, role: 'rejected' }),
          explanation: `The search came to ${n(u)} through this edge. It is not a detour, so it does not count for low.`, facts: [{ label: 'Edge', value: edge(arc) }, { label: 'Kind', value: 'parent edge' }],
        });
        continue;
      }
      if (disc.has(v)) {
        low.set(u, Math.min(before, disc.get(v)));
        const upward = disc.get(v) < disc.get(u);
        rec.step({
          title: `Check ${edge(arc)}`, summary: `low(${n(u)}) = min(${before}, ${disc.get(v)}) = ${low.get(u)}`, ...view({ current: u, arc, role: low.get(u) < before ? 'relaxed' : 'rejected' }),
          explanation: upward ? `${n(v)} was visited earlier, so this back edge is a detour upward: low(${n(u)}) = min(${before}, disc(${n(v)}) = ${disc.get(v)}) = ${low.get(u)}.`
            : `${n(v)} lies below ${n(u)}. This back edge was already used from the other side, so low(${n(u)}) stays ${before}.`,
          facts: [{ label: 'Edge', value: edge(arc) }, { label: 'Kind', value: 'back edge' }, { label: `low(${n(u)})`, value: `${before} → ${low.get(u)}`, tone: low.get(u) < before ? 'is-true' : undefined }],
        });
        continue;
      }
      rec.step({
        title: `Follow ${edge(arc)}`, summary: `${n(v)} is new`, ...view({ current: u, arc }),
        explanation: `${n(v)} has not been visited, so this is an edge of the DFS tree and the search continues there.`, facts: [{ label: 'Edge', value: edge(arc) }, { label: 'Kind', value: 'tree edge' }],
      });
      parent.set(v, { from: u, edge: arc.edge });
      children.push(v);
      visit(v);
      low.set(u, Math.min(before, low.get(v)));
      rec.step({
        title: `Back at ${n(u)} from ${n(v)}`, summary: `low(${n(u)}) = min(${before}, ${low.get(v)}) = ${low.get(u)}`, ...view({ current: u, arc, role: low.get(u) < before ? 'relaxed' : 'selected' }),
        explanation: `A detour of ${n(v)} is also a detour of ${n(u)}: low(${n(u)}) = min(${before}, low(${n(v)}) = ${low.get(v)}) = ${low.get(u)}.`,
        facts: [{ label: `low(${n(u)})`, value: `${before} → ${low.get(u)}`, tone: low.get(u) < before ? 'is-true' : undefined }, { label: `low(${n(v)})`, value: low.get(v) }],
      });
      const [lv, du] = [low.get(v), disc.get(u)];
      const bridge = lv > du;
      const point = Boolean(from) && lv >= du;
      if (bridge) bridges.push(arc.edge);
      if (point) points.add(u);
      const part = list(below(v));
      const about = [
        bridge ? `low(${n(v)}) = ${lv} > disc(${n(u)}) = ${du}: ${part} has no other way up, so without ${edge(arc)} it is cut off. The edge is a bridge.`
          : `low(${n(v)}) = ${lv} is not greater than disc(${n(u)}) = ${du}: there is a detour around ${edge(arc)}, so it is no bridge.`,
        !from ? `${n(u)} is a root, so its children are counted at the end.`
          : point ? `low(${n(v)}) ≥ disc(${n(u)}), so every way from ${part} upward goes through ${n(u)}. ${n(u)} is an articulation point.`
            : `low(${n(v)}) < disc(${n(u)}), so ${part} can also get past ${n(u)}.`,
      ];
      rec.step({
        title: `Test ${edge(arc)}`, summary: [bridge && 'bridge', point && `${n(u)} is a cut vertex`].filter(Boolean).join(', ') || 'not critical', ...view({ current: u, arc, role: 'selected' }),
        explanation: about.join(' '),
        facts: [{ label: `Bridge: ${lv} > ${du}`, value: bridge ? 'yes' : 'no', tone: bridge ? 'is-true' : undefined },
          { label: from ? `Articulation point: ${lv} ≥ ${du}` : 'Articulation point', value: from ? (point ? 'yes' : 'no') : 'root: later', tone: point ? 'is-true' : undefined }],
      });
    }
    if (!from) {
      const point = children.length > 1;
      if (point) points.add(u);
      rec.step({
        title: `Check the root ${n(u)}`, summary: plural(children.length, 'child', 'children'), ...view({ current: u }),
        explanation: point ? `${n(u)} has ${children.length} children in the DFS tree: ${list(children)}. Their parts are connected only through ${n(u)}, or DFS would have found one from the other. ${n(u)} is an articulation point.`
          : `${n(u)} has ${plural(children.length, 'child', 'children')} in the DFS tree. A root is an articulation point only with more than one child, so removing it separates nothing.`,
        facts: [{ label: 'Children of the root', value: children.length }, { label: 'Articulation point', value: point ? 'yes' : 'no', tone: point ? 'is-true' : undefined }],
      });
    }
  }
  for (const { id } of graph.vertices) if (!disc.has(id)) visit(id);

  const names = bridges.map((id) => edge(byId.get(id))).join(', ');
  const cut = graph.vertices.map((v) => v.id).filter((id) => points.has(id));
  const text = `${bridges.length ? `Bridges: ${names}. Without one of them, its connected part falls apart.` : 'There are no bridges: every edge has a detour, or there are no edges.'} ${cut.length ? `Articulation points: ${list(cut)}. Without one of them, its connected part falls apart.` : 'There are no articulation points.'}`;
  const final = view();
  rec.complete({
    title: 'All critical edges and vertices found', summary: `${plural(bridges.length, 'bridge')}, ${plural(cut.length, 'articulation point')}`, ...final,
    data: final.data.map((d) => (d.empty ? { ...d, empty: 'none' } : d)), explanation: text,
    facts: [{ label: 'Bridges', value: names || 'none' }, { label: 'Articulation points', value: list(cut) }],
  });
  return rec.finish({ bridges, points: cut, headline: `${plural(bridges.length, 'bridge')} and ${plural(cut.length, 'articulation point')}`, text });
}
