/*
 * Checks the graph model, first with fixed cases for every rule, then with random operations against
 * a separately written model: a list of labels and a plain Map "A>B" -> weight.
 * After every operation all three representations are compared with that model.
 * Run: node tests/logic.test.mjs [random operations] [seed]
 */
import {
  addEdge, addVertex, arrange, clearGraph, createSampleGraph, moveVertex, oppositeEdges, removeEdge, removeEdgeBetween, removeVertex,
  removeVertexByLabel, setDirected, setWeight, setWeighted,
} from '../model/graph.js';
import { toAdjacencyList, toAdjacencyMatrix } from '../model/representations.js';
import { MAX_VERTICES, checkWeight, findByLabel } from '../model/validation.js';
import { METRICS, drawGraph, toPixels, toPosition } from '../visualization/geometry.js';
import { TECHNIQUE_CONTENT } from '../learning/content.js';
import { GRAPH_TECHNIQUES } from '../techniques.js';

const RUNS = Number(process.argv[2] ?? 6000);
let seed = Number(process.argv[3] ?? 1);
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const rnd = (a, b) => a + Math.floor(random() * (b - a + 1));
const pick = (list) => list[rnd(0, list.length - 1)];

let checks = 0; let failed = 0; let where = '';
const ok = (cond, what) => { checks += 1; if (!cond) { failed += 1; if (failed <= 20) console.log(`FAIL ${where}: ${what}`); } };
const same = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)} instead of ${JSON.stringify(b)}`);
const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };

let through = 0; let clear = 0; // straight edges that cross a third vertex, or do not
const idOf = (g, label) => findByLabel(g, label)?.id ?? null;
const areas = [{ ...METRICS.regular, width: 720 }, { ...METRICS.compact, width: 268 }];

/* model: { labels: [...], edges: Map "from>to" -> weight, directed, weighted } */
function compare(g, m) {
  const label = new Map(g.vertices.map((v) => [v.id, v.label]));
  same([...label.values()], m.labels, 'vertices');
  same(g.edges.map((e) => `${label.get(e.from)}>${label.get(e.to)}=${e.weight}`), [...m.edges].map(([k, w]) => `${k}=${w}`), 'edges');
  ok(new Set([...g.vertices, ...g.edges].map((x) => x.id)).size === g.vertices.length + g.edges.length, 'ids are unique');
  ok(g.vertices.every((v) => v.x >= 0 && v.x <= 1 && v.y >= 0 && v.y <= 1), 'positions are inside');
  same([g.directed, g.weighted], [m.directed, m.weighted], 'configuration');

  // What a cell must show, computed for each pair from the model alone
  const weight = (a, b) => m.edges.get(`${a}>${b}`) ?? (m.directed ? undefined : m.edges.get(`${b}>${a}`));
  const { cells, vertices } = toAdjacencyMatrix(g);
  same(vertices.map((v) => v.label), m.labels, 'matrix labels');
  m.labels.forEach((a, i) => m.labels.forEach((b, j) => {
    const w = weight(a, b);
    ok(cells[i][j] === (w === undefined ? null : m.weighted ? w : 1), `matrix ${a},${b} = ${cells[i][j]}`);
    if (!m.directed) ok(cells[i][j] === cells[j][i], `matrix symmetric at ${a},${b}`);
  }));
  const list = toAdjacencyList(g);
  same(list.map((r) => r.vertex.label), m.labels, 'list rows');
  for (const { vertex: { label: a }, neighbors } of list) {
    const expected = m.labels.filter((b) => weight(a, b) !== undefined).map((b) => `${b}:${weight(a, b)}`).sort();
    same(neighbors.map((n) => `${n.vertex.label}:${n.weight}`).sort(), expected, `list of ${a}`);
  }
  for (const area of areas) {
    const drawing = drawGraph(g, area);
    same(drawing.nodes.map((n) => n.label), m.labels, 'drawn nodes');
    ok(drawing.nodes.every((n) => n.x >= area.r && n.x <= area.width - area.r && n.y >= area.r && n.y <= area.height - area.r), 'nodes are inside the area');
    same(drawing.edges.map((e) => `${e.a.label}>${e.b.label}`), [...m.edges.keys()], 'drawn edges');
    for (const e of drawing.edges) {
      if (!e.d) continue;
      const n = e.d.match(/-?[\d.]+/g).map(Number);
      ok(Math.abs(Math.hypot(n[0] - e.a.x, n[1] - e.a.y) - area.r) < 0.1, 'edge starts at its vertex');
      ok(Math.abs(Math.hypot(n.at(-2) - e.b.x, n.at(-1) - e.b.y) - area.r - (m.directed ? 2 : 0)) < 0.1, 'edge ends at its vertex');
      ok(m.weighted ? e.label?.text === String(e.weight) : !e.label, 'weight label');
      if (m.directed && m.edges.has(`${e.b.label}>${e.a.label}`)) ok(e.d.includes('Q'), 'opposite edges are bent');
      if (e.d.includes('L')) {
        const [x1, y1, x2, y2] = n;
        const long = Math.hypot(x2 - x1, y2 - y1);
        const hit = drawing.nodes.some((v) => {
          const t = ((v.x - x1) * (x2 - x1) + (v.y - y1) * (y2 - y1)) / long ** 2;
          return v.id !== e.from && v.id !== e.to && t > 0 && t < 1 && Math.abs((v.x - x1) * (y2 - y1) - (v.y - y1) * (x2 - x1)) / long < area.r - 1;
        });
        if (hit) through += 1; else clear += 1;
      }
    }
    const curves = drawing.edges.filter((e) => e.d).map((e) => e.d);
    // Vertices dragged onto exactly the same point necessarily share their lines.
    const apart = new Set(drawing.nodes.map((n) => `${n.x},${n.y}`)).size === drawing.nodes.length;
    if (apart) ok(new Set(curves).size === curves.length, 'no two edges on the same line');
  }
}

const modelOf = (g) => {
  const label = new Map(g.vertices.map((v) => [v.id, v.label]));
  return { labels: [...label.values()], edges: new Map(g.edges.map((e) => [`${label.get(e.from)}>${label.get(e.to)}`, e.weight])), directed: g.directed, weighted: g.weighted };
};
const rejected = (result, fields, what) => {
  ok(!result.graph && result.errors?.length > 0 && result.errors.every(Boolean), `${what} is rejected`);
  same(Object.keys(result.invalid ?? {}).sort(), [...fields].sort(), `${what}: marked fields`);
};

/* ---------- Fixed cases ---------- */
where = 'fixed';
const sample = freeze(createSampleGraph());
compare(sample, { labels: ['A', 'B', 'C', 'D'], edges: new Map([['A>B', 1], ['A>C', 1], ['B>D', 1], ['C>D', 1]]), directed: false, weighted: false });
same(toAdjacencyList(sample).map((r) => r.neighbors.map((n) => n.vertex.label).join('')), ['BC', 'AD', 'AD', 'BC'], 'the example of the specification');

const [A, B, C, D] = ['A', 'B', 'C', 'D'].map((l) => idOf(sample, l));
same(addVertex(sample, ' E ').graph.vertices.at(-1).label, 'E', 'label is trimmed');
for (const bad of ['', '   ', null, 'A', 'a', ' b ', 'A B', 'x!', 'é', 'ABCDEF']) rejected(addVertex(sample, bad), ['label'], `vertex "${bad}"`);
for (const bad of ['', ' ', 'Z']) rejected(removeVertexByLabel(sample, bad), ['label'], `removing vertex "${bad}"`);
rejected(removeVertex(sample, 'v99'), ['label'], 'removing an unknown id');
const withoutB = removeVertexByLabel(sample, 'b');
compare(withoutB.graph, { labels: ['A', 'C', 'D'], edges: new Map([['A>C', 1], ['C>D', 1]]), directed: false, weighted: false });
ok(/2 connected edges/.test(withoutB.notice), 'the notice names the removed edges');

rejected(addEdge(sample, { from: null, to: B }), ['from'], 'missing source');
rejected(addEdge(sample, { from: A, to: null }), ['to'], 'missing destination');
rejected(addEdge(sample, { from: null, to: null }), ['from', 'to'], 'missing both');
rejected(addEdge(sample, { from: A, to: 'v99' }), ['to'], 'unknown destination');
rejected(addEdge(sample, { from: A, to: A }), ['from', 'to'], 'self-loop');
rejected(addEdge(sample, { from: A, to: B }), ['from', 'to'], 'duplicate edge');
rejected(addEdge(sample, { from: B, to: A }), ['from', 'to'], 'duplicate undirected edge the other way');
rejected(removeEdgeBetween(sample, A, D), ['from', 'to'], 'removing a missing edge');
rejected(removeEdgeBetween(sample, null, D), ['from'], 'removing without source');
rejected(removeEdge(sample, 'e99'), ['from', 'to'], 'removing an unknown edge');
ok(removeEdgeBetween(sample, B, A).graph.edges.length === 3, 'an undirected edge is removed from either side');

const directed = freeze(setDirected(sample, true).graph);
rejected(addEdge(directed, { from: A, to: B }), ['from', 'to'], 'duplicate directed edge');
rejected(removeEdgeBetween(directed, B, A), ['from', 'to'], 'removing B → A when only A → B exists');
same(toAdjacencyMatrix(directed).cells, [[null, 1, 1, null], [null, null, null, 1], [null, null, null, 1], [null, null, null, null]], 'A → B does not create B → A');
const both = freeze(addEdge(directed, { from: B, to: A }).graph);
same(oppositeEdges(both).map((e) => [e.from, e.to]), [[B, A]], 'opposite edges');
same(setDirected(both, false).graph.edges, sample.edges, 'merging keeps the earlier edge');
same(setDirected(setDirected(sample, true).graph, false).graph, sample, 'direction there and back');

const weighted = freeze(setWeighted(sample, true).graph);
for (const bad of ['', ' ', undefined, 'abc', '1.5', '4x', '0.5', '1000', '-1000', '1e2']) {
  ok(checkWeight(bad).error, `weight "${bad}" is rejected`);
  rejected(addEdge(weighted, { from: A, to: D, weight: bad }), ['weight'], `edge with weight "${bad}"`);
}
const heavy = freeze(addEdge(weighted, { from: A, to: D, weight: ' -7 ' }).graph);
same(heavy.edges.at(-1).weight, -7, 'negative weight');
const light = setWeighted(heavy, false);
ok(/not deleted/.test(light.notice), 'hiding weights is announced');
same(toAdjacencyMatrix(light.graph).cells[0], [null, 1, 1, 1], 'unweighted cells are 1');
same(setWeighted(light.graph, true).graph, heavy, 'weights return');
same(setWeight(heavy, heavy.edges[0].id, '42').graph.edges[0].weight, 42, 'weight is changed');
rejected(setWeight(heavy, heavy.edges[0].id, 'x'), [heavy.edges[0].id], 'changing to an invalid weight');

/* ---------- Weight 0 ---------- */
for (const [text, value] of [['0', 0], ['-0', 0], ['+0', 0], ['5', 5], ['-3', -3], ['999', 999], ['-999', -999]]) {
  ok(Object.is(checkWeight(text).value, value), `weight "${text}" is accepted as ${value}`);
}
for (const isDirected of [true, false]) {
  where = `weight 0, ${isDirected ? 'directed' : 'undirected'}`;
  let z = clearGraph({ directed: isDirected, weighted: true });
  for (const label of ['A', 'B', 'C']) z = addVertex(z, label).graph;
  const [a, b, c] = ['A', 'B', 'C'].map((l) => idOf(z, l));
  const zero = freeze(addEdge(z, { from: a, to: b, weight: '0' }).graph);
  const expected = { labels: ['A', 'B', 'C'], edges: new Map([['A>B', 0]]), directed: isDirected, weighted: true };
  compare(zero, expected);
  same(toAdjacencyMatrix(zero).cells, [[null, 0, null], [isDirected ? null : 0, null, null], [null, null, null]], 'matrix');
  same(toAdjacencyList(zero).map((r) => r.neighbors.map((n) => [n.vertex.label, n.weight])), [[['B', 0]], isDirected ? [] : [['A', 0]], []], 'list');
  for (const area of areas) same(drawGraph(zero, area).edges.map((e) => [e.a.label, e.b.label, e.label.text, Boolean(e.d)]), [['A', 'B', '0', true]], 'drawing');
  rejected(addEdge(zero, { from: a, to: b, weight: '4' }), ['from', 'to'], 'duplicate of a zero-weight edge');
  const id = zero.edges[0].id;
  same(setWeight(setWeight(zero, id, '5').graph, id, '0').graph, zero, 'weight 0 to 5 and back');
  const hidden = setWeighted(zero, false).graph;
  same(toAdjacencyMatrix(hidden).cells[0], [null, 1, null], 'an unweighted cell is 1');
  same(setWeighted(hidden, true).graph, zero, 'weight 0 returns');
  same(setDirected(setDirected(zero, !isDirected).graph, isDirected).graph, zero, 'direction there and back keeps weight 0');
  same(removeEdgeBetween(zero, a, b).graph.edges, [], 'zero-weight edge is removed');
  same(removeVertex(addEdge(zero, { from: b, to: c, weight: '-3' }).graph, a).graph.edges.map((e) => e.weight), [-3], 'removing a vertex removes its zero-weight edge only');
}
where = 'fixed';

const cleared = clearGraph(setDirected(heavy, true).graph);
compare(cleared, { labels: [], edges: new Map(), directed: true, weighted: true });
let full = cleared;
for (let i = 1; i <= MAX_VERTICES; i += 1) full = addVertex(full, `V${i}`).graph;
rejected(addVertex(full, 'more'), ['label'], 'too many vertices');
// In a complete graph in a circle no edge may run through a third vertex.
for (const area of areas) {
  const { nodes } = drawGraph(full, area);
  let gap = Infinity;
  nodes.forEach((a, i) => nodes.forEach((b, j) => { if (i < j) gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y) - 2 * area.r); }));
  ok(gap > 2, `${MAX_VERTICES} vertices do not touch at ${area.width} px (gap ${gap.toFixed(1)})`);
}
for (const area of areas) {
  const p = toPosition(toPixels({ x: 0.3, y: 0.7 }, area), area);
  ok(Math.abs(p.x - 0.3) + Math.abs(p.y - 0.7) < 1e-9, 'pixels and positions are inverse');
}
// A vertex exactly on the line between A and D: the edge has to go around it.
const middle = addVertex(addEdge(sample, { from: A, to: D }).graph, 'M').graph;
const onLine = moveVertex(middle, idOf(middle, 'M'), 0.5, 0.5);
for (const area of areas) ok(drawGraph(onLine, area).edges.at(-1).d.includes('Q'), 'an edge bends around a vertex');
same(Object.keys(TECHNIQUE_CONTENT), GRAPH_TECHNIQUES.map((t) => t.id), 'every technique has its text');

/* ---------- Random operations ---------- */
const NAMES = 'A B C D E F G H v1 v2 node a b x_1 Z9 K L M N O P Q'.split(' ');
let g = sample; let m = modelOf(g); let accepted = 0; let refused = 0;
const has = (label) => m.labels.find((l) => l.toUpperCase() === label.toUpperCase());
const key = (a, b) => (m.edges.has(`${a}>${b}`) ? `${a}>${b}` : !m.directed && m.edges.has(`${b}>${a}`) ? `${b}>${a}` : null);
const OPERATIONS = {
  addVertex() {
    const label = pick(NAMES);
    const valid = !has(label) && m.labels.length < MAX_VERTICES;
    if (valid) m.labels.push(label);
    return [addVertex(g, label), valid];
  },
  removeVertex() {
    const label = has(pick(NAMES)) ?? 'none';
    const valid = m.labels.includes(label);
    m.labels = m.labels.filter((l) => l !== label);
    for (const k of [...m.edges.keys()]) if (k.split('>').includes(label)) m.edges.delete(k);
    return [removeVertexByLabel(g, label), valid];
  },
  addEdge() {
    const [a, b] = [pick([...m.labels, '?']), pick([...m.labels, '?'])];
    const weight = pick(['5', '-3', '12', '999', '0', '0', '1.5', 'x', '']);
    const goodWeight = !m.weighted || ['5', '-3', '12', '999', '0'].includes(weight);
    const valid = a !== '?' && b !== '?' && a !== b && !key(a, b) && goodWeight;
    if (valid) m.edges.set(`${a}>${b}`, m.weighted ? Number(weight) : 1);
    return [addEdge(g, { from: idOf(g, a), to: idOf(g, b), weight }), valid];
  },
  removeEdge() {
    const [a, b] = random() < 0.6 && m.edges.size ? pick([...m.edges.keys()]).split('>') : [pick([...m.labels, '?']), pick([...m.labels, '?'])];
    const k = key(a, b);
    if (k) m.edges.delete(k);
    return [removeEdgeBetween(g, idOf(g, a), idOf(g, b)), Boolean(k)];
  },
  weight() {
    if (!g.edges.length) return [{ graph: g }, true];
    const i = rnd(0, g.edges.length - 1);
    const w = random() < 0.25 ? 0 : rnd(-99, 99);
    m.edges.set([...m.edges.keys()][i], w);
    return [setWeight(g, g.edges[i].id, String(w)), true];
  },
  direction() {
    m.directed = !m.directed;
    if (!m.directed) for (const k of [...m.edges.keys()].reverse()) {
      const [a, b] = k.split('>');
      const keys = [...m.edges.keys()];
      if (m.edges.has(`${b}>${a}`) && keys.indexOf(`${b}>${a}`) < keys.indexOf(k)) m.edges.delete(k);
    }
    return [setDirected(g, m.directed), true];
  },
  weighted() { m.weighted = !m.weighted; return [setWeighted(g, m.weighted), true]; },
  move() { return [{ graph: g.vertices.length ? moveVertex(g, pick(g.vertices).id, random() * 1.6 - 0.3, random() * 1.6 - 0.3) : g }, true]; },
  arrange() { return [{ graph: arrange(g) }, true]; },
  clear() { m.labels = []; m.edges.clear(); return [{ graph: clearGraph(g) }, true]; },
};
const WEIGHTED_NAMES = Object.entries({ addVertex: 24, removeVertex: 6, addEdge: 34, removeEdge: 10, weight: 6, direction: 5, weighted: 5, move: 8, arrange: 1, clear: 0.4 });
const total = WEIGHTED_NAMES.reduce((s, [, n]) => s + n, 0);
for (let i = 0; i < RUNS; i += 1) {
  let at = random() * total;
  const [name] = WEIGHTED_NAMES.find(([, n]) => (at -= n) < 0);
  where = `operation ${i} (${name})`;
  const [result, valid] = OPERATIONS[name]();
  ok(Boolean(result.graph) === valid, `accepted: ${Boolean(result.graph)}, expected: ${valid}`);
  if (result.graph) { g = freeze(result.graph); accepted += 1; } else refused += 1;
  compare(g, m);
  if (failed > 20) break;
}

console.log(`${accepted + refused} random operations (${accepted} accepted, ${refused} rejected), ${checks} checks, ${failed} failed. Straight edges: ${clear} clear, ${through} through a third vertex`);
process.exit(failed ? 1 : 0);
