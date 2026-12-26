/*
 * Checks every state of every technique against an AVL tree written separately from the module:
 * immutable [key, left, right] triples and recursive functions that compute every height anew.
 * The model also predicts which nodes become unbalanced, their case, and the number of rotations.
 * Run: node tests/logic.test.mjs [random runs per technique] [seed]
 */
import { OPERATIONS } from '../avlCatalog.js';
import { MAX_NODES, fitInput, randomInput } from '../operations/inputs.js';

const RUNS = Number(process.argv[2] ?? 100);
let seed = Number(process.argv[3] ?? 1);
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
Math.random = random;
const rnd = (a, b) => a + Math.floor(random() * (b - a + 1));

let checks = 0; let failed = 0; let states = 0; let runs = 0; let mutations = 0; let where = '';
const tally = {}; const cases = { insertion: {}, deletion: {} };
const ok = (cond, what) => { checks += 1; if (!cond) { failed += 1; if (failed <= 20) console.log(`FAIL ${where}: ${what}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const note = (table, key) => { table[key] = (table[key] ?? 0) + 1; };

/* ---------- The model ---------- */
let log = []; // the rebalancings: [case, key]
const height = (t) => (t ? 1 + Math.max(height(t[1]), height(t[2])) : 0);
const bf = (t) => height(t[1]) - height(t[2]);
const right = ([k, [l, a, b], c]) => [l, a, [k, b, c]];
const left = ([k, a, [r, b, c]]) => [r, [k, a, b], c];
function fix(t) {
  if (bf(t) === 2) {
    const double = bf(t[1]) === -1;
    log.push([double ? 'LR' : 'LL', t[0]]);
    return right(double ? [t[0], left(t[1]), t[2]] : t);
  }
  if (bf(t) === -2) {
    const double = bf(t[2]) === 1;
    log.push([double ? 'RL' : 'RR', t[0]]);
    return left(double ? [t[0], t[1], right(t[2])] : t);
  }
  return t;
}
const add = (t, k) => (t === null ? [k, null, null] : k === t[0] ? t : fix(k < t[0] ? [t[0], add(t[1], k), t[2]] : [t[0], t[1], add(t[2], k)]));
const make = (keys) => keys.reduce(add, null);
const has = (t, k) => t !== null && (t[0] === k || has(k < t[0] ? t[1] : t[2], k));
const smallest = (t) => (t[1] ? smallest(t[1]) : t[0]);
const largest = (t) => (t[2] ? largest(t[2]) : t[0]);
const remove = (t, k, kind) => {
  if (k < t[0]) return fix([t[0], remove(t[1], k, kind), t[2]]);
  if (k > t[0]) return fix([t[0], t[1], remove(t[2], k, kind)]);
  if (!t[1] || !t[2]) return t[1] ?? t[2];
  if (kind === 'successor') { const s = smallest(t[2]); return fix([s, t[1], remove(t[2], s, kind)]); }
  const p = largest(t[1]); return fix([p, remove(t[1], p, kind), t[2]]);
};
const join = (a, k, b) => (height(a) > height(b) + 1 ? fix([a[0], a[1], join(a[2], k, b)]) : height(b) > height(a) + 1 ? fix([b[0], join(a, k, b[1]), b[2]]) : [k, a, b]);
const split = (t, k) => {
  if (t === null) return [null, null];
  if (k < t[0]) { const [a, b] = split(t[1], k); return [a, join(b, t[0], t[2])]; }
  const [a, b] = split(t[2], k); return [join(t[1], t[0], a), b];
};
const inorder = (t) => (t ? [...inorder(t[1]), t[0], ...inorder(t[2])] : []);
const preorder = (t) => (t ? [t[0], ...preorder(t[1]), ...preorder(t[2])] : []);
const postorder = (t) => (t ? [...postorder(t[1]), ...postorder(t[2]), t[0]] : []);
const levels = (row) => (row.length ? [...row.map((t) => t[0]), ...levels(row.flatMap((t) => [t[1], t[2]]).filter(Boolean))] : []);
const pathTo = (t, k) => (t === null ? [] : t[0] === k ? [k] : [t[0], ...pathTo(k < t[0] ? t[1] : t[2], k)]);
const sub = (t, k) => (t === null || t[0] === k ? t : sub(k < t[0] ? t[1] : t[2], k));
const children = (t) => (t[1] ? 1 : 0) + (t[2] ? 1 : 0);
const values = (t) => (t ? [`${t[0]}/${height(t)}/${bf(t)}`, ...values(t[1]), ...values(t[2])] : []);
const balanced = (t) => t === null || (Math.abs(bf(t)) < 2 && balanced(t[1]) && balanced(t[2]));
const plain = (keys) => { const put = (t, k) => (t === null ? [k, null, null] : k < t[0] ? [t[0], put(t[1], k), t[2]] : [t[0], t[1], put(t[2], k)]); return height(keys.reduce(put, null)); };

/* A state (from one node on) as a model tree. Throws on a cycle or a shared node. */
function read(s, from = s.root, seen = new Set()) {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const go = (id) => {
    if (id === null) return null;
    const n = byId.get(id);
    if (!n) throw new Error('a pointer leads to a node that is not there');
    if (seen.has(id)) throw new Error('a node is reached twice');
    seen.add(id);
    return [n.key, go(n.left), go(n.right)];
  };
  return go(from);
}

function checkStates(list, codes) {
  let ids = null;
  let repaired = 0;
  const created = new Set();
  list.forEach((s, i) => {
    states += 1;
    const at = `step ${i} ${s.line}`;
    ok(s.step === i && s.stats.totalSteps === list.length - 1, 'step numbers');
    ok((s.phase === 'complete') === (i === list.length - 1) && (s.phase === 'ready') === (i === 0), 'phase');
    const words = `${s.title}${s.summary}${s.explanation}${JSON.stringify(s.facts)}${JSON.stringify(s.vars)}${JSON.stringify(s.watch)}`;
    ok(s.title && s.summary && s.explanation && !/undefined|NaN|\[object|Infinity/.test(words), `text of ${at}: ${s.title} / ${s.explanation}`);
    for (const lang of ['cpp', 'python']) [s.line, ...s.relatedLines].forEach((k) => ok(codes[lang].map[k]?.length, `${lang} has no line for "${k}"`));
    s.nodes.forEach((n) => [n.left, n.right].forEach((c) => ok(c === null || s.nodes.some((o) => o.id === c), `${at}: dangling pointer`)));
    [...s.trail, ...s.changed].forEach((e) => ok(e === 'root' || s.nodes.some((n) => e === `${n.id}-left` || e === `${n.id}-right`), `${at}: edge ${e} belongs to no node`));
    ok(s.pointers.every((p) => s.nodes.some((n) => n.id === p.id)), `${at}: variable at a missing node`);
    ok(new Set(s.nodes.map((n) => n.x)).size === s.nodes.length && s.nodes.every((n) => n.x < s.room.nodes && n.depth < s.room.levels), `${at}: columns and room`);
    if (s.gap?.parent) ok(s.nodes.find((n) => n.id === s.gap.parent)?.[s.gap.side] === null, `${at}: the shown null child is not null`);
    const now = new Set(s.nodes.map((n) => n.id));
    if (ids) {
      const gone = [...ids].filter((id) => !now.has(id));
      ok(gone.length <= 1 && (!gone.length || /free/.test(s.line)), `${at}: lost ${gone}`);
      now.forEach((id) => { if (!ids.has(id)) { ok(!created.has(id), 'a freed node came back'); created.add(id); } });
    }
    ids = now;
    // Stored heights and balance factors: right, or marked as old.
    if (s.condition !== 'pending') {
      const pointed = new Set(s.nodes.flatMap((n) => [n.left, n.right]));
      const tops = s.nodes.filter((n) => !pointed.has(n.id));
      ok(s.split || (tops.length <= 1 && (tops[0]?.id ?? null) === s.root), `${at}: ${tops.length} separate parts, condition ${s.condition}`);
      const seen = new Set();
      let trees;
      try { trees = tops.map((n) => read(s, n.id, seen)); } catch (e) { ok(false, `${at}: ${e.message}`); return; }
      ok(seen.size === s.nodes.length, `${at}: a node cannot be reached`);
      trees.forEach((t) => { const keys = inorder(t); ok(keys.every((k, j) => j === 0 || keys[j - 1] < k), `${at}: order broken: ${keys}`); });
      const real = new Map(trees.flatMap(values).map((v) => [Number(v.split('/')[0]), v]));
      s.nodes.forEach((n) => ok((real.get(n.key) === `${n.key}/${n.height}/${n.balance}`) === !n.stale, `${at}: node ${n.key} shows h ${n.height}, BF ${n.balance}, stale ${n.stale}; real ${real.get(n.key)}`));
      if (!s.split) ok(s.nodes.every((n) => pathTo(trees[0], n.key).length === n.depth + 1), `${at}: depth in the drawing`);
      if (!s.split) ok(s.count === s.nodes.length && s.height === height(trees[0] ?? null), `${at}: count and height`);
      if (s.condition === 'ok') ok(trees.every(balanced) && s.nodes.every((n) => !n.stale), `${at}: called balanced`);
    }
    ok((s.condition === 'unbalanced') === (s.condition !== 'pending' && s.nodes.some((n) => Math.abs(n.balance) > 1)), `${at}: condition ${s.condition}`);
    // Between the two rotations of LR and RL the rising node can be out of balance too. It is shown as rising, and the text says so.
    const between = (n) => s.fix?.turns.length === 2 && s.fix.turns[0].state === 'done' && s.fix.turns[1].state !== 'done' && n.key !== s.fix.key && s.status[n.id] === 'inserted';
    s.nodes.filter((n) => Math.abs(n.balance) > 1 && s.condition !== 'pending').forEach((n) => {
      ok(s.status[n.id] === 'unbalanced' || between(n), `${at}: ${n.key} is unbalanced but shown as ${s.status[n.id]}`);
      if (between(n) && /Turn$/.test(s.line)) ok(s.explanation.includes(`${n.key} has BF`), `${at}: the text must mention ${n.key}`);
    });
    s.nodes.forEach((n) => ok(s.status[n.id] !== 'unbalanced' || Math.abs(n.balance) > 1, `${at}: ${n.key} is shown as unbalanced with BF ${n.balance}`));
    ok(!s.stats.rotations || s.fix, `${at}: ${s.stats.rotations} rotations, but no rebalancing is shown`);
    if (s.fix) {
      const f = s.fix;
      const top = f.before.find((n) => n.depth === 0);
      ok(top.key === f.key && top.balance === f.balance && Math.abs(f.balance) === 2, `${at}: before-picture`);
      ok(f.turns.length === (f.name === 'LL' || f.name === 'RR' ? 1 : 2), `${at}: number of turns`);
      if (f.after) ok(same(f.after.map((n) => n.key), f.before.map((n) => n.key)) && f.after.every((n) => Math.abs(n.balance) < 2) && f.turns.every((t) => t.state === 'done'), `${at}: after-picture`);
      if (f.number > repaired) { ok(f.number === repaired + 1, 'numbers of the rebalancings'); repaired = f.number; }
    }
  });
}

const shape = (s) => JSON.stringify([s.root, s.nodes.map((n) => [n.id, n.key, n.left, n.right, n.height, n.balance]).sort()]);
const strip = (s, id) => s.strips.find((x) => x.id === id)?.items.map((i) => i.text);
const say = (list) => list.join(' ') || '(empty)';
const treeText = (t) => `Inorder: ${say(inorder(t))}\nPreorder (key/height/BF): ${say(values(t))}\nNodes: ${inorder(t).length}`;
const fixes = (list) => { const seen = new Map(); list.forEach((s) => { if (s.fix) seen.set(s.fix.number, [s.fix.name, s.fix.key]); }); return [...seen.values()]; };
const turns = (l) => l.reduce((n, [name]) => n + (name === 'LL' || name === 'RR' ? 1 : 2), 0);

function runOne(op, variant, keys, params, kind) {
  where = `${op} ${variant} ${kind ?? ''} [${keys}] ${JSON.stringify(params)}`;
  const spec = OPERATIONS[op];
  const list = spec.states(variant, keys, params, kind);
  runs += 1;
  checkStates(list, { cpp: spec.code('cpp', variant, keys, params, kind), python: spec.code('python', variant, keys, params, kind) });
  const last = list.at(-1);
  log = [];
  const model = make(keys);
  const built = log;
  const fromEmpty = variant === 'avlSort' || (op === 'insertion' && variant === 'auto');
  ok(same(read(list[0]), fromEmpty ? null : model), 'first tree');
  const unchanged = () => ok(list.every((s) => shape(s) === shape(list[0])), 'the tree must not change');
  const compared = list.filter((s) => s.banner?.kind === 'compare').length;
  ok(compared === last.stats.comparisons, `comparisons shown ${compared}, counted ${last.stats.comparisons}`);
  const ending = read(last);
  ok(balanced(ending) && last.condition === 'ok' && same(last.nodes.map((n) => n.key), inorder(ending)), 'the result is a balanced tree');
  const expectFixes = (want) => {
    ok(same(fixes(list), want), `rebalancings ${JSON.stringify(fixes(list))}, expected ${JSON.stringify(want)}`);
    ok(last.stats.rotations === turns(want), `rotations ${last.stats.rotations}`);
    if (cases[op]) want.forEach(([name]) => note(cases[op], name));
    if (cases[op] && variant !== 'auto' && want.length > 1) note(cases[op], `${want.length} nodes in one ${op}`);
    if (op === 'deletion' && variant === 'auto' && want.length > 1) note(cases[op], `${want.length} nodes in one ${op}`);
  };

  if (op === 'traversal') {
    unchanged();
    const want = { inorder, preorder, postorder, levelOrder: (t) => levels(t ? [t] : []) }[variant](model);
    ok(last.output === `${{ inorder: 'Inorder', preorder: 'Preorder', postorder: 'Postorder', levelOrder: 'Level order' }[variant]}: ${say(want)}`, `output ${last.output}`);
    ok(same(strip(last, 'output'), want), 'visited keys');
    if (variant === 'levelOrder') list.slice(1).forEach((s, i) => { const [a, b] = [strip(list[i], 'queue'), strip(s, 'queue')]; ok(same(a, b) || same(a, b.slice(0, -1)) || same(a.slice(1), b), `queue [${a}] to [${b}]`); });
    else list.filter((s) => strip(s, 'calls')?.length).forEach((s) => { const c = strip(s, 'calls'); ok(same(c, pathTo(model, c.at(-1))), `call stack ${c}`); });
  } else if (op === 'searching') {
    unchanged();
    if (variant === 'search') {
      const hit = has(model, params.target);
      ok(last.outcome === (hit ? 'found' : 'not-found') && last.output === `${params.target}: ${hit ? 'found' : 'not found'}`, `output ${last.output}`);
      ok(same(list.filter((s) => s.banner).map((s) => s.banner.right.value), pathTo(model, params.target)), 'search path');
    } else ok(last.output === `${variant === 'minimum' ? 'Minimum' : 'Maximum'}: ${keys.length ? Math[variant === 'minimum' ? 'min' : 'max'](...keys) : '(empty tree)'}`, `output ${last.output}`);
  } else if (op === 'sorting') {
    const want = [...keys].sort((a, b) => (variant === 'descending' ? b - a : a - b));
    ok(same(strip(last, 'output'), want), `sorted ${strip(last, 'output')}`);
    if (variant === 'avlSort') {
      ok(last.output === `Sorted: ${say(want)}` && same(ending, model), 'output and tree');
      expectFixes(built.length ? fixes(list).length ? built : ['missing'] : []);
    } else { unchanged(); ok(last.output === `${variant === 'ascending' ? 'Ascending' : 'Descending'}: ${say(want)}\n${treeText(model)}`, 'output'); }
  } else if (op === 'insertion') {
    if (variant === 'auto') {
      ok(last.output === treeText(model) && same(ending, model), `output ${last.output}`);
      expectFixes(built);
      ok(last.facts.find((f) => f.label === 'Levels of a BST').value === plain(keys), 'height of an ordinary BST');
      mutations += keys.length;
    } else {
      const { key } = params;
      const double = has(model, key);
      log = [];
      let after = model;
      if (!double && variant === 'node') after = add(model, key);
      if (!double && variant === 'root') {
        const [a, b] = split(model, key);
        after = join(a, key, b);
        const top = Math.abs(height(a) - height(b)) < 2;
        ok((after[0] === key) === top && last.title === (top ? `${key} inserted` : `${key} inserted below the root ${after[0]}`), `title ${last.title}`);
        note(tally, `insert root: ${top ? 'the root' : 'below the root'}`);
      }
      expectFixes(log);
      ok(last.output === `${double ? 'Rejected: duplicate' : 'Result: inserted'}\n${treeText(after)}` && same(ending, after), `output ${last.output}`);
      ok(last.outcome === (double ? 'rejected' : undefined), 'outcome');
      ok(same(inorder(after), [...new Set([...keys, key])].sort((a, b) => a - b)), 'only the key is new');
      ok(last.stats.comparisons === pathTo(model, key).length, 'comparisons');
      if (double) unchanged(); else mutations += 1;
      if (variant === 'node') ok(log.length <= 1, 'one rebalancing at most');
    }
  } else {
    const key = variant === 'root' ? model?.[0] : params.key;
    const n = model && has(model, key) ? children(sub(model, key)) : null;
    const fits = variant === 'root' || variant === 'auto' ? n !== null : n === { leaf: 0, one: 1, two: 2 }[variant];
    const want = n === null ? (variant === 'root' ? 'empty tree' : 'not found') : fits ? 'deleted' : { leaf: 'not a leaf', one: 'not one child', two: 'not two children' }[variant];
    log = [];
    const after = want === 'deleted' ? remove(model, key, kind) : model;
    expectFixes(log);
    ok(last.output === `${want === 'deleted' ? 'Result' : 'Rejected'}: ${want}\n${treeText(after)}` && same(ending, after), `output ${last.output}, expected ${want}`);
    if (want === 'deleted') { mutations += 1; ok(same(inorder(after), inorder(model).filter((k) => k !== key)), 'only the key is gone'); } else unchanged();
    ok((last.outcome === undefined) === (want === 'deleted'), 'outcome');
    if (variant !== 'root') ok(last.stats.comparisons === pathTo(model, key).length, 'comparisons');
    note(tally, `delete ${variant}: ${want}`);
  }
  ok(same(last.result.before, fromEmpty ? keys : preorder(model)) && same(last.result.after, preorder(ending)), 'result: before and after');
  return last;
}

const each = (fn) => Object.entries(OPERATIONS).forEach(([op, spec]) => Object.entries(spec.variants).forEach(([variant, v]) => (v.choice ? v.choice.options.map((o) => o.id) : [undefined]).forEach((kind) => fn(op, variant, kind, v, spec))));

// 1. The four basic sequences, as an ordinary table
[['LL', [30, 20, 10], [20, 10, 30]], ['RR', [10, 20, 30], [20, 10, 30]], ['LR', [30, 10, 20], [20, 10, 30]], ['RL', [10, 30, 20], [20, 10, 30]]].forEach(([name, keys, result]) => {
  const last = runOne('insertion', 'auto', keys, {});
  ok(last.fix.name === name && same(last.result.after, result), `${name} for ${keys}`);
  const node = runOne('insertion', 'node', keys.slice(0, 2), { key: keys[2] });
  ok(node.fix.name === name && same(node.result.after, result), `${name} for one insertion`);
});

// 2. All samples, and what choosing another technique makes of each sample
each((op, variant, kind, v, spec) => {
  (v.samples ?? spec.samples).forEach(([, { values: keys, ...params }]) => runOne(op, variant, keys, params, kind));
  Object.values(spec.variants).flatMap((o) => o.samples ?? spec.samples).forEach(([, { values: keys, ...params }]) => {
    const input = fitInput(op, variant, { values: keys, params });
    if (input) ok(runOne(op, variant, input.values, input.params, kind).outcome === undefined, 'the fitted input must work');
  });
});

// 3. Every AVL tree that up to 6 inserted keys can form, with every present key and keys in all gaps
const permutations = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [x, ...p])));
let trees = 0;
for (let n = 0; n <= 6; n += 1) {
  const seen = new Set();
  permutations(Array.from({ length: n }, (_, i) => i * 2 - 4)).forEach((keys) => {
    if (n <= 5 && n) runOne('insertion', 'auto', keys, {});
    const id = JSON.stringify(make(keys));
    if (seen.has(id)) return;
    seen.add(id);
    trees += 1;
    each((op, variant, kind) => {
      const targets = (op === 'insertion' && variant !== 'auto') || op === 'deletion' || variant === 'search' ? Array.from({ length: 2 * n + 1 }, (_, i) => i - 5) : [0];
      targets.forEach((key) => runOne(op, variant, keys, { key, target: key }, kind));
    });
  });
}

// 4. Random trees up to the limit, a third of them sorted or reversed; and the Random button
each((op, variant, kind) => {
  for (let r = 0; r < RUNS; r += 1) {
    const keys = [];
    const span = [10, 60, 999][rnd(0, 2)];
    const n = rnd(0, MAX_NODES);
    while (keys.length < n) { const k = rnd(-span, span); if (!keys.includes(k)) keys.push(k); }
    if (r % 3 === 0) keys.sort((a, b) => (r % 2 ? a - b : b - a));
    const near = () => (n && rnd(0, 1) ? keys[rnd(0, n - 1)] : rnd(-span, span));
    runOne(op, variant, keys, { key: near(), target: near() }, kind);
    const button = randomInput(op, variant);
    const last = runOne(op, variant, button.values, { key: 0, target: 0, ...button.params }, kind);
    if (op === 'deletion' && (variant !== 'auto' || kind === 'successor')) ok(last.outcome === undefined && (variant !== 'auto' || last.stats.rotations > 0), 'the Random button must fit the technique');
  }
});

// 5. Insertions and deletions in a row, on the result of the one before; trees far above the input limit
const LARGE = 60;
for (let r = 0; r < Math.ceil(RUNS / 4); r += 1) {
  let keys = [];
  for (let i = 0; i < 90; i += 1) {
    const grow = i < 45 ? keys.length < 3 || (keys.length < LARGE && rnd(0, 4)) : keys.length === 0 || !rnd(0, 3);
    const kind = rnd(0, 1) ? 'successor' : 'predecessor';
    const key = grow ? rnd(-150, 150) : keys[rnd(0, keys.length - 1)];
    const last = runOne(grow ? 'insertion' : 'deletion', grow ? ['node', 'root'][rnd(0, 1)] : 'auto', keys, { key }, grow ? undefined : kind);
    // Preorder of an AVL tree does not always rebuild it, level order does: no level is ever two ahead.
    const t = read(last);
    keys = levels(t ? [t] : []);
    ok(same(make(keys), t), 'the level order rebuilds the tree');
  }
}
let tallest = 0;
for (const n of [100, 250]) {
  const up = Array.from({ length: n }, (_, i) => i - 100);
  for (const keys of [up, [...up].reverse()]) {
    const last = runOne('insertion', 'auto', keys, {});
    tallest = Math.max(tallest, last.height);
    ok(last.height <= 1.45 * Math.log2(n + 2) && last.facts.find((f) => f.label === 'Levels of a BST').value === n, `height ${last.height} for ${n} sorted keys`);
  }
}

console.log(tally);
console.log('rebalancings', cases);
console.log(`250 sorted keys: ${tallest} levels; ${trees} different trees of up to 6 keys`);
console.log(`${runs} runs, ${mutations} insertions and deletions, ${states} states, ${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
