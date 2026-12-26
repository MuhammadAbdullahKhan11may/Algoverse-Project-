/*
 * Checks every state of every technique, for the max heap and the min heap, against a model that is
 * written separately from the module: plain arrays and a recursive heapify. The model also
 * predicts the number of swaps and comparisons, the traversals and the final array.
 * Run: node tests/logic.test.mjs [random runs per technique and type] [seed]
 */
import { OPERATIONS } from '../heapCatalog.js';
import { fitInput, randomInput, validateHeapInput } from '../operations/inputs.js';
import { BinaryHeap, CAPACITY, levelsOf, parentOf } from '../structures/heap.js';

const RUNS = Number(process.argv[2] ?? 100);
let seed = Number(process.argv[3] ?? 1);
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
Math.random = random;
const rnd = (a, b) => a + Math.floor(random() * (b - a + 1));

let checks = 0; let failed = 0; let states = 0; let runs = 0; let mutations = 0; let where = '';
const tally = {}; const ways = {};
const ok = (cond, what) => { checks += 1; if (!cond) { failed += 1; if (failed <= 20) console.log(`FAIL ${where}: ${what}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const note = (key) => { ways[key] = (ways[key] ?? 0) + 1; };

/* ---------- The model ---------- */
const above = { max: (a, b) => a > b, min: (a, b) => a < b };
let swaps = 0; let compared = 0;
const down = (a, n, i, k) => {
  const kids = [2 * i + 1, 2 * i + 2].filter((c) => c < n);
  if (!kids.length) return;
  compared += kids.length;
  const best = kids.length === 2 && above[k](a[kids[1]], a[kids[0]]) ? kids[1] : kids[0];
  if (!above[k](a[best], a[i])) return;
  const x = a[i]; a[i] = a[best]; a[best] = x; swaps += 1;
  down(a, n, best, k);
};
const up = (a, i, k) => {
  if (i === 0) return;
  const p = (i - 1) >> 1;
  compared += 1;
  if (!above[k](a[i], a[p])) return;
  const x = a[i]; a[i] = a[p]; a[p] = x; swaps += 1;
  up(a, p, k);
};
const build = (values, k) => { const a = [...values]; for (let i = a.length - 1; i >= 0; i -= 1) down(a, a.length, i, k); return a; };
const valid = (a, k) => a.every((x, i) => i === 0 || !above[k](x, a[(i - 1) >> 1]));
const walk = (a, order, i = 0) => (i >= a.length ? [] : order.flatMap((p) => (p === 'n' ? [a[i]] : walk(a, order, 2 * i + (p === 'l' ? 1 : 2)))));
const ORDER = { preorder: ['n', 'l', 'r'], inorder: ['l', 'n', 'r'], postorder: ['l', 'r', 'n'] };
const bySize = (list) => [...list].sort((a, b) => a - b);
const text = (list) => (list.length ? list.join(' ') : '(empty)');

/* What the run must end with: { after, output, swaps, compared, outcome, sorted }. */
function expected(op, variant, values, params, chosen) {
  const k = op === 'sorting' ? { ascending: 'max', descending: 'min' }[variant] : { maxHeap: 'max', minHeap: 'min' }[variant] ?? chosen;
  const show = (a) => `${k === 'max' ? 'Max' : 'Min'} heap: ${text(a)}`;
  swaps = 0; compared = 0;
  const heap = build(values, k);
  const start = show(heap);
  const built = { swaps, compared };
  const end = (after, lines, outcome) => ({ k, heap, after, output: [start, ...lines].join('\n'), swaps, compared, outcome });
  if (op === 'insertion' && variant === 'build') return { ...end(heap, []), k };
  if (op === 'sorting') {
    const a = [...heap];
    for (let n = a.length; n > 1; n -= 1) { const x = a[0]; a[0] = a[n - 1]; a[n - 1] = x; swaps += 1; down(a, n - 1, 0, k); }
    const want = bySize(values); if (variant === 'descending') want.reverse();
    ok(same(a, want), 'model sorts');
    return end(want, [`${variant === 'ascending' ? 'Ascending' : 'Descending'}: ${text(want)}`, `Input: ${text(values)}`]);
  }
  swaps -= built.swaps; compared -= built.compared;
  if (op === 'traversal') {
    const list = variant === 'levelOrder' ? heap : walk(heap, ORDER[variant]);
    return { ...end(heap, [`${{ levelOrder: 'Level order', preorder: 'Preorder', inorder: 'Inorder', postorder: 'Postorder' }[variant]}: ${text(list)}`]), list };
  }
  if (op === 'searching') {
    if (variant === 'search') {
      const at = heap.indexOf(params.target);
      compared = at < 0 ? heap.length : at + 1;
      return end(heap, [`${params.target}: ${at < 0 ? 'not found' : `index ${at}`}`], at < 0 ? 'not-found' : 'found');
    }
    const word = variant === 'maximum' ? 'Maximum' : 'Minimum';
    if (!heap.length) return end(heap, [`${word}: (empty heap)`], 'not-found');
    const best = variant === 'maximum' ? bySize(heap).at(-1) : bySize(heap)[0];
    compared = (variant === 'maximum') === (k === 'max') ? 0 : heap.length - 1;
    return end(heap, [`${word}: ${best} at index ${heap.indexOf(best)}`], 'found');
  }
  if (op === 'insertion') {
    if (heap.length === 15) return end(heap, [`${params.value}: the heap is full`, start], 'overflow');
    const a = [...heap, params.value];
    up(a, a.length - 1, k);
    note(`up ${k} ${swaps}`);
    return end(a, [`${params.value}: inserted`, show(a)]);
  }
  // deletion
  if (variant !== 'specific' && !heap.length) return end(heap, ['Nothing to delete: the heap is empty', start], 'underflow');
  const at = variant === 'root' ? 0 : variant === 'last' ? heap.length - 1 : heap.indexOf(params.value);
  const search = variant === 'specific' ? (at < 0 ? heap.length : at + 1) : 0;
  compared = search;
  if (at < 0) return end(heap, [`${params.value} is not in the heap`, start], heap.length ? 'rejected' : 'underflow');
  const a = [...heap];
  const gone = a[at];
  a[at] = a.at(-1); a.pop();
  let way = 'last';
  if (at < a.length) {
    if (variant === 'specific' && at > 0) compared += 1;
    way = at > 0 && above[k](a[at], a[(at - 1) >> 1]) ? 'up' : 'down';
    if (way === 'up') up(a, at, k); else down(a, a.length, at, k);
  }
  if (variant === 'specific') note(`delete ${k} ${way}`);
  return { ...end(a, [`Deleted: ${gone}`, show(a)]), way };
}

/* ---------- Every state ---------- */
const BAD = /undefined|NaN|null|\[object|  /;
function check(op, variant, values, params, kind) {
  where = `${op} ${variant} ${kind} [${values}] ${JSON.stringify(params)}`;
  runs += 1;
  tally[op] = (tally[op] ?? 0) + 1;
  const spec = OPERATIONS[op];
  const list = spec.states(variant, values, params, kind);
  const want = expected(op, variant, values, params, kind);
  const { k } = want;
  const code = ['cpp', 'python'].map((lang) => spec.code(lang, variant, values, params, kind));
  code.forEach((c) => ok(c.text.includes(k === 'max' ? 'class MaxHeap' : 'class MinHeap') && !c.text.includes(k === 'max' ? 'MinHeap' : 'MaxHeap'), 'the code has the class of the heap type'));
  const unordered = op === 'sorting' || variant === 'build';
  if (op === 'insertion' || op === 'deletion' || unordered) mutations += 1;
  ok(same(list[0].cells.filter(Boolean).map((c) => c.key), unordered ? values : want.heap), 'the run starts with the right array');

  let prev = null; let swapSteps = 0; let compareSteps = 0;
  list.forEach((s, n) => {
    states += 1;
    const at = `step ${n} (${s.title})`;
    ok(s.step === n && s.stats.totalSteps === list.length - 1 && s.phase === (n === 0 ? 'ready' : n === list.length - 1 ? 'complete' : 'running'), `${at}: numbering`);
    ok(s.kind === k && s.capacity === 15 && s.cells.length === 15, `${at}: heap type and capacity`);
    const used = s.cells.filter(Boolean).length;
    ok(s.cells.slice(0, used).every(Boolean), `${at}: elements are contiguous from index 0`);
    ok(s.sortedFrom === null ? s.size === used : s.size === s.sortedFrom && used === values.length, `${at}: size`);
    ok(s.levels === (s.size ? Math.floor(Math.log2(s.size)) + 1 : 0) && used <= s.room.cells, `${at}: levels and room`);
    const heap = s.cells.slice(0, s.size).map((c) => c.key);
    ok(same(s.broken, heap.flatMap((x, i) => (i && above[k](x, heap[(i - 1) >> 1]) ? [i] : []))), `${at}: broken places`);
    ok(new Set(s.cells.filter(Boolean).map((c) => c.id)).size === used, `${at}: every element once`);
    ok(s.pointers.every((p) => p.index >= 0 && p.index < s.size), `${at}: variables inside the heap`);
    ok(s.edges.every((i) => i > 0 && i < s.size), `${at}: highlighted lines inside the heap`);
    ok([s.line, ...s.relatedLines].every((key) => code.every((c) => c.map[key]?.length)), `${at}: line ${s.line} ${s.relatedLines} in both programs`);
    ok(![s.title, s.summary, s.explanation, ...s.facts.map((f) => `${f.label} ${f.value}`), ...s.vars.map((v) => v.value), s.output].some((t) => BAD.test(t)), `${at}: text ${s.explanation}`);
    if (s.banner?.kind === 'compare') {
      compareSteps += 1;
      const { op: sign, left, right } = s.banner;
      ok(sign === '!=' ? left.value !== right.value : sign === (left.value === right.value ? '==' : left.value > right.value ? '>' : '<'), `${at}: comparison sign`);
    }
    if (s.sortedFrom !== null) {
      const out = s.cells.slice(s.sortedFrom, used).map((c) => c.key);
      ok(same(out, variant === 'ascending' ? bySize(out) : bySize(out).reverse()), `${at}: sorted section is sorted`);
      ok(heap.every((x) => out.every((y) => !above[k](x, y))), `${at}: nothing in the heap belongs in the sorted section`);
      ok(s.cells.slice(s.sortedFrom, used).every((c) => s.status[c.id] === 'sorted'), `${at}: sorted section is marked`);
    }
    if (prev) {
      const moved = s.cells.flatMap((c, i) => (c?.id !== prev.cells[i]?.id ? [i] : []));
      const counted = s.stats.swaps - prev.stats.swaps;
      ok(s.stats.comparisons - prev.stats.comparisons === (s.banner?.kind === 'compare' ? 1 : 0), `${at}: every comparison is a step of its own`);
      if (counted) {
        swapSteps += 1;
        ok(counted === 1 && moved.length === 2 && s.cells[moved[0]].id === prev.cells[moved[1]].id && s.cells[moved[1]].id === prev.cells[moved[0]].id, `${at}: one swap exchanges two elements`);
        ok(moved.every((i) => s.status[s.cells[i].id] === 'swapping'), `${at}: swapped elements are marked`);
        ok(parentOf(moved[1]) === moved[0] || s.line === 'sort.swap', `${at}: only parent and child are swapped`);
      } else ok(moved.length === 0 || ['ins.put', 'rem.move', 'rem.size'].includes(s.line), `${at}: elements move only in a swap, insertion or deletion`);
    }
    prev = s;
  });
  const last = list.at(-1);
  ok(same(last.result.after, want.after) && same(last.result.before, unordered ? values : want.heap), `result ${last.result.after}, expected ${want.after}`);
  ok(last.output === want.output, `output ${last.output}, expected ${want.output}`);
  ok(last.stats.swaps === want.swaps && swapSteps === want.swaps, `swaps ${last.stats.swaps}, expected ${want.swaps}`);
  ok(last.stats.comparisons === want.compared && compareSteps === want.compared, `comparisons ${last.stats.comparisons}, expected ${want.compared}`);
  ok(last.outcome === want.outcome, `outcome ${last.outcome}, expected ${want.outcome}`);
  if (op === 'sorting') ok(last.size === 0, 'the active heap is empty in the end');
  else ok(valid(want.after, k) && last.broken.length === 0 && !last.building, 'the heap is valid in the end');
  if (want.list) ok(same(last.strips.at(-1).items.map((i) => i.text), want.list), 'visited values');
  if (want.way) ok(list.some((s) => s.line === 'rem.up') === (want.way === 'up' && variant === 'specific'), `way ${want.way}`);
  const loop = list.filter((s) => s.line === 'build.loop').map((s) => Number(s.vars[0].value));
  if (unordered) {
    const first = Math.floor(values.length / 2) - 1;
    ok(same(loop, first < 0 ? [-1] : Array.from({ length: first + 1 }, (_, i) => first - i)), `Build Heap visits ${loop}`);
    if (variant === 'build') ok(last.stats.comparisons <= 2 * values.length && last.stats.swaps < Math.max(values.length, 1), 'Build Heap is linear');
  }
  if (op === 'insertion' && variant !== 'build') ok(last.stats.swaps <= levelsOf(last.size) - 1 || last.size === 0, 'insertion is one path');
  return want.after;
}

/* ---------- Samples, edge cases, random runs ---------- */
const KINDS = ['max', 'min'];
Object.entries(OPERATIONS).forEach(([op, spec]) => Object.entries(spec.variants).forEach(([variant, v]) => KINDS.forEach((kind) => {
  (v.samples ?? spec.samples).forEach(([label, { values, ...params }]) => {
    where = `${op} ${variant} sample ${label}`;
    const fields = v.fields ?? spec.fields;
    ok(validateHeapInput(values, Object.fromEntries(Object.entries(params).map(([a, b]) => [a, String(b)])), fields).errors.length === 0, 'sample is valid input');
    check(op, variant, values, params, kind);
  });
  const rows = spec.complexity(variant, kind);
  ok(rows.rows.length === 4 && rows.why.every((t) => t && !BAD.test(t)), 'complexity');
  for (let r = 0; r < RUNS; r += 1) {
    const size = r < 16 ? r : rnd(0, 15);
    const wide = r % 3;
    const values = Array.from({ length: size }, () => (wide === 0 ? rnd(-999, 999) : wide === 1 ? rnd(1, 99) : rnd(-3, 3)));
    if (r % 11 === 5) values.sort((a, b) => a - b);
    if (r % 11 === 7) values.sort((a, b) => b - a);
    const any = () => (size && r % 4 ? values[rnd(0, size - 1)] : rnd(-3, 99));
    check(op, variant, values, { target: any(), value: any() }, kind);
    const auto = randomInput(op, variant);
    where = `random ${op} ${variant}`;
    ok(auto.values.length <= CAPACITY && fitInput(op, variant, auto) !== undefined, 'random input fits');
    if (r % 5 === 0) check(op, variant, auto.values, { target: 1, value: 1, ...auto.params }, kind);
  }
})));
const expectRow = (variant, kind, best, worst) => { const { rows } = OPERATIONS.searching.complexity(variant, kind); where = `complexity ${variant} ${kind}`; ok(rows[0].value === best && rows[2].value === worst, `${rows[0].value} ${rows[2].value}`); };
expectRow('maximum', 'max', 'O(1)', 'O(1)'); expectRow('minimum', 'min', 'O(1)', 'O(1)'); expectRow('maximum', 'min', 'O(n)', 'O(n)'); expectRow('minimum', 'max', 'O(n)', 'O(n)');

/* Long sequences of insertions and deletions on one heap: each result is the next input. */
KINDS.forEach((kind) => {
  for (let r = 0; r < Math.ceil(RUNS / 10); r += 1) {
    let heap = [];
    for (let n = 0; n < 40; n += 1) {
      const grow = heap.length === 0 || (heap.length < 15 && random() < (n < 20 ? 0.75 : 0.35));
      const value = grow ? rnd(-20, 20) : heap[rnd(0, heap.length - 1)];
      heap = grow ? check('insertion', 'node', heap, { value }, kind) : check('deletion', ['root', 'specific', 'last'][rnd(0, 2)], heap, { value }, kind);
    }
    while (heap.length) heap = check('deletion', 'root', heap, { value: 0 }, kind);
  }
  where = `engine ${kind}`;
  const full = new BinaryHeap(kind, Array.from({ length: 15 }, (_, i) => i));
  let threw = false;
  try { full.append(1); } catch { threw = true; }
  ok(threw && full.size === 15, 'a full heap takes no element');
});

/* Input rules */
where = 'input';
const read = (list, texts = {}, fields = []) => validateHeapInput(list, texts, fields);
ok(same(read(['5', '5', '-0', ' 7 ']).values, [5, 5, 0, 7]) && read(['5', '5']).errors.length === 0, 'equal values, zero and spaces are fine');
ok(read([]).errors.length === 0, 'empty input is fine');
ok(read(Array(16).fill('1')).errors.length === 1 && read(Array(15).fill('1')).errors.length === 0, 'capacity');
['a', '', '1.5', '1000', '-1000'].forEach((bad) => { ok(read(['1', bad]).errors.length === 1, `value "${bad}" is refused`); const r = read(['1'], { value: bad }, ['value']); ok(r.errors.length === 1 && r.invalid.value, `field "${bad}" is refused`); });
ok(fitInput('deletion', 'specific', { values: [3, 4], params: { value: 9 } }).params.value === 3 && fitInput('deletion', 'root', { values: [], params: {} }) === undefined && fitInput('sorting', 'ascending', { values: [], params: {} }) === null, 'fitting input');

console.log(`${runs} runs (${Object.entries(tally).map(([a, b]) => `${a} ${b}`).join(', ')}), ${mutations} of them change the heap; ${states} states, ${checks} checks, ${failed} failed`);
console.log(Object.entries(ways).sort().map(([a, b]) => `${a}: ${b}`).join(', '));
process.exit(failed ? 1 : 0);
