/* What the three component algorithms have in common: colours, and the final step with the result. */
import { namesOf, plural } from '../../Phase 1/engine/network.js';

const COLOURS = 4;
/* The role of the i-th component. The colours repeat, so every vertex also gets its number as a badge. */
export const groupRole = (i) => `group-${(i % COLOURS) + 1}`;
export const groupList = (graph, groups, prefix) => ({
  kind: 'list', title: 'Components found', empty: 'none yet',
  items: groups.map((members, i) => ({ key: members[0], text: `${prefix}${i + 1} = {${namesOf(graph).list(members)}}`, tone: 'good' })),
});

/* groups: arrays of vertex ids; prefix: 'C' or 'S'. */
export function finishGroups(rec, graph, groups, { prefix, word, why, data = [] }) {
  const { list } = namesOf(graph);
  const of = new Map(groups.flatMap((members, i) => members.map((id) => [id, i])));
  const text = groups.map((members, i) => `${prefix}${i + 1} = {${list(members)}}`).join(', ');
  const count = plural(groups.length, word);
  rec.complete({
    title: `${count} found`, summary: groups.map((members) => `{${list(members)}}`).join(' '),
    nodes: Object.fromEntries([...of].map(([id, i]) => [id, groupRole(i)])),
    edges: Object.fromEntries(graph.edges.map((e) => [e.id, of.get(e.from) === of.get(e.to) ? 'selected' : 'rejected'])),
    badges: Object.fromEntries([...of].map(([id, i]) => [id, `${prefix}${i + 1}`])),
    data: [groupList(graph, groups, prefix), ...data],
    explanation: `${why} ${text}.`,
    facts: [{ label: 'Components', value: groups.length }, { label: 'Largest', value: plural(Math.max(...groups.map((g) => g.length)), 'vertex', 'vertices') }],
  });
  return rec.finish({ groups, count: groups.length, headline: `${count}`, text: `${text}. ${why}` });
}
