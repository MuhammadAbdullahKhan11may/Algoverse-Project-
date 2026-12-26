/*
 * Checks the seven algorithms of Phase 2 against references written independently: reachability for
 * cycles and components, every order for topological sorting on small graphs, and removing each edge
 * and vertex for bridges and articulation points. Every execution state is checked, too.
 * Run: node "tests/logic.test.mjs" [random rounds] [seed]
 */
import { addEdge, addVertex, clearGraph } from '../../../graph/model/graph.js';
import { CATEGORIES } from '../../catalog.js';
import { ALGORITHMS as ALL, CONTENT, exampleOf, execute } from '../../registry.js';
import { DisjointSet } from '../../Phase 1/engine/DisjointSet.js';
import { transpose } from '../../Phase 1/engine/network.js';
import { ALGORITHMS } from '../algorithms/index.js';

const RUNS = Number(process.argv[2] ?? 1000);
let seed = Number(process.argv[3] ?? 1);
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const rnd = (a, b) => a + Math.floor(random() * (b - a + 1));

const counts = {}; const cases = {}; let area = ''; let failed = 0; let context = '';
const ok = (cond, what) => { counts[area] = (counts[area] ?? 0) + 1; if (!cond) { failed += 1; if (failed <= 20) console.log(`FAIL [${area}] ${what} ${context}`); } };
const same = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)} instead of ${JSON.stringify(b)}`);
const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };

/* build(true, 'ABC', 'AB BC') ; weights as in 'AB-3' make it weighted */
function build(directed, labels, edges = '') {
  const weighted = /\d/.test(edges);
  let g = clearGraph({ directed, weighted });
  for (const l of labels) g = addVertex(g, l).graph;
  const id = (l) => g.vertices.find((v) => v.label === l).id;
  for (const e of edges.split(' ').filter(Boolean)) g = addEdge(g, { from: id(e[0]), to: id(e[1]), weight: e.slice(2) || '1' }).graph;
  return freeze(g);
}
const letters = (g, ids) => ids.map((id) => g.vertices.find((v) => v.id === id).label).sort().join('');
const groupsOf = (g, groups) => groups.map((m) => letters(g, m)).sort();

/* ---------- References ---------- */
const arcs = (g) => g.edges.flatMap((e) => (g.directed ? [[e.from, e.to]] : [[e.from, e.to], [e.to, e.from]]));
/* Transitive closure, Warshall style. */
function closure(g) {
  const ids = g.vertices.map((v) => v.id);
  const r = new Set(arcs(g).map(([a, b]) => `${a}>${b}`));
  for (const k of ids) for (const i of ids) for (const j of ids) if (r.has(`${i}>${k}`) && r.has(`${k}>${j}`)) r.add(`${i}>${j}`);
  return (a, b) => a === b || r.has(`${a}>${b}`);
}
const onCycle = (g) => { const r = closure(g); return arcs(g).some(([a, b]) => r(b, a)); }; // directed
function trueGroups(g) {
  const r = closure(g); const groups = [];
  for (const { id } of g.vertices) { const home = groups.find((m) => r(m[0], id) && r(id, m[0])); if (home) home.push(id); else groups.push([id]); }
  return groupsOf(g, groups);
}
const parts = (g) => trueGroups(g).length;
const without = (g, id) => ({ ...g, vertices: g.vertices.filter((v) => v.id !== id), edges: g.edges.filter((e) => e.from !== id && e.to !== id) });
const trueBridges = (g) => g.edges.filter((e) => parts({ ...g, edges: g.edges.filter((o) => o !== e) }) > parts(g)).map((e) => e.id);
const truePoints = (g) => g.vertices.filter((v) => parts(without(g, v.id)) > parts(g)).map((v) => v.id);
const respects = (g, order) => order.length === g.vertices.length && new Set(order).size === order.length && g.edges.every((e) => order.indexOf(e.from) < order.indexOf(e.to));
function anyOrder(g, left = g.vertices.map((v) => v.id), done = []) { // tries every order
  if (!left.length) return respects(g, done);
  return left.some((id) => g.edges.every((e) => e.to !== id || done.includes(e.from)) && anyOrder(g, left.filter((x) => x !== id), [...done, id]));
}
function checkCyclePath(g, { vertices, edges }) {
  ok(vertices[0] === vertices.at(-1) && new Set(vertices).size === vertices.length - 1 && edges.length === vertices.length - 1 && new Set(edges).size === edges.length, 'the cycle is closed and simple');
  ok(edges.length >= (g.directed ? 2 : 3), 'the cycle is long enough');
  edges.forEach((id, i) => { const e = g.edges.find((x) => x.id === id); const [a, b] = [vertices[i], vertices[i + 1]]; ok(e && ((e.from === a && e.to === b) || (!g.directed && e.from === b && e.to === a)), 'the cycle uses real edges in the right direction'); });
}

/* ---------- Running one algorithm, with checks of every state ---------- */
function run(id, graph) {
  area = id; cases[id] = (cases[id] ?? 0) + 1;
  const before = JSON.stringify(graph);
  const out = execute(id, { graph });
  ok(JSON.stringify(graph) === before, 'the graph is not changed');
  if (out.errors.length) { ok(!out.states.length && !out.result, 'nothing runs with errors'); return out; }
  const nodeIds = new Set(graph.vertices.map((v) => v.id)); const edgeIds = new Set(graph.edges.map((e) => e.id));
  const known = (kind, role) => CONTENT[id].legend.some((l) => l.kind === kind && l.role === role.replace(/^group-\d$/, 'groups'));
  out.states.forEach((s, i) => {
    ok(s.step === i && s.stats.totalSteps === out.states.length - 1 && s.phase === (i === 0 ? 'ready' : i === out.states.length - 1 ? 'complete' : 'step'), 'steps are numbered');
    ok(s.title && s.explanation && s.facts.length && (i === 0 || s.summary), 'every step is explained');
    const text = JSON.stringify([s.title, s.summary ?? '', s.explanation, s.facts, s.badges, s.data]);
    ok(!/undefined|NaN|null|\[object|Infinity/.test(text), `clean text: ${text.match(/.{0,20}(undefined|NaN|null|\[object|Infinity).{0,10}/)?.[0]}`);
    ok([...Object.keys(s.nodes), ...Object.keys(s.badges)].every((n) => nodeIds.has(n)) && Object.keys(s.edges).every((e) => edgeIds.has(e)), 'only existing vertices and edges are marked');
    for (const r of Object.values(s.nodes)) ok(known('node', r), `vertex role "${r}" is in the legend`);
    for (const r of Object.values(s.edges)) ok(known('edge', r), `edge role "${r}" is in the legend`);
    for (const d of s.data) { const keys = (d.items ?? d.rows).map((x) => x.key); ok(new Set(keys).size === keys.length, `unique keys in ${d.title}`); }
  });
  return out;
}
const items = (s, title) => s.data.find((d) => d.title.startsWith(title))?.items.map((x) => x.text) ?? null;
const rows = (s, title) => s.data.find((d) => d.title.startsWith(title)).rows.map((r) => r.cells);

const check = {
  'cycle-union-find'(g) {
    const { result, states } = run('cycle-union-find', g);
    ok(result.hasCycle === g.edges.length > g.vertices.length - parts(g), 'cycle, compared with E > V − components');
    if (result.cycle) { checkCyclePath(g, result.cycle); ok(result.cycle.edges.every((e) => states.at(-1).edges[e] === 'cycle'), 'the last step shows the cycle'); }
    // After every step the table is a forest of parents whose roots are exactly the components of the accepted edges.
    for (const s of states) {
      const accepted = g.edges.filter((e) => ['selected', 'relaxed', 'cycle'].includes(s.edges[e.id]) && !(s.edges[e.id] === 'cycle' && e.id === result.cycle?.edges.at(-1)));
      same(items(s, 'Sets').map((t) => t.slice(1, -1).split(', ').sort().join('')).sort(), trueGroups({ ...g, edges: accepted }), `sets in step ${s.step}`);
      const table = new Map(rows(s, 'Disjoint').map(([v, p, r, size]) => [v, { p: p.replace(' (root)', ''), r, size }]));
      for (const [v, { r }] of table) { let at = v; for (let i = 0; i < 20 && table.get(at).p !== at; i += 1) at = table.get(at).p; ok(at === r, `root of ${v} in step ${s.step}`); }
      for (const [v, { r, size }] of table) if (v === r) ok(size === [...table.values()].filter((x) => x.r === v).length, 'size of the set');
    }
    return result;
  },
  'topological-dfs'(g) {
    const { result, states } = run('topological-dfs', g);
    checkOrder(g, result, states);
    // Discovery and finishing times are nested or separate, like brackets.
    const times = rows(states.at(-1), 'Vertices').filter((r) => r[3] !== '–').map((r) => [r[2], r[3]]);
    for (const [a, b] of times) for (const [c, d] of times) ok(a === c || b < c || d < a || (a < c && d < b) || (c < a && b < d), 'times are nested');
    if (result.order) same(items(states.at(-1), 'Finishing').reverse(), result.order.map((id) => letters(g, [id])).map((l) => g.vertices.find((v) => v.label === l).label), 'the order is the reversed finishing order');
    return result;
  },
  kahn(g) {
    const { result, states } = run('kahn', g);
    checkOrder(g, result, states);
    same(rows(states[0], 'Indegrees').map((r) => r[1]), g.vertices.map((v) => g.edges.filter((e) => e.to === v.id).length), 'initial indegrees');
    for (const s of states) {
      const placed = rows(s, 'Indegrees').filter((r) => String(r[2]).startsWith('position')).length;
      ok(rows(s, 'Indegrees').every((r) => r[2] !== 'in queue' || r[1] === 0), 'only indegree 0 is in the queue');
      ok(placed === items(s, 'Order').length, 'table and order agree');
    }
    return result;
  },
  'connected-components': (g) => checkGroups('connected-components', g),
  'scc-kosaraju'(g) {
    const out = checkGroups('scc-kosaraju', g);
    const flip = out.states.findIndex((s) => s.transposed);
    ok(flip > 0 && out.states[flip].title === 'Reverse every edge' && out.states.slice(flip, -1).every((s) => s.transposed) && !out.states.slice(0, flip).some((s) => s.transposed) && !out.states.at(-1).transposed, 'the transpose is shown in pass 2 only');
    ok(items(out.states[flip], 'Finishing').length === g.vertices.length, 'pass 1 finishes every vertex');
    return out;
  },
  'scc-tarjan'(g) {
    const out = checkGroups('scc-tarjan', g);
    // A vertex leaves the stack only into a component, and low never rises or exceeds the index.
    let before = new Map();
    for (const s of out.states.slice(0, -1)) {
      const now = new Map(rows(s, 'Discovery').map(([v, index, low, where]) => [v, { index, low, where }]));
      const stack = items(s, 'Stack');
      for (const [v, { index, low, where }] of now) {
        ok((where === 'on the stack') === stack.includes(v), 'stack and table agree');
        if (index !== '–') ok(low <= index && (typeof before.get(v)?.low !== 'number' || low <= before.get(v).low), 'low never rises');
      }
      before = now;
    }
    // Components appear in reverse topological order.
    const place = new Map(out.result.groups.flatMap((m, i) => m.map((id) => [id, i])));
    ok(g.edges.every((e) => place.get(e.from) >= place.get(e.to)), 'reverse topological order of the components');
    return out;
  },
  bridges(g) {
    const { result, states } = run('bridges', g);
    same([...result.bridges].sort(), trueBridges(g).sort(), 'bridges, compared with removing each edge');
    same([...result.points].sort(), truePoints(g).sort(), 'articulation points, compared with removing each vertex');
    const last = states.at(-1);
    ok(g.edges.every((e) => (last.edges[e.id] === 'bridge') === result.bridges.includes(e.id)) && g.vertices.every((v) => (last.nodes[v.id] === 'cut') === result.points.includes(v.id)), 'the last step shows exactly the result');
    ok(result.bridges.length || /no bridges/.test(result.text), 'no bridges is stated'); ok(result.points.length || /no articulation points/.test(result.text), 'no articulation points is stated');
    return result;
  },
};
function checkOrder(g, result, states) {
  const cyclic = onCycle(g);
  ok(Boolean(result.order) === !cyclic && Boolean(result.cycle) === cyclic, 'an order exists exactly without a cycle');
  if (result.order) { ok(respects(g, result.order), 'every edge respects the order'); ok(result.order.every((id, i) => states.at(-1).badges[id] === `${i + 1}.`), 'the last step shows the positions'); } else {
    checkCyclePath(g, result.cycle); ok(/cycle/.test(result.headline) && !/→/.test(result.headline) && result.failed, 'no partial order is offered');
  }
}
function checkGroups(id, g) {
  const out = run(id, g); const { groups, count } = out.result;
  same(groupsOf(g, groups), trueGroups(g), 'components, compared with reachability');
  ok(count === groups.length && groups.flat().length === g.vertices.length && new Set(groups.flat()).size === g.vertices.length, 'every vertex is in exactly one component');
  const r = closure(g);
  for (const m of groups) ok(m.every((a) => m.every((b) => r(a, b))), 'mutually reachable inside');
  for (const m of groups) for (const o of groups) if (m !== o) ok(!(r(m[0], o[0]) && r(o[0], m[0])), 'no two components can be merged');
  const last = out.states.at(-1);
  ok(groups.every((m, i) => m.every((v) => last.badges[v].slice(1) === String(i + 1) && last.nodes[v] === `group-${(i % 4) + 1}`)), 'the last step shows the components');
  return out;
}

/* ---------- Rules ---------- */
const ids = Object.keys(ALGORITHMS);
const wants = { 'cycle-union-find': false, 'topological-dfs': true, kahn: true, 'connected-components': false, 'scc-kosaraju': true, 'scc-tarjan': true, bridges: false };
area = 'integration';
same(ids, Object.keys(wants), 'exactly seven algorithms');
same(CATEGORIES.flatMap((c) => c.algorithms.map((a) => a.id)).sort(), Object.keys(ALL).sort(), 'catalog and registry agree'); ok(Object.keys(ALL).length === 17 && Object.keys(ALL).every((id) => CONTENT[id] && exampleOf(id)), 'all 17 have texts and examples');
{ const s = new DisjointSet([1, 2, 3, 4]); s.union(1, 2); s.union(3, 4); s.union(1, 3); same(s.pathOf(4), [4, 3, 1], 'pathOf does not compress'); same(s.pathOf(4), [4, 3, 1], 'pathOf again'); s.find(4); same(s.pathOf(4), [4, 1], 'find compresses'); ok(s.sizeOf(1) === 4, 'size'); }
{ const g = build(true, 'AB', 'AB5'); const t = transpose(g); same([t.edges[0].from, t.edges[0].to, t.edges[0].weight], [g.edges[0].to, g.edges[0].from, 5], 'transpose'); }
for (const id of ids) {
  const wrong = run(id, build(!wants[id], 'ABC', 'AB BC'));
  ok(wrong.errors.length === 1 && wrong.errors[0].includes(wants[id] ? 'Set Graph direction to Directed' : 'Set Graph direction to Undirected'), `the wrong direction is refused: ${wrong.errors}`);
  ok(/empty/.test(run(id, build(wants[id], '')).errors[0]), 'an empty graph is refused');
  check[id](build(wants[id], 'A'));
  check[id](build(wants[id], 'ABC')); // only isolated vertices
  check[id](freeze(exampleOf(id).graph));
}

/* ---------- Fixed cases ---------- */
const uf = (e, expected) => { const r = check['cycle-union-find'](build(false, 'ABCDEF', e)); ok(r.hasCycle === expected, `${e} cycle`); };
uf('AB BC CD', false); uf('AB BC CA', true); uf('AB CD EF', false); uf('AB CD DE EC', true); uf('AB0 BC-4 CA0', true); uf('AB CD AC BD', true);
{ // the longest chain of parents, so that path compression has something to do
  const { states } = run('cycle-union-find', build(false, 'ABCDEFGH', 'AB CD AC EF GH EG AE HD')); ok(states.some((s) => /Path compression/.test(s.explanation)), 'path compression is shown');
}
for (const id of ['topological-dfs', 'kahn']) {
  const t = (e, expected) => { const g = build(true, 'ABCD', e); const r = check[id](g); ok(Boolean(r.order) === expected && anyOrder(g) === expected, `${id} ${e}`); return r; };
  t('AB BC CD', true); t('DC CB BA', true); t('AB AC BD CD', true); t('AB BA', false); t('AB BC CA', false); t('AB CD DC', false); t('AB', true); t('AB BC CB', false);
}
{
  const g = build(false, 'ABCDEF', 'AB BC DE');
  same(groupsOf(g, check['connected-components'](g).result.groups), ['ABC', 'DE', 'F'], 'three components');
}
for (const id of ['scc-kosaraju', 'scc-tarjan']) {
  const t = (e, expected) => { const g = build(true, 'ABCDE', e); same(groupsOf(g, check[id](g).result.groups), expected, `${id} ${e}`); };
  t('AB BC CD DE EA', ['ABCDE']); t('AB BC CD DE', ['A', 'B', 'C', 'D', 'E']); t('AB BA CD DC BC', ['AB', 'CD', 'E']); t('AB BC CA AD DE ED', ['ABC', 'DE']);
  t('AB AC CB BD DB', ['A', 'BD', 'C', 'E']); // the cross edge C → B must not lower low(C)
}
{
  const t = (e, b, p, labels = 'ABCDE') => { const g = build(false, labels, e); const r = check.bridges(g); same(r.bridges.map((id) => { const x = g.edges.find((y) => y.id === id); return letters(g, [x.from, x.to]); }).sort(), b, `bridges ${e}`); same(letters(g, r.points), p, `points ${e}`); };
  t('AB', ['AB'], ''); t('AB BC', ['AB', 'BC'], 'B'); t('BA BC BD', ['AB', 'BC', 'BD'], 'B'); // not the root
  t('AB AC AD', ['AB', 'AC', 'AD'], 'A'); // the root with three children
  t('AB BC CA', [], ''); t('AB BC CA CD DE EC', [], 'C'); // an articulation point without a bridge
  t('AB BC CA AD DE EA', [], 'A'); // the same at the root
  t('AB BC CA CD', ['CD'], 'C'); t('AB CD', ['AB', 'CD'], ''); t('AB BC CD DA AC', [], '');
}

/* ---------- Random graphs, and comparisons ---------- */
function randomGraph(directed, { max = 7, dag = false } = {}) {
  const n = rnd(1, max); const density = random() * random(); const weighted = random() < 0.5;
  let g = clearGraph({ directed, weighted });
  for (let i = 0; i < n; i += 1) g = addVertex(g, 'ABCDEFGH'[i]).graph;
  const v = g.vertices.map((x) => x.id).sort(() => random() - 0.5);
  const pairs = v.flatMap((a, i) => v.flatMap((b, j) => ((dag ? i < j : a !== b) ? [[a, b]] : []))).sort(() => random() - 0.5);
  for (const [from, to] of pairs) if (random() < density * 1.6) g = addEdge(g, { from, to, weight: String(rnd(-4, 4)) }).graph ?? g;
  return freeze(g);
}
/* The same graph without weights must give the same steps. */
const sameWithoutWeights = (id, g) => {
  const strip = ({ states, result }) => JSON.stringify([states, result], (k, v) => (typeof v === 'function' ? undefined : v));
  const other = freeze({ ...g, weighted: !g.weighted, edges: g.edges.map((e) => ({ ...e, weight: 1 })) });
  ok(strip(execute(id, { graph: g })) === strip(execute(id, { graph: other })), 'weights make no difference');
};
const seen = { graphs: 0, cyclicU: 0, dag: 0, cyclicD: 0, bridges: 0, points: 0, strong: 0, split: 0 };
for (let t = 0; t < RUNS; t += 1) {
  context = `(random ${t})`;
  const u = randomGraph(false); const d = randomGraph(true, { dag: t % 2 === 0 });
  seen.graphs += 2;
  const cu = check['cycle-union-find'](u);
  const cc = check['connected-components'](u).result; const br = check.bridges(u);
  const topo = check['topological-dfs'](d); const kahn = check.kahn(d);
  const ko = check['scc-kosaraju'](d).result; const ta = check['scc-tarjan'](d).result;
  for (const id of ids) { area = id; sameWithoutWeights(id, wants[id] ? d : u); }
  area = 'comparison: Union-Find = DFS = BFS cycle detection'; const viaDfs = execute('cycle-dfs', { graph: u }).result.hasCycle; ok(cu.hasCycle === viaDfs, 'answer'); ok(cu.hasCycle === execute('cycle-bfs', { graph: u }).result.hasCycle, 'answer');
  area = 'comparison: DFS topological sort = Kahn'; ok(Boolean(topo.order) === Boolean(kahn.order), 'both find an order, or neither'); ok(Boolean(kahn.order) === !execute('cycle-dfs', { graph: d }).result.hasCycle, 'agrees with cycle detection');
  if (topo.order) ok(respects(d, topo.order) && respects(d, kahn.order), 'both orders are valid');
  if (d.vertices.length <= 6) ok(Boolean(topo.order) === anyOrder(d), 'compared with trying every order');
  area = 'comparison: Kosaraju = Tarjan'; same(groupsOf(d, ko.groups), groupsOf(d, ta.groups), 'components');
  area = 'comparison: components and other algorithms'; ok(topo.order ? ko.count === d.vertices.length : ko.count < d.vertices.length, 'without a cycle every vertex is its own strong component'); ok(cc.count === u.vertices.length - execute('kruskal', { graph: freeze({ ...u, weighted: true }) }).result.chosen.length, 'components = V − edges of the spanning forest');
  seen.cyclicU += cu.hasCycle; seen.dag += Boolean(topo.order); seen.cyclicD += !topo.order; seen.bridges += br.bridges.length > 0; seen.points += br.points.length > 0; seen.strong += ko.groups.some((m) => m.length > 1); seen.split += cc.count > 1;
  if (failed > 20) break;
}

/* ---------- Largest graphs ---------- */
context = '(largest)'; let longest = 0;
for (const [directed, dag] of [[false, false], [true, false], [true, true]]) for (const id of ids.filter((x) => wants[x] === directed)) {
  let g = clearGraph({ directed, weighted: false });
  for (let i = 1; i <= 15; i += 1) g = addVertex(g, `V${i}`).graph;
  for (const [i, a] of g.vertices.entries()) for (const [j, b] of g.vertices.entries()) if (dag ? i < j : i !== j) g = addEdge(g, { from: a.id, to: b.id }).graph ?? g;
  longest = Math.max(longest, run(id, freeze(g)).states.length);
}

for (const [name, n] of Object.entries(counts)) console.log(`${name.padEnd(52)} ${String(cases[name] ?? '').padStart(6)} ${String(n).padStart(9)} checks`);
console.log(`${seen.graphs} random graphs: undirected ${seen.cyclicU} cyclic, ${seen.split} not connected, ${seen.bridges} with bridges, ${seen.points} with articulation points; directed ${seen.dag} acyclic, ${seen.cyclicD} cyclic, ${seen.strong} with a larger strong component; longest run ${longest} steps`);
console.log(`${Object.values(counts).reduce((a, b) => a + b, 0)} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
