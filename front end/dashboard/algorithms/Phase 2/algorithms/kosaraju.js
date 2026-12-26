import { mark, namesOf, outgoing, roles, transpose, treeEdges } from '../../Phase 1/engine/network.js';
import { recorder } from '../../Phase 1/engine/recorder.js';
import { finishGroups, groupList, groupRole } from './groups.js';

export const name = 'Kosaraju';
export const requires = {
  directed: true, ignoresWeights: true,
  directionReason: 'In an undirected graph every path also leads back. Use Connected Components for this graph.',
};

export function run({ graph }) {
  const { name: n, edge, list } = namesOf(graph);
  const reversed = transpose(graph);
  const out = outgoing(graph);
  const back = outgoing(reversed);
  const seen = new Set(); // first pass
  const calls = []; // recursion stack of the current pass
  const finished = []; // finishing stack, top at the end
  const component = new Map();
  const groups = [];
  let parent = new Map();
  let second = false;
  const rec = recorder();

  const view = ({ current, arc, role = 'current' } = {}) => ({
    transposed: second,
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : component.has(id) ? groupRole(component.get(id)) : second ? null : finished.includes(id) ? 'visited' : seen.has(id) ? 'frontier' : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }) },
    badges: Object.fromEntries(graph.vertices.map(({ id }) => [id, second ? (component.has(id) ? `S${component.get(id) + 1}` : '') : finished.includes(id) ? `${finished.indexOf(id) + 1}.` : '']).filter(([, t]) => t)),
    data: [
      { kind: 'list', title: 'Finishing stack (top at the right)', empty: 'empty', items: finished.map((id) => ({ key: id, text: n(id) })) },
      { kind: 'list', title: 'Recursion stack (top at the right)', empty: 'empty', items: calls.map((id) => ({ key: id, text: n(id) })) },
      ...(second ? [groupList(graph, groups, 'S')] : []),
    ],
  });

  rec.ready({
    title: 'Two passes of DFS', ...view(),
    explanation: 'Two vertices are strongly connected when each can reach the other. The first pass finds a good order. The second pass runs on the transpose graph, in which every edge is reversed, and collects the components.',
    facts: [{ label: 'Vertices', value: graph.vertices.length }, { label: 'Edges', value: graph.edges.length }],
  });

  function first(u) {
    const from = parent.get(u);
    seen.add(u);
    calls.push(u);
    rec.step({
      title: `Pass 1: visit ${n(u)}`, summary: from ? `from ${n(from.from)}` : 'new start', ...view({ current: u }),
      explanation: from ? `The search goes deeper from ${n(from.from)} to ${n(u)}.` : `${n(u)} has not been visited, so a DFS starts here.`,
      facts: [{ label: 'Pass', value: '1 of 2' }, { label: 'Current vertex', value: n(u) }, { label: 'Depth', value: calls.length }],
    });
    for (const arc of out.get(u)) {
      const fresh = !seen.has(arc.to);
      rec.step({
        title: `Pass 1: ${fresh ? 'follow' : 'skip'} ${edge(arc)}`, summary: fresh ? `${n(arc.to)} is new` : `${n(arc.to)} already visited`, ...view({ current: u, arc, role: fresh ? 'current' : 'rejected' }),
        explanation: fresh ? `${n(arc.to)} has not been visited, so the search continues there.` : `${n(arc.to)} was visited before. The first pass only needs the finishing order, so the edge is skipped.`,
        facts: [{ label: 'Pass', value: '1 of 2' }, { label: 'Edge', value: edge(arc) }],
      });
      if (fresh) { parent.set(arc.to, { from: u, edge: arc.edge }); first(arc.to); }
    }
    calls.pop();
    finished.push(u);
    rec.step({
      title: `Pass 1: finish ${n(u)}`, summary: `position ${finished.length}`, ...view({ current: u }),
      explanation: `All edges of ${n(u)} are checked, so ${n(u)} is pushed on the finishing stack.${from ? ` The search returns to ${n(from.from)}.` : ''}`,
      facts: [{ label: 'Finished vertex', value: n(u) }, { label: 'Finishing stack', value: list(finished) }],
    });
  }
  for (const { id } of graph.vertices) if (!seen.has(id)) first(id);

  second = true;
  parent = new Map();
  rec.step({
    title: 'Reverse every edge', summary: 'transpose graph', ...view(), edges: mark(graph.edges.map((e) => e.id), 'current'),
    explanation: `The transpose graph has the same vertices, but A → B becomes B → A. The strongly connected components stay the same, because a way there and back is still a way there and back. Edges between components now point the other way, so a search that starts at the top of the stack cannot leave its component.`,
    facts: [{ label: 'Reversed edges', value: graph.edges.length }, { label: 'Next start', value: n(finished.at(-1)) }],
  });

  function collect(u, c) {
    const from = parent.get(u);
    component.set(u, c);
    groups[c].push(u);
    calls.push(u);
    if (from) {
      rec.step({
        title: `Pass 2: ${n(u)} joins S${c + 1}`, summary: `from ${n(from.from)}`, ...view({ current: u }),
        explanation: `In the transpose graph ${n(u)} can be reached from ${n(groups[c][0])}, so in the original graph ${n(u)} can reach ${n(groups[c][0])}. The order of the stack guarantees the other direction. ${n(u)} belongs to S${c + 1}.`,
        facts: [{ label: 'Pass', value: '2 of 2' }, { label: 'Current vertex', value: n(u) }, { label: 'Component', value: `S${c + 1}`, tone: 'is-true' }],
      });
    }
    for (const arc of back.get(u)) {
      const fresh = !component.has(arc.to);
      const own = component.get(arc.to) === c;
      rec.step({
        title: `Pass 2: ${fresh ? 'follow' : 'skip'} ${edge(arc)}`, summary: fresh ? `${n(arc.to)} is new` : `${n(arc.to)} in S${component.get(arc.to) + 1}`, ...view({ current: u, arc, role: fresh ? 'current' : 'rejected' }),
        explanation: fresh ? `${n(arc.to)} belongs to no component yet, so the search continues there.` : own ? `${n(arc.to)} is already in this component.` : `${n(arc.to)} already belongs to S${component.get(arc.to) + 1}, which is complete. The edge connects two different components.`,
        facts: [{ label: 'Pass', value: '2 of 2' }, { label: 'Reversed edge', value: edge(arc) }],
      });
      if (fresh) { parent.set(arc.to, { from: u, edge: arc.edge }); collect(arc.to, c); }
    }
    calls.pop();
  }
  while (finished.length) {
    const u = finished.pop();
    if (component.has(u)) {
      rec.step({
        title: `Pass 2: pop ${n(u)}`, summary: `already in S${component.get(u) + 1}`, ...view({ current: u }),
        explanation: `${n(u)} already belongs to S${component.get(u) + 1}, so nothing starts here.`,
        facts: [{ label: 'Pass', value: '2 of 2' }, { label: 'Popped vertex', value: n(u) }],
      });
      continue;
    }
    const c = groups.length;
    groups.push([]);
    rec.step({
      title: `Pass 2: ${n(u)} starts S${c + 1}`, summary: `top of the stack`, ...view({ current: u }),
      explanation: `${n(u)} is on top of the finishing stack and belongs to no component yet. A DFS on the transpose graph from ${n(u)} finds exactly its component.`,
      facts: [{ label: 'Pass', value: '2 of 2' }, { label: 'Popped vertex', value: n(u) }, { label: 'New component', value: `S${c + 1}` }],
    });
    collect(u, c);
    rec.step({
      title: `S${c + 1} is complete`, summary: `{${list(groups[c])}}`, ...view(),
      explanation: groups[c].length > 1 ? `The search cannot reach any other free vertex. In S${c + 1} = {${list(groups[c])}} every vertex can reach every other one.` : `The search cannot reach any other free vertex. ${n(u)} forms a component of its own, because no other vertex can both be reached from it and reach it.`,
      facts: [{ label: 'Component', value: `S${c + 1}` }, { label: 'Vertices', value: list(groups[c]) }],
    });
  }
  return finishGroups(rec, graph, groups, { prefix: 'S', word: 'strongly connected component', why: 'Within a component every vertex can reach every other one along the arrows. Between two components a path leads in one direction at most.' });
}
