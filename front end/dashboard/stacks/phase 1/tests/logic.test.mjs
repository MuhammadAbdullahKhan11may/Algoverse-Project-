/*
 * Logic and invariant tests for the array-based stack. Run: node tests/logic.test.mjs
 * Expected results come from plain JavaScript (sort, lastIndexOf), never from the module.
 */
import { ArrayStack } from '../stackArray.js';
import { OPERATIONS } from '../stackCatalog.js';
import { METRICS, layoutStack } from '../visualization/layout.js';
import { validateCapacity, validateElements, validateStackInput } from '../operations/validation.js';

let checks = 0; let failed = 0; let runs = 0; let stateCount = 0;
const failures = [];
const check = (ok, message) => {
  checks += 1;
  if (!ok) { failed += 1; if (failures.length < 20) failures.push(typeof message === 'function' ? message() : message); }
};
const same = (a, b) => a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
const sorted = (a, order) => [...a].sort((x, y) => (order === 'asc' ? x - y : y - x));
const real = (s) => (s ? s.items.filter(Boolean) : []);
const prefix = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i].id === b[i].id) i += 1; return i; };

/* Checks every state of one run and returns the last one. */
function verify(op, variant, values, params, order = 'asc') {
  runs += 1;
  const spec = OPERATIONS[op];
  const tag = `${op}/${variant}/${order} [${values}] ${JSON.stringify(params)}`;
  const states = spec.states(variant, values, params, order);
  const code = { cpp: spec.code('cpp', variant, values, params, order), python: spec.code('python', variant, values, params, order) };
  const ids = values.map((_, i) => `e${i}`);
  const last = states.length - 1;
  stateCount += states.length;
  check(states[0].phase === 'ready' && states[last].phase === 'complete' && states.slice(1, last).every((s) => s.phase === 'running'), `${tag}: phases`);

  states.forEach((s, i) => {
    const at = () => `${tag} step ${i} (${s.line})`;
    check(s.step === i && s.stats.totalSteps === last, () => `${at()}: numbering`);
    // Array and top agree; a slot without a value exists only during a push that is marked pending.
    for (const st of [s.main, s.aux]) {
      if (!st) continue;
      check(st.top === st.items.length - 1 && st.top >= -1 && st.top < s.capacity, () => `${at()}: top ${st.top}, ${st.items.length} items`);
      const holes = st.items.filter((x) => !x).length;
      check(holes === (s.pending && st === s.main ? 1 : 0) && (!holes || !st.items[st.top]), () => `${at()}: unmarked hole`);
    }
    // No element is lost, duplicated or changed.
    const all = [...real(s.main), ...real(s.aux), ...s.held];
    const expected = [...ids, ...(s.held.some((h) => h.id === 'new') || real(s.main).some((e) => e.id === 'new') ? ['new'] : [])];
    check(same(all.map((e) => e.id).sort(), [...expected].sort()), () => `${at()}: elements ${all.map((e) => e.id)}`);
    check(all.every((e) => e.value === (e.id === 'new' ? params.value : values[Number(e.id.slice(1))])), () => `${at()}: a value changed`);
    // Last In, First Out: the change since the previous state is exactly the pops and pushes counted.
    if (i) {
      const p = states[i - 1];
      let pops = 0; let pushes = 0;
      for (const k of ['main', 'aux']) {
        const a = real(p[k]); const b = real(s[k]); const c = prefix(a, b);
        pops += a.length - c; pushes += b.length - c;
      }
      check(pops === s.stats.pops - p.stats.pops && pushes === s.stats.pushes - p.stats.pushes, () => `${at()}: ${pops} pops / ${pushes} pushes do not match the counters`);
      check(s.output.startsWith(p.output) || p.output === '', () => `${at()}: output went back`);
    }
    // The step points at real code lines in both languages.
    for (const lang of ['cpp', 'python']) {
      for (const key of [s.line, ...s.relatedLines]) check(code[lang].map[key]?.length > 0, () => `${at()}: no ${lang} line for "${key}"`);
    }
    check(Boolean(s.title && s.explanation && s.summary && s.facts?.length) && !/undefined|NaN|null/.test(JSON.stringify([s.title, s.explanation, s.summary, s.facts, s.vars, s.watch, s.banner ?? '', s.output])), () => `${at()}: text ${JSON.stringify([s.title, s.explanation, s.facts, s.vars, s.watch])}`);
    if (s.banner?.kind === 'compare') {
      const { left, right, op: sym } = s.banner;
      const truth = { '==': left.value === right.value, '≠': left.value !== right.value, '<': left.value < right.value, '>': left.value > right.value, '≤': left.value <= right.value, '≥': left.value >= right.value }[sym];
      check(truth, () => `${at()}: banner says ${left.value} ${sym} ${right.value}`);
    }
    // The diagram puts each element in the slot of its index and TOP beside the top slot.
    for (const m of Object.values(METRICS)) {
      const l = layoutStack(s, m);
      check(l.elements.length === all.length && new Set(l.elements.map((e) => `${e.x},${e.y}`)).size === all.length, () => `${at()}: overlapping elements`);
      check(l.elements.every((e) => e.x >= 0 && e.x + l.slotW <= l.width && e.y >= 0 && e.y + l.slotH <= l.height), () => `${at()}: element outside the diagram`);
      for (const t of l.towers) {
        check(t.slots[0].y + l.slotH === t.y + t.h && t.slots.at(-1).y === t.y && t.slots.length === s.capacity, () => `${at()}: ${t.key} slots do not fill the container`);
        const inTower = l.elements.filter((e) => e.where === t.key);
        check(same(inTower.map((e) => e.id), real(s[t.key]).map((e) => e.id)) && inTower.every((e) => e.x === t.x && e.y === t.slots[e.index].y), () => `${at()}: ${t.key} drawn wrong`);
        if (s[t.key]) check(t.chip.value === s[t.key].top && (t.chip.value < 0 ? t.chip.y > t.y + t.h : Math.abs(t.chip.y - t.slots[t.chip.value].y - l.slotH / 2) < 0.01), () => `${at()}: TOP drawn wrong`);
      }
    }
  });

  const end = states[last];
  check(real(end.main).length === end.main.items.length && !end.pending && end.held.every(() => op === 'deletion'), `${tag}: unfinished at the end`);
  check(!end.aux || end.aux.top === -1, `${tag}: aux not empty at the end`);
  check(same(end.result.values, end.main.items.map((e) => e.value)), `${tag}: result is not the final stack`);
  return { end, states, out: end.main.items.map((e) => e.value) };
}

const caps = (n) => [...new Set([Math.max(n, 1), Math.min(Math.max(n, 1) + 3, 20)])];
const inversions = (a, wrong) => { let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (wrong(a[i], a[j])) c += 1; return c; };

function all(values, targets, pushValues = [55]) {
  const n = values.length;
  for (const capacity of caps(n)) {
    const t = verify('traversal', 'topDown', values, { capacity });
    check(same(t.out, values) && t.end.output.trim() === [...values].reverse().join(' ') && (t.end.stats.visited ?? 0) === n, `traversal [${values}]`);

    for (const target of targets) {
      const s = verify('searching', 'linear', values, { capacity, target });
      const at = values.lastIndexOf(target);
      check(s.end.result.found === (at < 0 ? -1 : n - 1 - at), `search ${target} in [${values}]: ${s.end.result.found}`);
      check(same(s.out, values) && same(s.end.main.items.map((e) => e.id), values.map((_, i) => `e${i}`)), `search ${target} in [${values}]: not restored`);
      check(s.end.stats.comparisons === (at < 0 ? n : n - at) && s.end.stats.pops === s.end.stats.pushes && s.end.stats.pops === 2 * (at < 0 ? n : n - 1 - at), `search ${target} in [${values}]: counts`);
    }

    for (const order of ['asc', 'desc']) {
      const want = sorted(values, order);
      const full = (n * (n - 1)) / 2;
      const inOrder = same(values, want);
      const run = Object.fromEntries(Object.keys(OPERATIONS.sorting.variants).map((v) => [v, verify('sorting', v, values, { capacity }, order)]));
      Object.entries(run).forEach(([v, r]) => {
        check(same(r.out, want), `${v} ${order} [${values}] gave [${r.out}]`);
        check(r.end.stats.comparisons <= full && r.end.stats.pops === r.end.stats.pushes, `${v} ${order} [${values}]: counts`);
        check(Math.max(...r.states.map((s) => s.aux?.items.length ?? 0)) <= n, `${v}: aux larger than n`);
      });
      // Exact counts behind the complexity panel
      check(run.selection.end.stats.comparisons === full, `selection [${values}]: comparisons`);
      check(run.bubble.end.stats.swaps === undefined ? inOrder || n < 2 : run.bubble.end.stats.swaps === inversions(values, (a, b) => (order === 'asc' ? a > b : a < b)), `bubble ${order} [${values}]: swaps ${run.bubble.end.stats.swaps}`);
      if (inOrder && n > 1) check(run.bubble.end.stats.comparisons === n - 1 && run.bubble.end.stats.passes === 1 && run.insertion.end.stats.comparisons === n - 1 && run.insertion.end.stats.pops === 2 * n, `best case ${order} [${values}]`);
      if (new Set(values).size === n && same(values, sorted(values, order === 'asc' ? 'desc' : 'asc'))) check(run.bubble.end.stats.comparisons === full && run.insertion.end.stats.comparisons === full, `worst case ${order} [${values}]`);
    }

    for (const value of pushValues) {
      const p = verify('insertion', 'push', values, { capacity, value });
      const full = n === capacity;
      check(same(p.out, full ? values : [...values, value]) && p.end.outcome === (full ? 'overflow' : undefined), `push ${value} on [${values}]/${capacity}`);
      check(p.states.filter((s) => s.pending).length === (full ? 0 : 1), `push: pending states`);
      check(/^(Pushed|Stack Overflow)/.test(p.end.output) && p.end.output.startsWith('Stack') === full, 'push output');
    }
    const q = verify('deletion', 'pop', values, { capacity });
    check(same(q.out, values.slice(0, -1)) && q.end.outcome === (n ? undefined : 'underflow') && same(q.end.held.map((h) => h.value), values.slice(-1)), `pop from [${values}]`);
  }
}

const t0 = Date.now();
// Every stack of 0 to 4 elements over {-1, 0, 2}: covers all orders and duplicate patterns.
let level = [[]];
for (let n = 0; n <= 4; n++) { level.forEach((a) => all(a, [-1, 0, 2, 7], [0])); level = level.flatMap((a) => [-1, 0, 2].map((v) => [...a, v])); }
// Named cases
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];
[[-999, 999, 0], [999, -999], [5, 5, 5, 5, 5], [1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1], [12, 7, 25, 7, 31], A20, sorted(A20, 'asc'), sorted(A20, 'desc')]
  .forEach((a) => all(a, [a[0], a[a.length - 1], a[a.length >> 1], 1000], [-999, 999]));
// Random stacks, seeded so a failure can be repeated
let seed = 20261224;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const RANDOM = 60;
for (let k = 0; k < RANDOM; k++) {
  const a = Array.from({ length: rnd(14) }, () => (k % 3 ? rnd(1999) - 999 : rnd(6) - 2));
  all(a, [a.length ? a[rnd(a.length)] : 1, rnd(100)], [rnd(1999) - 999]);
}

// The structure itself
const s = new ArrayStack(2);
const throws = (fn, text) => { try { fn(); return false; } catch (e) { return e.message === text; } };
check(s.top === -1 && s.isEmpty() && throws(() => s.pop(), 'Stack Underflow') && throws(() => s.peek(), 'Stack Underflow'), 'empty stack');
s.push({ value: 1 }); check(s.top === 0 && !s.isFull(), 'first push: top = 0');
s.push({ value: 2 }); check(s.top === 1 && s.isFull() && throws(() => s.push({ value: 3 }), 'Stack Overflow') && s.top === 1, 'full stack');
check(s.pop().value === 2 && s.top === 0 && s.pop().value === 1 && s.top === -1, 'LIFO');

// Input rules
const bad = (r) => r.error !== null;
['', ' ', 'abc', '2.5', '0', '-3', '21', '1e1'].forEach((c) => check(bad(validateCapacity(c, 0)), `capacity "${c}" accepted`));
check(bad(validateCapacity('4', 5)) && !bad(validateCapacity('5', 5)) && validateCapacity('+7', 2).value === 7, 'capacity against the elements');
[['x'], [''], ['1.5'], ['1000'], ['-1000'], Array(21).fill('1')].forEach((e) => check(validateElements(e).errors.length > 0 && validateElements(e).values.length === 0, `elements ${e} accepted`));
check(validateElements([]).errors.length === 0 && Object.is(validateElements(['-0']).values[0], 0) && same(validateElements([' 7 ', '-999', '+5']).values, [7, -999, 5]), 'valid elements');
['', 'q', '3.5', '1000'].forEach((v) => check(validateStackInput(['1'], { value: v, capacity: '3' }, ['value', 'capacity']).invalid.value === true, `value "${v}" accepted`));

failures.forEach((f) => console.log(`FAIL ${f}`));
console.log(`${runs} runs, ${stateCount} states, ${checks} checks: ${checks - failed} passed, ${failed} failed, 0 skipped (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(failed ? 1 : 0);
