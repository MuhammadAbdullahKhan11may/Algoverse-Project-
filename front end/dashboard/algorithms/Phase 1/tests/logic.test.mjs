/*
 * Checks the ten algorithms against references written independently: all simple paths and cycles for
 * the shortest paths, all edge subsets for the spanning trees, reachability for the cycles.
 * Every execution state is checked, too.
 * Run: node tests/logic.test.mjs [random graphs per algorithm] [seed]
 */
import { addEdge, addVertex, clearGraph, createSampleGraph } from '../../../graph/model/graph.js';
import { ALGORITHMS, execute } from '../algorithms/index.js';
import { judgeHeuristic } from '../algorithms/aStar.js';
import { CATEGORIES } from '../catalog.js';
import { DisjointSet } from '../engine/DisjointSet.js';
import { MinHeap } from '../engine/MinHeap.js';
import { CONTENT } from '../learning/content.js';
import { exampleOf } from '../learning/examples.js';

const RUNS = Number(process.argv[2] ?? 600);
let seed = Number(process.argv[3] ?? 1);
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const rnd = (a, b) => a + Math.floor(random() * (b - a + 1));
const pick = (list) => list[rnd(0, list.length - 1)];

const counts = {}; let area = ''; let failed = 0; let context = '';
const ok = (cond, what) => {
  counts[area] = (counts[area] ?? 0) + 1;
  if (!cond) { failed += 1; if (failed <= 20) console.log(`FAIL [${area}] ${what} ${context}`); }
};
const same = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)} instead of ${JSON.stringify(b)}`);
const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };

/* build(true, true, 'ABC', 'AB4 BC-2') */
function build(directed, weighted, labels, edges = '') {
  let g = clearGraph({ directed, weighted });
  for (const l of labels) g = addVertex(g, l).graph;
  const id = (l) => g.vertices.find((v) => v.label === l).id;
  for (const e of edges.split(' ').filter(Boolean)) g = addEdge(g, { from: id(e[0]), to: id(e[1]), weight: e.slice(2) || '1' }).graph;
  return freeze(g);
}
const at = (g, l) => g.vertices.find((v) => v.label === l)?.id;
const label = (g, id) => g.vertices.find((v) => v.id === id).label;
const word = (g, ids) => ids.map((id) => label(g, id)).join('');

/* ---------- References ---------- */
const cost = (g, e) => (g.weighted ? e.weight : 1);
const arcs = (g) => g.edges.flatMap((e) => [[e.from, e.to, cost(g, e), e.id], ...(g.directed ? [] : [[e.to, e.from, cost(g, e), e.id]])]);
function reachable(g, from) {
  const seen = new Set([from]);
  for (let grew = true; grew;) { grew = false; for (const [a, b] of arcs(g)) if (seen.has(a) && !seen.has(b)) { seen.add(b); grew = true; } }
  return seen;
}
/* Shortest distances by trying every simple path; -Infinity behind a negative cycle, found by trying every simple cycle (also back and forth). */
function trueDistances(g, source) {
  const all = arcs(g);
  const best = new Map(g.vertices.map((v) => [v.id, Infinity]));
  const walk = (u, d, seen) => {
    if (d < best.get(u)) best.set(u, d);
    for (const [a, b, w] of all) if (a === u && !seen.has(b)) walk(b, d + w, new Set([...seen, b]));
  };
  walk(source, 0, new Set([source]));
  const onNegative = new Set();
  const around = (start, u, d, seen) => {
    for (const [a, b, w] of all) {
      if (a !== u) continue;
      if (b === start && d + w < 0) onNegative.add(start);
      else if (!seen.has(b)) around(start, b, d + w, new Set([...seen, b]));
    }
  };
  for (const { id } of g.vertices) around(id, id, 0, new Set([id]));
  const from = reachable(g, source);
  for (const c of onNegative) if (from.has(c)) for (const v of reachable(g, c)) best.set(v, -Infinity);
  return best;
}
const components = (g) => { const left = new Set(g.vertices.map((v) => v.id)); let n = 0; while (left.size) { n += 1; for (const v of reachable({ ...g, directed: false }, [...left][0])) left.delete(v); } return n; };
const acyclic = (g, edges) => g.vertices.length - components({ ...g, edges }) === edges.length;
/* The lightest cycle-free set of V - components edges, by trying every subset. */
function trueForest(g) {
  const size = g.vertices.length - components(g);
  let best = Infinity;
  for (let bits = 0; bits < 2 ** g.edges.length; bits += 1) {
    const edges = g.edges.filter((_, i) => bits & (1 << i));
    if (edges.length !== size) continue;
    const total = edges.reduce((s, e) => s + e.weight, 0);
    if (total < best && acyclic(g, edges)) best = total;
  }
  return best;
}
const trueCycle = (g) => (g.directed ? arcs(g).some(([a, b]) => reachable(g, b).has(a)) : !acyclic(g, g.edges));

/* ---------- Checks used by several algorithms ---------- */
/* The path really exists in the graph and has this cost. */
function checkPath(g, p, from, to, expected) {
  ok(p.vertices[0] === from && p.vertices.at(-1) === to, 'path has the right ends');
  ok(p.edges.length === p.vertices.length - 1, 'path has one edge between two vertices');
  let total = 0;
  p.edges.forEach((id, i) => {
    const arc = arcs(g).find(([a, b, , e]) => e === id && a === p.vertices[i] && b === p.vertices[i + 1]);
    ok(arc, 'path uses real edges in the right direction');
    total += arc?.[2] ?? NaN;
  });
  ok(total === expected && p.cost === expected, `path costs ${total}, expected ${expected}`);
}
function run(id, problem) {
  const before = JSON.stringify(problem);
  const out = execute(id, problem);
  ok(JSON.stringify(problem) === before, 'the problem is not changed');
  if (out.errors.length) { ok(!out.states.length && !out.result, 'nothing runs with errors'); return out; }
  const { graph: g } = problem;
  const nodeIds = new Set(g.vertices.map((v) => v.id));
  const edgeIds = new Set(g.edges.map((e) => e.id));
  const known = (kind, role) => CONTENT[id].legend.some((l) => l.kind === kind && l.role === role);
  out.states.forEach((s, i) => {
    ok(s.step === i && s.stats.totalSteps === out.states.length - 1, 'steps are numbered');
    ok(s.phase === (i === 0 ? 'ready' : i === out.states.length - 1 ? 'complete' : 'step'), `phase of step ${i}`);
    ok(s.title && s.explanation && s.facts.length, 'every step is explained');
    const text = JSON.stringify([s.title, s.summary ?? (i ? null : ''), s.explanation, s.facts, s.badges, s.data]);
    ok(!/undefined|NaN|null|\[object|Infinity/.test(text.replaceAll('are undefined', '').replaceAll('is undefined', '').replaceAll('"undefined"', '')), `clean text: ${text.match(/.{20}(undefined|NaN|null|\[object|Infinity).{10}/)?.[0]}`);
    ok(Object.keys(s.nodes).every((n) => nodeIds.has(n)) && Object.keys(s.badges).every((n) => nodeIds.has(n)) && Object.keys(s.edges).every((e) => edgeIds.has(e)), 'only existing vertices and edges are marked');
    for (const r of Object.values(s.nodes)) ok(known('node', r), `vertex role "${r}" is in the legend`);
    for (const r of Object.values(s.edges)) ok(known('edge', r), `edge role "${r}" is in the legend`);
    for (const d of s.data) { const keys = (d.items ?? d.rows ?? []).map((x) => x.key); ok(new Set(keys).size === keys.length, `unique keys in ${d.title}`); }
  });
  return out;
}
const refused = (id, problem, pattern, fields, what) => {
  const out = run(id, problem);
  ok(out.errors.length && out.errors.some((e) => pattern.test(e)), `${what} is refused: ${out.errors}`);
  same(Object.keys(out.invalid).sort(), [...fields].sort(), `${what}: marked fields`);
};
const rowsOf = (state, title) => Object.fromEntries(state.data.find((d) => d.title === title).rows.map((r) => [r.cells[0], r.cells]));

function checkSingleSource(id, g, source, exact) {
  const { result, states } = run(id, { graph: g, source });
  for (const { id: v, label: l } of g.vertices) {
    const d = exact.get(v);
    ok(result.distance.get(v) === d, `distance of ${l}: ${result.distance.get(v)} instead of ${d}`);
    const p = result.pathTo(v);
    if (Number.isFinite(d)) checkPath(g, p, source, v, d); else ok(p === null, 'no path is claimed');
    const shown = d === Infinity ? '∞' : d === -Infinity ? '−∞' : String(d);
    ok(rowsOf(states.at(-1), 'Distances')[l][1] === shown && states.at(-1).badges[v] === shown, 'the last step shows the result');
  }
  return result;
}
function checkForest(id, g, total, source) {
  const { result, states } = run(id, { graph: g, source });
  ok(result.total === total, `total ${result.total} instead of ${total}`);
  ok(result.chosen.reduce((s, e) => s + e.weight, 0) === total && acyclic(g, result.chosen), 'chosen edges are a forest of this weight');
  ok(result.trees === components(g) && components({ ...g, edges: result.chosen }) === result.trees, 'one tree for each connected part');
  same(Object.keys(states.at(-1).edges).sort(), result.chosen.map((e) => e.id).sort(), 'the last step shows the chosen edges');
  // The chosen edges only ever grow.
  let before = 0;
  for (const s of states) { const n = s.data.find((d) => d.title.startsWith('Chosen'))?.items.length ?? 0; ok(n >= before && n <= before + 1, 'edges are chosen one by one'); before = n; }
  return result;
}
function checkCycle(id, g, expected) {
  const { result, states } = run(id, { graph: g });
  ok(result.hasCycle === expected, `cycle: ${result.hasCycle} instead of ${expected}`);
  if (result.cycle) {
    const { vertices, edges } = result.cycle;
    ok(vertices[0] === vertices.at(-1) && new Set(vertices).size === vertices.length - 1, 'the cycle is closed and simple');
    ok(new Set(edges).size === edges.length && edges.length >= (g.directed ? 2 : 3), 'no edge is used twice');
    checkPath(g, { vertices, edges, cost: edges.reduce((s, e) => s + cost(g, g.edges.find((x) => x.id === e)), 0) }, vertices[0], vertices[0], edges.reduce((s, e) => s + cost(g, g.edges.find((x) => x.id === e)), 0));
    ok(edges.every((e) => states.at(-1).edges[e] === 'cycle'), 'the last step shows the cycle');
  }
  return result;
}
const heuristicOf = (g, valueOf) => Object.fromEntries(g.vertices.map((v) => [v.id, String(valueOf(v))]));
function checkAStar(g, source, destination, heuristic) {
  const d = trueDistances(g, source).get(destination);
  const { result } = run('a-star', { graph: g, source, destination, heuristic });
  if (d === Infinity) { ok(result.path === null, 'no path is claimed'); return result; }
  ok(result.path, 'an existing path is found');
  checkPath(g, result.path, source, destination, result.path.cost);
  ok(result.optimal === (result.path.cost === d), 'optimal is reported honestly');
  if (result.quality.admissible) ok(result.path.cost === d, `admissible, so ${result.path.cost} must be ${d}`);
  const h = (v) => (heuristic ? Number(heuristic[v]) : 0);
  ok(result.quality.admissible === g.vertices.every((v) => h(v.id) <= trueDistances(g, v.id).get(destination)), 'admissible is judged correctly');
  ok(result.quality.consistent === arcs(g).every(([a, b, w]) => h(a) <= w + h(b)), 'consistent is judged correctly');
  if (result.quality.consistent) ok(new Set(result.closed).size === result.closed.length, 'nothing is opened twice');
  return result;
}
function checkBidirectional(g, source, destination) {
  const d = trueDistances(g, source).get(destination);
  const { result } = run('bidirectional-bfs', { graph: g, source, destination });
  if (d === Infinity) ok(result.path === null, 'no path is claimed');
  else { ok(result.path?.vertices.includes(result.meet), 'the meeting vertex is on the path'); checkPath(g, result.path, source, destination, d); }
  return result;
}
function checkAllPairs(g) {
  const { result, states } = run('floyd-warshall', { graph: g });
  for (const { id: a } of g.vertices) {
    const exact = trueDistances(g, a);
    for (const { id: b } of g.vertices) {
      ok(result.distanceBetween(a, b) === exact.get(b), `${label(g, a)} to ${label(g, b)}: ${result.distanceBetween(a, b)} instead of ${exact.get(b)}`);
      const p = result.pathBetween(a, b);
      if (Number.isFinite(exact.get(b))) checkPath(g, p, a, b, exact.get(b)); else ok(p === null, 'no path is claimed');
    }
      if (result.negative.includes(a)) ok(trueDistances(g, a).get(a) === -Infinity, 'negative diagonal only on a negative cycle');
  }
  ok((result.negative.length > 0) === g.vertices.some((v) => trueDistances(g, v.id).get(v.id) === -Infinity), 'negative cycles are detected');
  const first = states[0].data[0].cells;
  g.vertices.forEach((v, i) => g.vertices.forEach((w, j) => {
    const arc = arcs(g).find(([a, b]) => a === v.id && b === w.id);
    ok(first[i][j].text === (i === j ? '0' : arc ? String(arc[2]) : '∞'), 'the first matrix separates 0 from a missing edge');
  }));
  return result;
}

/* ---------- Engine ---------- */
area = 'engine';
for (let t = 0; t < 200; t += 1) {
  const heap = new MinHeap(); const model = new Map(); let order = 0;
  for (let i = 0; i < 40; i += 1) {
    if (random() < 0.65 || !model.size) { const k = rnd(1, 12); const p = rnd(-5, 9); heap.set(k, p); model.set(k, [p, order]); order += 1; } else {
      const best = [...model].sort(([, a], [, b]) => a[0] - b[0] || a[1] - b[1]);
      same(heap.sorted().map((x) => x.key), best.map(([k]) => k), 'heap order');
      ok(heap.pop().key === best[0][0], 'heap pop'); model.delete(best[0][0]);
    }
    ok(heap.size === model.size && [...model.keys()].every((k) => heap.has(k)), 'heap content');
  }
  const n = rnd(1, 10); const ids = Array.from({ length: n }, (_, i) => i);
  const sets = new DisjointSet(ids); let groups = ids.map((i) => [i]);
  for (let i = 0; i < 15; i += 1) {
    const [a, b] = [pick(ids), pick(ids)]; const [x, y] = [a, b].map((v) => groups.find((s) => s.includes(v)));
    ok(sets.union(a, b) === (x !== y), 'union'); if (x !== y) groups = [...groups.filter((s) => s !== x && s !== y), [...x, ...y]];
    same(sets.sets().map((s) => [...s.members].sort().join()).sort(), groups.map((s) => [...s].sort().join()).sort(), 'sets');
  }
}
same(CATEGORIES.flatMap((c) => c.algorithms.map((a) => a.id)), Object.keys(ALGORITHMS), 'catalog and algorithms agree');
same(Object.keys(CONTENT), Object.keys(ALGORITHMS), 'every algorithm has its texts');

/* ---------- Input rules ---------- */
const ids = Object.keys(ALGORITHMS);
const one = (d, w) => build(d, w, 'A');
for (const id of ids) {
  area = id;
  const { requires } = ALGORITHMS[id];
  refused(id, { graph: build(false, requires.weighted !== false, ''), source: null, destination: null }, /empty/, [], 'an empty graph');
  const single = one(false, requires.weighted !== false);
  const alone = run(id, { graph: single, source: at(single, 'A'), destination: at(single, 'A') });
  ok(alone.errors.length === 0 && alone.states.length >= 2, 'one vertex runs');
  if (requires.inputs) refused(id, { graph: single, source: 'v99', destination: null }, /Choose the source/, requires.inputs, 'a missing input');
  // The example of the algorithm is accepted.
  const { graph, heuristic } = exampleOf(id);
  const ex = run(id, { graph: freeze(graph), source: graph.vertices[0].id, destination: graph.vertices.at(-1).id, heuristic });
  ok(!ex.errors.length, `example runs: ${ex.errors}`);
  if (id === 'a-star') ok(ex.result.quality.admissible && ex.result.quality.consistent, 'the example heuristic is good');
}
for (const id of ['prim', 'kruskal', 'boruvka']) {
  area = id;
  const g = build(true, false, 'AB', 'AB');
  refused(id, { graph: g, source: at(g, 'A') }, /undirected/, [], 'a directed graph');
  refused(id, { graph: g, source: at(g, 'A') }, /unweighted/, [], 'an unweighted graph');
}
area = 'bidirectional-bfs';
{ const g = build(false, true, 'AB', 'AB3'); refused(area, { graph: g, source: at(g, 'A'), destination: at(g, 'B') }, /unweighted/, [], 'a weighted graph'); }
for (const id of ['dijkstra', 'a-star']) {
  area = id;
  const g = build(true, true, 'ABC', 'AB3 BC-2');
  refused(id, { graph: g, source: at(g, 'A'), destination: at(g, 'C') }, /B → C \(-2\).*Bellman-Ford/, [], 'a negative weight');
  const hidden = freeze({ ...g, weighted: false }); // the stored -2 is hidden and every edge counts as 1
  const { errors, result } = run(id, { graph: hidden, source: at(g, 'A'), destination: at(g, 'C') });
  ok(!errors.length && (result.path?.cost ?? result.distance.get(at(g, 'C'))) === 2, 'an unweighted graph counts edges');
}
area = 'a-star';
{
  const g = build(true, true, 'ABC', 'AB3 BC2');
  const [A, B, C] = ['A', 'B', 'C'].map((l) => at(g, l));
  const problem = (h) => ({ graph: g, source: A, destination: C, heuristic: h });
  refused(area, problem({}), /Enter a heuristic value for A, B, C/, [A, B, C], 'missing heuristic values');
  for (const bad of ['-1', '1.5', 'x', '100000', '1e2']) refused(area, problem({ [A]: '1', [B]: bad, [C]: '0' }), /h\(B\) must be a whole number/, [B], `h = "${bad}"`);
  refused(area, problem({ [A]: '1', [B]: '1', [C]: '4' }), /h\(C\) must be 0/, [C], 'h of the destination');
  // Not admissible: h(B) hides the shorter way.
  const t = build(true, true, 'ABCD', 'AB1 BD1 AC2 CD2');
  const r = checkAStar(t, at(t, 'A'), at(t, 'D'), heuristicOf(t, (v) => ({ A: 0, B: 9, C: 0, D: 0 })[v.label]));
  ok(r.path.cost === 4 && !r.optimal && !r.quality.admissible, 'a bad heuristic gives a longer path and says so');
  // Admissible but not consistent: C must be opened again.
  const o = build(true, true, 'SABCG', 'SA1 SB4 AC5 BC1 CG3 AB1');
  const q = checkAStar(o, at(o, 'S'), at(o, 'G'), heuristicOf(o, (v) => ({ S: 0, A: 0, B: 4, C: 0, G: 0 })[v.label]));
  ok(q.quality.admissible && !q.quality.consistent && q.optimal && q.path.cost === 6, 'reopening keeps the path optimal');
}

/* ---------- Fixed cases ---------- */
area = 'dijkstra';
{
  const g = build(true, true, 'ABCDE', 'AB0 BC0 AC5 CD2 AD2'); // weight 0, two shortest paths to D, isolated E
  const r = checkSingleSource('dijkstra', g, at(g, 'A'), trueDistances(g, at(g, 'A')));
  same([...r.distance.values()].map(String), ['0', '0', '0', '2', 'Infinity'], 'zero weights and an isolated vertex');
}
area = 'bellman-ford';
{
  const g = build(true, true, 'ABCDE', 'AB1 BC-3 CB1 CD2 AE4'); // cycle B, C with weight -2
  const r = checkSingleSource('bellman-ford', g, at(g, 'A'), trueDistances(g, at(g, 'A')));
  ok(r.cycle.weight === -2 && [...word(g, r.cycle.vertices)].sort().join('').includes('C'), 'the negative cycle is shown');
  ok(r.distance.get(at(g, 'E')) === 4, 'other vertices keep their distance');
  const far = build(true, true, 'ABC', 'AB1 BC2'); ok(!run('bellman-ford', { graph: far, source: at(far, 'A') }).result.cycle, 'no cycle');
  const away = build(true, true, 'ABCD', 'AB1 CD-2 DC1 CB1');
  ok(checkSingleSource('bellman-ford', away, at(away, 'A'), trueDistances(away, at(away, 'A'))).cycle === null, 'an unreachable negative cycle does not matter');
  const zero = build(true, true, 'ABC', 'AB2 BC-2 CA0');
  ok(checkSingleSource('bellman-ford', zero, at(zero, 'A'), trueDistances(zero, at(zero, 'A'))).cycle === null, 'a cycle of weight 0 is not negative');
  const u = build(false, true, 'ABC', 'AB1 BC-2');
  const ru = checkSingleSource('bellman-ford', u, at(u, 'A'), trueDistances(u, at(u, 'A')));
  ok(ru.cycle.vertices.length === 3 && ru.cycle.weight === -4, 'an undirected negative edge is a cycle back and forth');
}
area = 'floyd-warshall';
{
  const g = build(true, true, 'ABC', 'AB0 BC-2');
  const r = checkAllPairs(g);
  same(r.matrix.map((row) => row.map(String)), [['0', '0', '-2'], ['Infinity', '0', '-2'], ['Infinity', 'Infinity', '0']], 'weight 0 is an edge');
}
area = 'bidirectional-bfs';
{
  const g = build(true, false, 'ABCDE', 'AB BC CD DA');
  ok(checkBidirectional(g, at(g, 'A'), at(g, 'D')).path.cost === 3, 'directed edges are respected');
  ok(checkBidirectional(g, at(g, 'B'), at(g, 'B')).path.cost === 0, 'source equals destination');
  ok(checkBidirectional(g, at(g, 'A'), at(g, 'E')).path === null, 'no path');
}
for (const id of ['prim', 'kruskal', 'boruvka']) {
  area = id;
  const g = build(false, true, 'ABCDEF', 'AB0 BC-5 AC2 DE7'); // two parts and an isolated vertex
  const r = checkForest(id, g, 2, at(g, 'A'));
  same(r.chosen.map((e) => e.weight).sort((a, b) => a - b), [-5, 0, 7], 'forest with 0 and negative weights');
  const ties = build(false, true, 'ABCD', 'AB1 BC1 CD1 DA1 AC1 BD1');
  checkForest(id, ties, 3, at(ties, 'A'));
}
for (const id of ['cycle-dfs', 'cycle-bfs']) {
  area = id;
  const cases = [[true, 'AB AC BD CD', false], [true, 'AB BA', true], [true, 'AB BC CA', true], [true, 'DA AB BC CA', true], [false, 'AB BC', false], [false, 'AB', false], [false, 'AB BC CA', true], [false, 'AB CD', false], [true, 'AB CB DB DC', false]];
  for (const [d, e, expected] of cases) checkCycle(id, build(d, false, 'ABCD', e), expected);
}

/* ---------- Random graphs, and comparisons between the algorithms ---------- */
function randomGraph(directed, weights, density = random()) {
  const n = rnd(1, 6);
  let g = clearGraph({ directed, weighted: weights !== null });
  for (let i = 0; i < n; i += 1) g = addVertex(g, 'ABCDEF'[i]).graph;
  const pairs = g.vertices.flatMap((a) => g.vertices.filter((b) => b !== a).map((b) => [a.id, b.id])).sort(() => random() - 0.5);
  for (const [from, to] of pairs) if (random() < density && g.edges.length < 10) g = addEdge(g, { from, to, weight: String(weights ? rnd(...weights) : 1) }).graph ?? g;
  return freeze(g);
}
const totals = { negative: 0, noPath: 0, forests: 0, cyclic: 0, graphs: 0 };
for (let t = 0; t < RUNS; t += 1) {
  const directed = random() < 0.5;
  context = `(random ${t})`;
  // Weights from 0
  const g = randomGraph(directed, random() < 0.2 ? null : [0, 6]);
  const [s, d] = [pick(g.vertices).id, pick(g.vertices).id];
  const exact = trueDistances(g, s);
  area = 'dijkstra'; const dj = checkSingleSource('dijkstra', g, s, exact);
  area = 'bellman-ford'; const bf = checkSingleSource('bellman-ford', g, s, exact);
  area = 'floyd-warshall'; const fw = checkAllPairs(g);
  area = 'a-star';
  const zero = checkAStar(g, s, d, null);
  checkAStar(g, s, d, heuristicOf(g, (v) => (v.id === d ? 0 : rnd(0, 8))));
  const real = (v) => trueDistances(g, v.id).get(d);
  checkAStar(g, s, d, heuristicOf(g, (v) => (real(v) === Infinity ? 3 : rnd(0, real(v))))); // admissible, often not consistent
  area = 'comparison: Dijkstra = Bellman-Ford'; same([...dj.distance], [...bf.distance], 'distances');
  area = 'comparison: Dijkstra = A* with h = 0'; ok((zero.path?.cost ?? Infinity) === dj.distance.get(d), 'cost');
  area = 'comparison: Floyd-Warshall = Dijkstra'; ok(g.vertices.every((v) => fw.distanceBetween(s, v.id) === dj.distance.get(v.id)), 'row of the source');
  if (exact.get(d) === Infinity) totals.noPath += 1;
  // Negative weights
  const neg = randomGraph(random() < 0.8, [-3, 7]);
  const from = pick(neg.vertices).id;
  area = 'bellman-ford'; const bn = checkSingleSource('bellman-ford', neg, from, trueDistances(neg, from));
  if (bn.cycle) {
    totals.negative += 1;
    checkPath(neg, { ...bn.cycle, cost: bn.cycle.weight }, bn.cycle.vertices[0], bn.cycle.vertices[0], bn.cycle.weight);
    ok(bn.cycle.weight < 0 && reachable(neg, from).has(bn.cycle.vertices[0]), 'the shown cycle is negative and reachable');
  }
  area = 'floyd-warshall'; const fn = checkAllPairs(neg);
  area = 'comparison: Floyd-Warshall = Bellman-Ford'; ok(neg.vertices.every((v) => fn.distanceBetween(from, v.id) === bn.distance.get(v.id)), 'row of the source');
  // Unweighted
  const plain = randomGraph(directed, null);
  area = 'bidirectional-bfs'; checkBidirectional(plain, pick(plain.vertices).id, pick(plain.vertices).id);
  const cyclic = trueCycle(plain);
  totals.cyclic += cyclic;
  area = 'cycle-dfs'; const c1 = checkCycle('cycle-dfs', plain, cyclic);
  area = 'cycle-bfs'; const c2 = checkCycle('cycle-bfs', plain, cyclic);
  area = 'comparison: DFS = BFS cycle detection'; ok(c1.hasCycle === c2.hasCycle, 'answer');
  // Spanning trees; every third graph has many equal weights
  const tree = randomGraph(false, t % 3 ? [-4, 9] : [0, 1]);
  const best = trueForest(tree);
  const three = ['prim', 'kruskal', 'boruvka'].map((id) => { area = id; return checkForest(id, tree, best, pick(tree.vertices).id); });
  area = 'comparison: Prim = Kruskal = Borůvka'; ok(new Set(three.map((r) => `${r.total}/${r.trees}`)).size === 1, 'total weight and trees');
  if (three[0].trees > 1) totals.forests += 1;
  totals.graphs += 4;
  if (failed > 20) break;
}

/* ---------- Largest graphs ---------- */
context = '(largest)';
let longest = 0;
for (const [directed, weight] of [[true, (i) => (i * 7) % 11], [false, (i) => (i * 5) % 13], [true, (i) => ((i * 7) % 11) - 1]]) {
  let g = clearGraph({ directed, weighted: true });
  for (let i = 1; i <= 15; i += 1) g = addVertex(g, `V${i}`).graph;
  let i = 0;
  for (const a of g.vertices) for (const b of g.vertices) if (a !== b) g = addEdge(g, { from: a.id, to: b.id, weight: String(weight(i += 1)) }).graph ?? g;
  for (const id of ids) {
    area = id;
    const graph = freeze({ ...g, weighted: ALGORITHMS[id].requires.weighted ?? true });
    const out = run(id, { graph, source: g.vertices[0].id, destination: g.vertices[14].id });
    longest = Math.max(longest, out.states.length);
  }
}
area = 'engine'; ok(run('dijkstra', { graph: freeze(createSampleGraph()), source: 'v1' }).errors.length === 0, 'the sample graph of the Graph module runs');

for (const [name, n] of Object.entries(counts)) console.log(`${name.padEnd(46)} ${String(n).padStart(9)} checks`);
console.log(`${totals.graphs} random graphs (${totals.noPath} without a path, ${totals.negative} with a negative cycle, ${totals.cyclic} cyclic, ${totals.forests} not connected); longest run ${longest} steps`);
console.log(`${Object.values(counts).reduce((a, b) => a + b, 0)} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
