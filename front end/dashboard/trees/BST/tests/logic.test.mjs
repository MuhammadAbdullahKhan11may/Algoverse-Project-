/*
 * Checks every state of every technique against a tree model written separately from the module:
 * immutable [key, left, right] triples and recursive functions. Root insertion is compared with
 * splitting the tree at the new key, not with rotations.
 * Run: node tests/logic.test.mjs [random runs per technique] [seed]
 */
import { OPERATIONS } from '../bstCatalog.js';
import { MAX_NODES, fitInput, randomInput } from '../operations/inputs.js';
import { validateTreeInput } from '../operations/validation.js';

const RUNS = Number(process.argv[2] ?? 200);
let seed = Number(process.argv[3] ?? 1);
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
Math.random = random;
const rnd = (a, b) => a + Math.floor(random() * (b - a + 1));

let checks = 0; let failed = 0; let states = 0; let runs = 0; let mutations = 0; let where = '';
const tally = {};
const ok = (cond, what) => { checks += 1; if (!cond) { failed += 1; if (failed <= 20) console.log(`FAIL ${where}: ${what}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- The model ---------- */
const add = (t, k) => (t === null ? [k, null, null] : k === t[0] ? t : k < t[0] ? [t[0], add(t[1], k), t[2]] : [t[0], t[1], add(t[2], k)]);
const make = (keys) => keys.reduce(add, null);
const has = (t, k) => t !== null && (t[0] === k || has(k < t[0] ? t[1] : t[2], k));
const below = (t, k) => (t === null ? null : t[0] < k ? [t[0], t[1], below(t[2], k)] : below(t[1], k));
const above = (t, k) => (t === null ? null : t[0] > k ? [t[0], above(t[1], k), t[2]] : above(t[2], k));
const smallest = (t) => (t[1] ? smallest(t[1]) : t[0]);
const largest = (t) => (t[2] ? largest(t[2]) : t[0]);
const remove = (t, k, kind) => {
  if (t === null) return null;
  if (k < t[0]) return [t[0], remove(t[1], k, kind), t[2]];
  if (k > t[0]) return [t[0], t[1], remove(t[2], k, kind)];
  if (!t[1] || !t[2]) return t[1] ?? t[2];
  if (kind === 'successor') { const s = smallest(t[2]); return [s, t[1], remove(t[2], s, kind)]; }
  const p = largest(t[1]); return [p, remove(t[1], p, kind), t[2]];
};
const inorder = (t) => (t ? [...inorder(t[1]), t[0], ...inorder(t[2])] : []);
const preorder = (t) => (t ? [t[0], ...preorder(t[1]), ...preorder(t[2])] : []);
const postorder = (t) => (t ? [...postorder(t[1]), ...postorder(t[2]), t[0]] : []);
const levels = (row) => (row.length ? [...row.map((t) => t[0]), ...levels(row.flatMap((t) => [t[1], t[2]]).filter(Boolean))] : []);
const height = (t) => (t ? 1 + Math.max(height(t[1]), height(t[2])) : 0);
const pathTo = (t, k) => (t === null ? [] : t[0] === k ? [k] : [t[0], ...pathTo(k < t[0] ? t[1] : t[2], k)]);
const sub = (t, k) => (t === null || t[0] === k ? t : sub(k < t[0] ? t[1] : t[2], k));
const children = (t) => (t[1] ? 1 : 0) + (t[2] ? 1 : 0);

/* The tree of a state as a model tree. Throws on a cycle or a shared node. */
function read(s) {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const seen = new Set();
  const go = (id) => {
    if (id === null) return null;
    const n = byId.get(id);
    if (!n) throw new Error('a pointer leads to a node that is not there');
    if (seen.has(id)) throw new Error('a node is reached twice');
    seen.add(id);
    return [n.key, go(n.left), go(n.right)];
  };
  return { tree: go(s.root), seen };
}

function checkStates(list, codes) {
  let ids = null;
  const created = new Set();
  list.forEach((s, i) => {
    states += 1;
    ok(s.step === i && s.stats.totalSteps === list.length - 1, 'step numbers');
    ok((s.phase === 'complete') === (i === list.length - 1) && (s.phase === 'ready') === (i === 0), 'phase');
    const words = `${s.title}${s.summary}${s.explanation}${JSON.stringify(s.facts)}${JSON.stringify(s.vars)}${JSON.stringify(s.watch)}`;
    ok(s.title && s.summary && s.explanation && !/undefined|NaN|\[object|null null/.test(words), `text of step ${i}: ${s.title} / ${s.explanation}`);
    for (const lang of ['cpp', 'python']) [s.line, ...s.relatedLines].forEach((k) => ok(codes[lang].map[k]?.length, `${lang} has no line for "${k}"`));
    s.nodes.forEach((n) => [n.left, n.right].forEach((c) => ok(c === null || s.nodes.some((o) => o.id === c), `step ${i}: dangling pointer`)));
    [...s.trail, ...s.changed].forEach((e) => ok(e === 'root' || s.nodes.some((n) => e === `${n.id}-left` || e === `${n.id}-right`), `step ${i}: edge ${e} belongs to no node`));
    ok(s.pointers.every((p) => s.nodes.some((n) => n.id === p.id)), 'pointer to a missing node');
    ok(new Set(s.nodes.map((n) => n.x)).size === s.nodes.length, 'two nodes in one column');
    if (s.gap?.parent) ok(s.nodes.find((n) => n.id === s.gap.parent)?.[s.gap.side] === null, `step ${i}: the shown null child is not null`);
    // No node may appear or vanish except by creation and by freeing it.
    const now = new Set(s.nodes.map((n) => n.id));
    if (ids) {
      const gone = [...ids].filter((id) => !now.has(id));
      ok(gone.length <= 1 && (!gone.length || /free/.test(s.line)), `step ${i}: lost ${gone}`);
      now.forEach((id) => { if (!ids.has(id)) { ok(!created.has(id), 'a freed node came back'); created.add(id); } });
    }
    ids = now;
    if (!s.pending) {
      let t; let seen;
      try { ({ tree: t, seen } = read(s)); } catch (e) { ok(false, `step ${i}: ${e.message}`); return; }
      const keys = inorder(t);
      ok(keys.every((k, j) => j === 0 || keys[j - 1] < k), `step ${i}: order broken: ${keys}`);
      ok(seen.size === s.nodes.length, `step ${i}: ${s.nodes.length - seen.size} nodes cannot be reached`);
      ok(s.count === keys.length && s.height === height(t), `step ${i}: count ${s.count}, height ${s.height}`);
      ok(same([...s.nodes].sort((a, b) => a.x - b.x).map((n) => n.key), keys), 'columns are not in sorted order');
      ok(s.nodes.every((n) => pathTo(t, n.key).length === n.depth + 1), 'depth in the drawing');
    }
  });
}

const shape = (s) => JSON.stringify([s.root, s.nodes.map((n) => [n.id, n.key, n.left, n.right]).sort()]);
const strip = (s, id) => s.strips.find((x) => x.id === id)?.items.map((i) => i.text);
const say = (keys) => keys.join(' ') || '(empty)';
const treeText = (t) => `Inorder: ${say(inorder(t))}\nPreorder: ${say(preorder(t))}\nNodes: ${inorder(t).length}`;

function runOne(op, variant, keys, params, kind) {
  where = `${op} ${variant} ${kind ?? ''} [${keys}] ${JSON.stringify(params)}`;
  const spec = OPERATIONS[op];
  const list = spec.states(variant, keys, params, kind);
  runs += 1;
  tally[`${op} ${variant}${kind ? ` ${kind}` : ''}`] = (tally[`${op} ${variant}${kind ? ` ${kind}` : ''}`] ?? 0) + 1;
  checkStates(list, { cpp: spec.code('cpp', variant, keys, params, kind), python: spec.code('python', variant, keys, params, kind) });
  const last = list.at(-1);
  const model = make(keys);
  const start = variant === 'bstSort' ? null : model;
  ok(same(read(list[0]).tree, start), 'first tree');
  const unchanged = () => ok(list.every((s) => shape(s) === shape(list[0])), 'the tree must not change');
  const compared = list.filter((s) => s.banner?.kind === 'compare').length;
  ok(compared === last.stats.comparisons, `comparisons shown ${compared}, counted ${last.stats.comparisons}`);

  if (op === 'traversal') {
    unchanged();
    const want = { inorder, preorder, postorder, levelOrder: (t) => levels(t ? [t] : []) }[variant](model);
    const label = { inorder: 'Inorder', preorder: 'Preorder', postorder: 'Postorder', levelOrder: 'Level order' }[variant];
    ok(last.output === `${label}: ${say(want)}`, `output ${last.output}`);
    ok(same(strip(last, 'output'), want) && last.stats.visited === keys.length, 'visited keys');
    if (variant === 'levelOrder') {
      ok(list.every((s) => !strip(s, 'calls')), 'level order must not recurse');
      // Replays the queue: it only grows at the rear and shrinks at the front.
      list.slice(1).forEach((s, i) => {
        const [a, b] = [strip(list[i], 'queue'), strip(s, 'queue')];
        ok(same(a, b) || same(a, b.slice(0, -1)) || same(a.slice(1), b), `queue [${a}] to [${b}]`);
      });
    } else {
      // The call stack is always the path from the root to the current node.
      list.filter((s) => strip(s, 'calls')?.length).forEach((s) => { const c = strip(s, 'calls'); ok(same(c, pathTo(model, c.at(-1))), `call stack ${c}`); });
    }
  } else if (op === 'searching') {
    unchanged();
    if (variant === 'search') {
      const path = pathTo(model, params.target);
      const hit = has(model, params.target);
      ok(last.outcome === (hit ? 'found' : 'not-found') && last.output === `${params.target}: ${hit ? 'found' : 'not found'}`, `output ${last.output}`);
      ok(last.stats.comparisons === path.length, `${last.stats.comparisons} comparisons, the path is ${path}`);
      ok(same(list.filter((s) => s.banner).map((s) => s.banner.right.value), path), 'search path');
    } else {
      const want = keys.length ? (variant === 'minimum' ? Math.min(...keys) : Math.max(...keys)) : '(empty tree)';
      ok(last.output === `${variant === 'minimum' ? 'Minimum' : 'Maximum'}: ${want}`, `output ${last.output}`);
      ok(last.stats.visited === (keys.length ? pathTo(model, want).length : 0) && last.stats.comparisons === 0, 'nodes visited');
    }
  } else if (op === 'sorting') {
    const want = [...keys].sort((a, b) => (variant === 'descending' ? b - a : a - b));
    ok(same(strip(last, 'output'), want), `sorted ${strip(last, 'output')}`);
    if (variant === 'bstSort') {
      ok(last.output === `Sorted: ${say(want)}` && same(read(last).tree, model), 'output and tree');
      const depths = keys.map((k) => pathTo(model, k).length - 1);
      ok(last.stats.comparisons === depths.reduce((a, b) => a + b, 0), 'comparisons = sum of the depths');
    } else {
      unchanged();
      ok(last.output === `${variant === 'ascending' ? 'Ascending' : 'Descending'}: ${say(want)}\n${treeText(model)}`, 'output');
    }
  } else if (op === 'insertion') {
    const { key, parent } = params;
    let want; let after = model;
    if (variant === 'empty') { want = model ? 'not empty' : 'inserted'; if (!model) after = [key, null, null]; }
    else if (has(model, key)) want = 'duplicate';
    else if (variant === 'root') { want = 'inserted'; after = [key, below(model, key), above(model, key)]; }
    else {
      const grown = add(model, key);
      const at = sub(grown, parent);
      const linked = has(model, parent) && at[variant === 'left' ? 1 : 2]?.[0] === key;
      want = linked ? 'inserted' : 'invalid place';
      if (linked) after = grown;
    }
    ok(last.output === `${want === 'inserted' ? 'Result' : 'Rejected'}: ${want}\n${treeText(after)}`, `output ${last.output}, expected ${want}`);
    ok(same(read(last).tree, after), 'final tree');
    ok(last.outcome === (want === 'inserted' ? undefined : 'rejected'), 'outcome');
    if (want === 'inserted') mutations += 1; else unchanged();
    if (variant !== 'empty') ok(last.stats.comparisons === pathTo(model, key).length, 'comparisons');
    if (variant === 'root' && want === 'inserted') ok(last.stats.rotations === pathTo(model, key).length && last.result.after[0] === key, 'rotations');
    tally[`${op} ${variant}: ${want}`] = (tally[`${op} ${variant}: ${want}`] ?? 0) + 1;
  } else {
    const key = variant === 'root' ? model?.[0] : params.key;
    const n = model && has(model, key) ? children(sub(model, key)) : null;
    const fits = variant === 'root' ? n !== null : n === { leaf: 0, one: 1, two: 2 }[variant];
    const want = n === null ? (variant === 'root' ? 'empty tree' : 'not found') : fits ? 'deleted' : { leaf: 'not a leaf', one: 'not one child', two: 'not two children' }[variant];
    const after = want === 'deleted' ? remove(model, key, kind) : model;
    ok(last.output === `${want === 'deleted' ? 'Result' : 'Rejected'}: ${want}\n${treeText(after)}`, `output ${last.output}, expected ${want}`);
    ok(same(read(last).tree, after), 'final tree');
    if (want === 'deleted') { mutations += 1; ok(same(inorder(after), inorder(model).filter((k) => k !== key)), 'only the key is gone'); } else unchanged();
    ok((last.outcome === undefined) === (want === 'deleted'), 'outcome');
    if (variant !== 'root') ok(last.stats.comparisons === pathTo(model, key).length, 'comparisons');
    tally[`${op} ${variant}: ${want}`] = (tally[`${op} ${variant}: ${want}`] ?? 0) + 1;
  }
  ok(same(last.result.before, variant === 'bstSort' ? keys : preorder(model)) && same(last.result.after, preorder(read(last).tree)), 'result: before and after');
}

const each = (fn) => Object.entries(OPERATIONS).forEach(([op, spec]) => Object.entries(spec.variants).forEach(([variant, v]) => (v.choice ? v.choice.options.map((o) => o.id) : [undefined]).forEach((kind) => fn(op, variant, kind, v, spec))));

// 1. All samples, and what choosing another technique makes of each sample
each((op, variant, kind, v, spec) => {
  (v.samples ?? spec.samples).forEach(([, { values, ...params }]) => runOne(op, variant, values, params, kind));
  Object.values(spec.variants).flatMap((o) => o.samples ?? spec.samples).forEach(([, { values, ...params }]) => {
    const input = fitInput(op, variant, { values, params });
    if (!input) return;
    runOne(op, variant, input.values, input.params, kind);
    const result = spec.states(variant, input.values, input.params, kind).at(-1);
    ok(result.outcome === undefined, `the fitted input must work: ${result.title}`);
  });
});

// 2. Every tree that up to 5 keys can form, with every present key, and keys in all gaps
const permutations = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [x, ...p])));
for (let n = 0; n <= 5; n += 1) {
  const seen = new Set();
  permutations(Array.from({ length: n }, (_, i) => i * 2 - 4)).forEach((keys) => {
    const id = JSON.stringify(make(keys));
    if (seen.has(id)) return;
    seen.add(id);
    each((op, variant, kind) => {
      const targets = op === 'insertion' || op === 'deletion' || variant === 'search' ? Array.from({ length: 2 * n + 1 }, (_, i) => i - 5) : [0];
      targets.forEach((key) => (variant === 'left' || variant === 'right' ? [...keys, 99] : [0]).forEach((parent) => runOne(op, variant, keys, { key, parent, target: key }, kind)));
    });
  });
}

// 3. Random trees up to the limit, a third of them sorted or reversed; and the Random button
each((op, variant, kind) => {
  for (let r = 0; r < RUNS; r += 1) {
    const keys = [];
    const span = [10, 60, 999][rnd(0, 2)];
    const n = rnd(0, MAX_NODES);
    while (keys.length < n) { const k = rnd(-span, span); if (!keys.includes(k)) keys.push(k); }
    if (r % 3 === 0) keys.sort((a, b) => (r % 2 ? a - b : b - a));
    const near = () => (n && rnd(0, 1) ? keys[rnd(0, n - 1)] : rnd(-span, span));
    runOne(op, variant, keys, { key: near(), parent: n ? keys[rnd(0, n - 1)] : 0, target: near() }, kind);
    const button = randomInput(op, variant);
    runOne(op, variant, button.values, { key: 0, parent: 0, target: 0, ...button.params }, kind);
    if (op === 'deletion' || variant === 'left' || variant === 'right') ok(OPERATIONS[op].states(variant, button.values, button.params, kind).at(-1).outcome === undefined, 'the Random button must fit the technique');
  }
});

// 4. Insertions and deletions in a row, on the result of the one before
for (let r = 0; r < RUNS; r += 1) {
  let keys = [];
  for (let i = 0; i < 25; i += 1) {
    const model = make(keys);
    const grow = keys.length < 3 || (keys.length < MAX_NODES && rnd(0, 1));
    const kind = rnd(0, 1) ? 'successor' : 'predecessor';
    const key = grow ? rnd(-50, 50) : keys[rnd(0, keys.length - 1)];
    const variant = grow ? (keys.length ? 'root' : 'empty') : ['leaf', 'one', 'two'][children(sub(model, key))];
    runOne(grow ? 'insertion' : 'deletion', variant, keys, { key, parent: 0 }, grow ? undefined : kind);
    keys = OPERATIONS[grow ? 'insertion' : 'deletion'].states(variant, keys, { key, parent: 0 }, kind).at(-1).result.after;
  }
}

// 5. Input rules
where = 'validation';
const rejects = (entries, texts, fields, pattern, field) => {
  const { errors, invalid } = validateTreeInput(entries, texts, fields);
  ok(errors.length && pattern.test(errors.join(' ')) && (!field || invalid[field]), `[${entries}] ${JSON.stringify(texts)} should give ${pattern}, got: ${errors}`);
};
ok(!validateTreeInput([], {}, []).errors.length, 'an empty tree is valid');
ok(same(validateTreeInput([' 5', '-3', '+7', '-0'], { key: '4', parent: '5' }, ['key', 'parent']), { values: [5, -3, 7, 0], params: { key: 4, parent: 5 }, errors: [], invalid: {} }), 'valid input');
ok(!validateTreeInput(Array.from({ length: 15 }, (_, i) => `${i}`), {}, []).errors.length, '15 keys');
rejects(Array.from({ length: 16 }, (_, i) => `${i}`), {}, [], /16 keys.*maximum here is 15/);
rejects(['1', ''], {}, [], /Key 2 is empty/);
rejects(['x'], {}, [], /not an integer/);
rejects(['1.5'], {}, [], /not an integer/);
rejects(['1000'], {}, [], /between -999 and 999/);
rejects(['5', '6', '05'], {}, [], /Key 5 appears more than once/);
rejects(['5'], { target: '' }, ['target'], /Enter the key to search for/, 'target');
rejects(['5'], { key: '2.5' }, ['key'], /decimal/, 'key');
rejects(['5'], { key: 'abc' }, ['key'], /not a whole number/, 'key');
rejects(['5'], { key: '5000' }, ['key'], /999/, 'key');
rejects(['5'], { key: '1', parent: '6' }, ['key', 'parent'], /no node 6/, 'parent');
rejects([], { key: '1', parent: '6' }, ['key', 'parent'], /tree is empty/, 'parent');

console.log(tally);
console.log(`${runs} runs, ${mutations} successful insertions and deletions, ${states} states, ${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
