/* What the three minimum spanning tree algorithms have in common: the final step and the result. */
import { mark, namesOf, plural } from '../engine/network.js';

export const weightOf = (edges) => edges.reduce((s, e) => s + e.weight, 0);
export const chosenList = (graph, chosen) => {
  const { edge } = namesOf(graph);
  return { kind: 'list', title: `Chosen edges (total weight ${weightOf(chosen)})`, empty: 'none yet', items: chosen.map((e) => ({ key: e.id, text: `${edge(e)}: ${e.weight}`, tone: 'good' })) };
};

export function finishForest(rec, graph, chosen, data = []) {
  const { edge } = namesOf(graph);
  const trees = graph.vertices.length - chosen.length; // a forest with V vertices and k edges has V - k trees
  const total = weightOf(chosen);
  const what = trees === 1 ? 'minimum spanning tree' : 'minimum spanning forest';
  const why = trees === 1 ? `It connects all ${plural(graph.vertices.length, 'vertex', 'vertices')} with ${plural(chosen.length, 'edge')}.`
    : `The graph is not connected, so one tree cannot reach every vertex. There are ${trees} trees, one for each connected part.`;
  rec.complete({
    title: trees === 1 ? 'Minimum spanning tree complete' : 'Minimum spanning forest complete', summary: `total weight ${total}`,
    nodes: mark(graph.vertices.map((v) => v.id), 'visited'), edges: mark(chosen.map((e) => e.id), 'selected'), data: [chosenList(graph, chosen), ...data],
    explanation: `The chosen edges form a ${what} with the total weight ${total}. ${why}`,
    facts: [{ label: 'Chosen edges', value: chosen.length }, { label: 'Total weight', value: total, tone: 'is-true' }, { label: 'Trees', value: trees }],
  });
  return rec.finish({
    chosen, total, trees, headline: `${trees === 1 ? 'Minimum spanning tree' : `Minimum spanning forest with ${trees} trees`}: total weight ${total}`,
    text: `${chosen.length ? `Chosen edges: ${chosen.map((e) => `${edge(e)} (${e.weight})`).join(', ')}.` : 'There are no edges to choose.'} ${why}`,
  });
}
