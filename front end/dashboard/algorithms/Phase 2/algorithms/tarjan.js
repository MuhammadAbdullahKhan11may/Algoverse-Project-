import { namesOf, outgoing, roles, treeEdges } from '../../Phase 1/engine/network.js';
import { recorder } from '../../Phase 1/engine/recorder.js';
import { finishGroups, groupList, groupRole } from './groups.js';
import { requires as sameRules } from './kosaraju.js';

export const name = 'Tarjan';
export const requires = sameRules;

export function run({ graph }) {
  const { name: n, edge, list } = namesOf(graph);
  const out = outgoing(graph);
  const index = new Map(); // discovery index
  const low = new Map();
  const parent = new Map();
  const stack = []; // visited, but not in a component yet
  const component = new Map();
  const groups = [];
  const rec = recorder();

  const table = (current, target) => ({
    kind: 'table', title: 'Discovery index and low-link', columns: ['Vertex', 'Index', 'Low', 'Where'],
    rows: graph.vertices.map(({ id }) => ({
      key: id, tone: id === current ? 'active' : id === target ? 'target' : component.has(id) ? 'visited' : undefined,
      cells: [n(id), index.get(id) ?? '–', low.get(id) ?? '–', component.has(id) ? `S${component.get(id) + 1}` : stack.includes(id) ? 'on the stack' : 'not visited'],
    })),
  });
  const view = ({ current, arc, role = 'current' } = {}) => ({
    nodes: roles(graph, (id) => (id === current ? 'active' : id === arc?.to ? 'target' : component.has(id) ? groupRole(component.get(id)) : stack.includes(id) ? 'frontier' : null)),
    edges: { ...treeEdges(parent), ...(arc && { [arc.edge]: role }) },
    badges: Object.fromEntries([...index].map(([id, i]) => [id, `${i}/${low.get(id)}`])),
    data: [
      { kind: 'list', title: 'Stack (top at the right)', empty: 'empty', items: stack.map((id) => ({ key: id, text: n(id) })) },
      groupList(graph, groups, 'S'),
      table(current, arc?.to),
    ],
  });

  rec.ready({
    title: 'One DFS with low-links', ...view(),
    explanation: 'Every vertex gets a discovery index. Its low-link is the smallest index it is known to reach through vertices that are still on the stack. If a vertex cannot reach anything earlier than itself, a component is complete.',
    facts: [{ label: 'Vertices', value: graph.vertices.length }, { label: 'Edges', value: graph.edges.length }],
  });

  function visit(u) {
    const from = parent.get(u);
    index.set(u, index.size);
    low.set(u, index.get(u));
    stack.push(u);
    rec.step({
      title: `Visit ${n(u)}`, summary: `index = low = ${index.get(u)}`, ...view({ current: u }),
      explanation: `${from ? `The search goes deeper to ${n(u)}.` : `${n(u)} has not been visited, so a DFS starts here.`} It gets the next index, ${index.get(u)}. So far it reaches only itself, so its low-link is ${index.get(u)}, too. It goes on the stack.`,
      facts: [{ label: 'Current vertex', value: n(u) }, { label: 'Index', value: index.get(u) }, { label: 'Low-link', value: low.get(u) }],
    });
    for (const arc of out.get(u)) {
      const v = arc.to;
      const before = low.get(u);
      if (!index.has(v)) {
        rec.step({
          title: `Follow ${edge(arc)}`, summary: `${n(v)} is new`, ...view({ current: u, arc }),
          explanation: `${n(v)} has not been visited, so the search continues there.`, facts: [{ label: 'Edge', value: edge(arc) }, { label: 'Kind', value: 'tree edge' }],
        });
        parent.set(v, { from: u, edge: arc.edge });
        visit(v);
        low.set(u, Math.min(before, low.get(v)));
        rec.step({
          title: `Back at ${n(u)} from ${n(v)}`, summary: `low(${n(u)}) = min(${before}, ${low.get(v)}) = ${low.get(u)}`, ...view({ current: u, arc, role: low.get(u) < before ? 'relaxed' : 'selected' }),
          explanation: `What ${n(v)} can reach, ${n(u)} can reach as well: low(${n(u)}) = min(${before}, low(${n(v)}) = ${low.get(v)}) = ${low.get(u)}.${component.has(v) ? ` ${n(v)} is already in S${component.get(v) + 1}, and its low-link is larger, so nothing changes.` : ''}`,
          facts: [{ label: `low(${n(u)})`, value: `${before} → ${low.get(u)}`, tone: low.get(u) < before ? 'is-true' : undefined }, { label: `low(${n(v)})`, value: low.get(v) }],
        });
      } else if (!component.has(v)) {
        low.set(u, Math.min(before, index.get(v)));
        rec.step({
          title: `Check ${edge(arc)}`, summary: `low(${n(u)}) = min(${before}, ${index.get(v)}) = ${low.get(u)}`, ...view({ current: u, arc, role: low.get(u) < before ? 'relaxed' : 'rejected' }),
          explanation: `${n(v)} is still on the stack, so it can belong to the same component. Its index counts: low(${n(u)}) = min(${before}, index(${n(v)}) = ${index.get(v)}) = ${low.get(u)}.`,
          facts: [{ label: 'Edge', value: edge(arc) }, { label: `${n(v)} on the stack`, value: 'yes' }, { label: `low(${n(u)})`, value: `${before} → ${low.get(u)}`, tone: low.get(u) < before ? 'is-true' : undefined }],
        });
      } else {
        rec.step({
          title: `Ignore ${edge(arc)}`, summary: `${n(v)} is in S${component.get(v) + 1}`, ...view({ current: u, arc, role: 'rejected' }),
          explanation: `${n(v)} is no longer on the stack: its component S${component.get(v) + 1} is complete, and no path leads back from it to ${n(u)}. The low-link must not change.`,
          facts: [{ label: 'Edge', value: edge(arc) }, { label: `${n(v)} on the stack`, value: 'no' }, { label: `low(${n(u)})`, value: before }],
        });
      }
    }
    const [i, l] = [index.get(u), low.get(u)];
    if (l < i) {
      rec.step({
        title: `${n(u)} stays on the stack`, summary: `low ${l} < index ${i}`, ...view({ current: u }),
        explanation: `All edges of ${n(u)} are checked. Its low-link ${l} is smaller than its index ${i}, so it reaches an earlier vertex on the stack and belongs to that component.`,
        facts: [{ label: 'Index', value: i }, { label: 'Low-link', value: l }, { label: 'Component complete', value: 'no' }],
      });
      return;
    }
    const members = stack.splice(stack.indexOf(u));
    groups.push(members);
    for (const id of members) component.set(id, groups.length - 1);
    rec.step({
      title: `S${groups.length} is complete`, summary: `low = index = ${i}`, ...view({ current: u }),
      explanation: `The low-link of ${n(u)} equals its index ${i}: ${n(u)} reaches nothing earlier, so it is the root of a component. Everything from the top of the stack down to ${n(u)} is popped: ${list([...members].reverse())}.`,
      facts: [{ label: 'Index', value: i }, { label: 'Low-link', value: l }, { label: `S${groups.length}`, value: list(members), tone: 'is-true' }],
    });
  }
  for (const { id } of graph.vertices) if (!index.has(id)) visit(id);

  return finishGroups(rec, graph, groups, {
    prefix: 'S', word: 'strongly connected component', data: [table()],
    why: 'Within a component every vertex can reach every other one along the arrows. Between two components a path leads in one direction at most.',
  });
}
