/*
 * Checks a problem before an algorithm runs. The graph is never changed to fit: the user gets an
 * explanation instead. `requires` comes from the algorithm:
 *   directed, weighted   the value the graph must have
 *   directionReason      why, added to the message about the direction
 *   ignoresWeights       true when weights make no difference (no rule, only a note in the workspace)
 *   nonNegative          the reason why negative weights are refused
 *   inputs               'source' and 'destination' as needed
 *   heuristic            true when h(n) is needed
 */
import { vertexById } from '../../../graph/model/graph.js';
import { namesOf } from './network.js';

export const MAX_HEURISTIC = 99999;

/* null: h(n) = 0 everywhere. Otherwise { vertex id: text }, and every vertex needs a value. */
export function readHeuristic(graph, heuristic, destination) {
  if (!heuristic) return { values: new Map(graph.vertices.map((v) => [v.id, 0])), errors: [], invalid: {} };
  const values = new Map();
  const missing = [];
  const errors = [];
  const invalid = {};
  for (const { id, label } of graph.vertices) {
    const raw = String(heuristic[id] ?? '').trim();
    if (!raw) missing.push(label);
    else if (!/^\d+$/.test(raw) || Number(raw) > MAX_HEURISTIC) errors.push(`h(${label}) must be a whole number from 0 to ${MAX_HEURISTIC}, but it is "${raw}".`);
    else if (id === destination && Number(raw) !== 0) errors.push(`h(${label}) must be 0, because ${label} is the destination.`);
    else { values.set(id, Number(raw)); continue; }
    invalid[id] = true;
  }
  if (missing.length) errors.unshift(`Enter a heuristic value for ${missing.join(', ')}.`);
  return { values, errors, invalid };
}

export function validate(algorithm, { graph, source, destination, heuristic }) {
  const { requires, name } = algorithm;
  if (!graph.vertices.length) return { errors: ['The graph is empty. Add at least one vertex.'], invalid: {} };
  const errors = [];
  const invalid = {};
  if (requires.directed === false && graph.directed) errors.push(`${name} works on undirected graphs, but this graph is directed. Set Graph direction to Undirected.`);
  if (requires.directed === true && !graph.directed) errors.push(`${name} works on directed graphs, but this graph is undirected. Set Graph direction to Directed.`);
  if (errors.length && requires.directionReason) errors[0] += ` ${requires.directionReason}`;
  if (requires.weighted === true && !graph.weighted) errors.push(`${name} compares edge weights, but this graph is unweighted. Set Edge weight to Weighted.`);
  if (requires.weighted === false && graph.weighted) errors.push(`${name} counts edges and ignores weights, so it needs an unweighted graph. Set Edge weight to Unweighted.`);
  if (requires.nonNegative && graph.weighted) {
    const negative = graph.edges.filter((e) => e.weight < 0);
    if (negative.length) errors.push(`Negative weights are not allowed: ${negative.map((e) => `${namesOf(graph).edge(e)} (${e.weight})`).join(', ')}. ${requires.nonNegative}`);
  }
  for (const [key, id] of [['source', source], ['destination', destination]]) {
    if (requires.inputs?.includes(key) && !vertexById(graph, id)) { errors.push(`Choose the ${key} vertex.`); invalid[key] = true; }
  }
  if (requires.heuristic && !invalid.destination) {
    const read = readHeuristic(graph, heuristic, destination);
    errors.push(...read.errors);
    Object.assign(invalid, read.invalid);
  }
  return { errors, invalid };
}
