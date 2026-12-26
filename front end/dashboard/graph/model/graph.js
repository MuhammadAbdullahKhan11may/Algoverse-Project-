/*
 * The graph: the only place where graph data is stored. The three representations are computed
 * from it (representations.js, visualization/geometry.js), so they always show the same graph.
 *
 *   vertices  [{ id, label, x, y }]          x, y: position from 0 to 1 (layout.js)
 *   edges     [{ id, from, to, weight }]     from, to: vertex ids; weight is always stored
 *   directed, weighted                       how the edges are read
 *   placed    true once positions are chosen by hand; until then vertices stand in a circle
 *   nextId    number of the next id
 *
 * An undirected edge is stored once, in the order in which it was entered. The graph is simple:
 * no self-loops and no second edge between the same vertices (in the same direction).
 *
 * All operations are pure. They return { graph, notice? } or { errors, invalid }, where invalid
 * names the rejected fields.
 */
import { freeSpot, inCircle, place } from './layout.js';
import { checkNewLabel, checkWeight, findByLabel } from './validation.js';

export const DEFAULT_WEIGHT = 1;

const EMPTY = { vertices: [], edges: [], directed: false, weighted: false, placed: false, nextId: 1 };
const reject = (error, ...fields) => ({ errors: [error], invalid: Object.fromEntries(fields.map((f) => [f, true])) });

export const vertexById = (graph, id) => graph.vertices.find((v) => v.id === id);
export const edgeName = (graph, { from, to }) => `${vertexById(graph, from).label} ${graph.directed ? '→' : '—'} ${vertexById(graph, to).label}`;

const joins = (e, from, to, directed) => (e.from === from && e.to === to) || (!directed && e.from === to && e.to === from);
export const findEdge = (graph, from, to) => graph.edges.find((e) => joins(e, from, to, graph.directed));

/* The start of the module, and what Reset returns to: a small square graph. */
export function createSampleGraph() {
  const spots = { A: [0.18, 0.12], B: [0.82, 0.12], C: [0.18, 0.88], D: [0.82, 0.88] };
  const vertices = Object.entries(spots).map(([label, [x, y]], i) => ({ id: `v${i + 1}`, label, x, y }));
  const edges = [['v1', 'v2'], ['v1', 'v3'], ['v2', 'v4'], ['v3', 'v4']]
    .map(([from, to], i) => ({ id: `e${i + 5}`, from, to, weight: DEFAULT_WEIGHT }));
  return { ...EMPTY, vertices, edges, placed: true, nextId: 9 };
}

/* ---------- Vertices ---------- */
export function addVertex(graph, text) {
  const { value: label, error } = checkNewLabel(graph, text);
  if (error) return reject(error, 'label');
  const vertex = { id: `v${graph.nextId}`, label, ...freeSpot(graph) };
  const vertices = [...graph.vertices, vertex];
  return { graph: { ...graph, vertices: graph.placed ? vertices : inCircle(vertices), nextId: graph.nextId + 1 } };
}

/* Also removes every edge that starts or ends at the vertex. */
export function removeVertex(graph, id) {
  const vertex = vertexById(graph, id);
  if (!vertex) return reject('This vertex does not exist.', 'label');
  const vertices = graph.vertices.filter((v) => v.id !== id);
  const edges = graph.edges.filter((e) => e.from !== id && e.to !== id);
  const gone = graph.edges.length - edges.length;
  return {
    graph: { ...graph, vertices: graph.placed ? vertices : inCircle(vertices), edges, placed: graph.placed && vertices.length > 0 },
    notice: `Vertex ${vertex.label} was removed${gone ? `, together with ${gone} connected edge${gone > 1 ? 's' : ''}` : ''}.`,
  };
}

export function removeVertexByLabel(graph, text) {
  if (!String(text ?? '').trim()) return reject('Enter the label of the vertex to remove.', 'label');
  const vertex = findByLabel(graph, text);
  return vertex ? removeVertex(graph, vertex.id) : reject(`There is no vertex "${String(text).trim()}" to remove.`, 'label');
}

export function moveVertex(graph, id, x, y) {
  return { ...graph, placed: true, vertices: graph.vertices.map((v) => (v.id === id ? place(v, x, y) : v)) };
}

export const arrange = (graph) => ({ ...graph, placed: false, vertices: inCircle(graph.vertices) });

/* ---------- Edges ---------- */
function checkEnds(graph, from, to) {
  const missing = [!vertexById(graph, from) && 'from', !vertexById(graph, to) && 'to'].filter(Boolean);
  if (!missing.length) return null;
  return {
    errors: missing.map((f) => `Choose the ${f === 'from' ? 'source' : 'destination'} vertex.`),
    invalid: Object.fromEntries(missing.map((f) => [f, true])),
  };
}

export function addEdge(graph, { from, to, weight }) {
  const problem = checkEnds(graph, from, to);
  if (problem) return problem;
  if (from === to) return reject('Source and destination are the same. This module builds simple graphs, so self-loops are not allowed.', 'from', 'to');
  const existing = findEdge(graph, from, to);
  if (existing) return reject(`The edge ${edgeName(graph, existing)} already exists.`, 'from', 'to');
  const checked = graph.weighted ? checkWeight(weight) : { value: DEFAULT_WEIGHT };
  if (checked.error) return reject(checked.error, 'weight');
  const edge = { id: `e${graph.nextId}`, from, to, weight: checked.value };
  return { graph: { ...graph, edges: [...graph.edges, edge], nextId: graph.nextId + 1 } };
}

export function removeEdge(graph, id) {
  const edge = graph.edges.find((e) => e.id === id);
  if (!edge) return reject('This edge does not exist.', 'from', 'to');
  return { graph: { ...graph, edges: graph.edges.filter((e) => e.id !== id) }, notice: `Edge ${edgeName(graph, edge)} was removed.` };
}

export function removeEdgeBetween(graph, from, to) {
  const problem = checkEnds(graph, from, to);
  if (problem) return problem;
  const edge = findEdge(graph, from, to);
  return edge ? removeEdge(graph, edge.id) : reject(`There is no edge ${edgeName(graph, { from, to })} to remove.`, 'from', 'to');
}

export function setWeight(graph, id, text) {
  const { value: weight, error } = checkWeight(text);
  if (error) return reject(error, id);
  return { graph: { ...graph, edges: graph.edges.map((e) => (e.id === id ? { ...e, weight } : e)) } };
}

/* ---------- Configuration ---------- */
/* Edges that have an earlier edge in the opposite direction. An undirected graph keeps only the earlier one. */
export const oppositeEdges = (graph) => graph.edges.filter((e, i) => graph.edges.slice(0, i).some((o) => joins(o, e.to, e.from, true)));

export function setDirected(graph, directed) {
  if (directed === graph.directed) return { graph };
  if (directed) {
    return {
      graph: { ...graph, directed },
      notice: graph.edges.length ? 'Each edge now points from the vertex entered first to the vertex entered second.' : undefined,
    };
  }
  const merged = oppositeEdges(graph);
  return {
    graph: { ...graph, directed, edges: graph.edges.filter((e) => !merged.includes(e)) },
    notice: merged.length ? `Merged into their opposite edge: ${merged.map((e) => edgeName(graph, e)).join(', ')}.` : undefined,
  };
}

/* Weights stay stored in an unweighted graph; they are only hidden. */
export function setWeighted(graph, weighted) {
  if (weighted === graph.weighted) return { graph };
  const notice = weighted
    ? `Weights are shown. Edges that never got a weight have the weight ${DEFAULT_WEIGHT}.`
    : 'Weights are hidden, not deleted. They return when you switch back to weighted.';
  return { graph: { ...graph, weighted }, notice: graph.edges.length ? notice : undefined };
}

/* Clear keeps the configuration; Reset (createSampleGraph) does not. */
export const clearGraph = ({ directed, weighted }) => ({ ...EMPTY, directed, weighted });
