import { toAdjacencyMatrix } from '../../../graph/model/representations.js';
import { findEdge } from '../../../graph/model/graph.js';
import { mark, namesOf, plural, show, sum } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';

export const name = 'Floyd-Warshall';
export const requires = {};

export function run({ graph }) {
  const { name: n, list, path } = namesOf(graph);
  const ids = graph.vertices.map((v) => v.id);
  // null in the adjacency matrix means "no edge"; 0 is a real weight.
  const distance = toAdjacencyMatrix(graph).cells.map((row, i) => row.map((cell, j) => (i === j ? 0 : cell ?? Infinity)));
  const next = distance.map((row, i) => row.map((d, j) => (i !== j && d < Infinity ? j : null)));
  const rec = recorder();

  const view = ({ k, i, j, tones = {}, nodes } = {}) => ({
    nodes: nodes ?? { ...(k !== undefined && { [ids[k]]: 'active' }), ...(i !== undefined && i !== k && { [ids[i]]: 'target' }), ...(j !== undefined && j !== k && { [ids[j]]: 'target' }) },
    data: [{
      kind: 'matrix', title: 'Distance matrix (row = from, column = to)', labels: graph.vertices.map((v) => v.label),
      cells: distance.map((row, a) => row.map((d, b) => ({
        text: show(d),
        tone: tones[`${a},${b}`] ?? (a === i && b === j ? 'changed' : (a === i && b === k) || (a === k && b === j) ? 'used' : i === undefined && k !== undefined && (a === k || b === k) ? 'line' : undefined),
      }))),
    }],
  });

  rec.ready({
    title: 'Shortest paths between all pairs', ...view(),
    explanation: 'The matrix starts with the direct edges: the weight where an edge exists (0 is a normal weight), 0 on the diagonal, and ∞ where there is no edge.',
    facts: [{ label: 'Vertices', value: ids.length }, { label: 'Matrix cells', value: ids.length ** 2 }],
  });

  ids.forEach((_, k) => {
    rec.step({
      title: `Allow ${n(ids[k])} as intermediate vertex`, summary: `k = ${n(ids[k])}`, ...view({ k }),
      explanation: `For every pair the algorithm now asks: is the way through ${n(ids[k])} shorter? Only row and column ${n(ids[k])} are needed for the answer.`,
      facts: [{ label: 'Intermediate vertex k', value: n(ids[k]) }, { label: 'Allowed so far', value: list(ids.slice(0, k + 1)) }, { label: 'Pairs compared', value: ids.length ** 2 }],
    });
    let updates = 0;
    ids.forEach((__, i) => ids.forEach((___, j) => {
      const [first, second, old] = [distance[i][k], distance[k][j], distance[i][j]];
      if (first === Infinity || second === Infinity || first + second >= old) return;
      distance[i][j] = first + second;
      next[i][j] = next[i][k];
      updates += 1;
      const [a, b, c] = [ids[i], ids[j], ids[k]].map(n);
      rec.step({
        title: `Update ${a} → ${b}`, summary: `${show(old)} → ${first + second}`, ...view({ k, i, j }),
        explanation: `From ${a} to ${b} through ${c}: ${sum(first, second)} = ${first + second}, which is less than ${show(old)}.${i === j ? ` A negative value on the diagonal means that ${a} lies on a negative cycle.` : ''}`,
        facts: [{ label: 'Intermediate vertex k', value: c }, { label: `${a} → ${c}`, value: first }, { label: `${c} → ${b}`, value: second },
          { label: `${a} → ${b}`, value: `${show(old)} → ${first + second}`, tone: 'is-true' }],
      });
    }));
    if (!updates) {
      rec.step({
        title: `${n(ids[k])} shortens nothing`, summary: '0 updates', ...view({ k }),
        explanation: `No pair has a shorter path through ${n(ids[k])}, so the matrix stays as it is.`,
        facts: [{ label: 'Intermediate vertex k', value: n(ids[k]) }, { label: 'Updates', value: 0 }],
      });
    }
  });

  const negative = ids.map((_, i) => i).filter((i) => distance[i][i] < 0);
  rec.step({
    title: 'Check the diagonal', summary: negative.length ? `negative: ${list(negative.map((i) => ids[i]))}` : 'no negative value',
    ...view({ nodes: mark(negative.map((i) => ids[i]), 'cycle'), tones: Object.fromEntries(ids.map((_, i) => [`${i},${i}`, distance[i][i] < 0 ? 'bad' : 'used'])) }),
    outcome: negative.length ? 'not-found' : undefined,
    explanation: negative.length
      ? `${list(negative.map((i) => ids[i]))} can return to itself with a negative total, so ${negative.length > 1 ? 'these vertices lie' : 'it lies'} on a negative cycle.${graph.directed ? '' : ' In an undirected graph a single negative edge is enough, because it can be crossed back and forth.'}`
      : 'Every diagonal value is 0, so there is no negative cycle and all distances are valid.',
    facts: [{ label: 'Negative diagonal values', value: negative.length, tone: negative.length ? 'is-false' : 'is-true' }],
  });

  // A pair is undefined when its path can pass through a vertex of a negative cycle.
  const reach = distance.map((row) => row.map((d) => d < Infinity));
  const bad = {};
  ids.forEach((_, i) => ids.forEach((__, j) => {
    if (negative.some((t) => reach[i][t] && reach[t][j])) { distance[i][j] = -Infinity; bad[`${i},${j}`] = 'bad'; }
  }));
  const undefinedPairs = Object.keys(bad).length;
  rec.complete({
    title: negative.length ? 'Some shortest paths are undefined' : 'All pairs are final', summary: negative.length ? 'negative cycle' : 'no negative cycle',
    ...view({ nodes: mark(negative.map((i) => ids[i]), 'cycle'), tones: bad }), outcome: negative.length ? 'not-found' : undefined,
    explanation: negative.length
      ? `${plural(undefinedPairs, 'pair')} can use a negative cycle and has no shortest path (−∞). The other values are correct.`
      : 'Each cell holds the length of the shortest path from its row to its column. ∞ means that there is no path.',
    facts: [{ label: 'Negative cycle', value: negative.length ? 'yes' : 'none', tone: negative.length ? 'is-false' : 'is-true' }, { label: 'Undefined pairs', value: undefinedPairs }],
  });

  const pathBetween = (from, to) => {
    const [i, j] = [ids.indexOf(from), ids.indexOf(to)];
    if (!Number.isFinite(distance[i][j])) return null;
    const vertices = [from];
    const edges = [];
    for (let at = i; at !== j; at = next[at][j]) {
      edges.push(findEdge(graph, ids[at], ids[next[at][j]]).id);
      vertices.push(ids[next[at][j]]);
    }
    return { vertices, edges, cost: distance[i][j] };
  };
  return rec.finish({
    ids, matrix: distance, negative: negative.map((i) => ids[i]), pathBetween, describe: (p) => path(p.vertices), failed: negative.length > 0,
    distanceBetween: (from, to) => distance[ids.indexOf(from)][ids.indexOf(to)],
    headline: negative.length ? 'Negative cycle: some shortest paths are undefined' : 'Shortest distances between all pairs',
    text: negative.length ? `Negative diagonal value at ${list(negative.map((i) => ids[i]))}. Pairs marked −∞ have no shortest path.` : 'The final matrix is shown above. Choose two vertices to see their path.',
  });
}
