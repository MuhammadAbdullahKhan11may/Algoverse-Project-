/*
 * Logic and invariant tests for the linear queue. Run: node tests/logic.test.mjs
 * Expected results come from plain JavaScript (sort, indexOf, a plain list), never from the module.
 */
import { createKit, same, seeded, sorted } from '../../shared/testing/checkRun.mjs';
import { validateElements, validateQueueInput } from '../../shared/operations/validation.js';
import { LinearQueue } from '../linearQueue.js';
import { OPERATIONS } from '../linearQueueCatalog.js';

const t0 = Date.now();
const LEGEND = { insertion: ['new', 'inserted'], deletion: ['deleting'] };

/* FRONT to REAR in a linear queue: a straight run of slots, never past the end. */
function order({ front, rear, unusable }, capacity) {
  if (front === -1 && rear === -1) return [];
  if (!(front >= 0 && front <= rear && rear < capacity) || !same(unusable, Array.from({ length: front }, (_, i) => i))) throw new Error(`impossible ends ${front}, ${rear}`);
  return Array.from({ length: rear - front + 1 }, (_, k) => front + k);
}
const kit = createKit({ operations: OPERATIONS, order });
const { check, verify } = kit;

// First In, First Out between two neighbouring states: each queue may only lose elements at its
// front and gain them at its rear, exactly as often as the counters say. FRONT and REAR never go
// back, except to -1 when the queue becomes empty.
kit.compare = (p, s, at, ok) => {
  let removed = 0; let added = 0;
  s.queues.forEach((queue, k) => {
    const before = p.queues[k];
    const a = before.slots.filter(Boolean).map((e) => e.id); // slot order is FRONT to REAR here
    const b = queue.slots.filter(Boolean).map((e) => e.id);
    let cut = 0;
    while (cut <= a.length && !same(a.slice(cut), b.slice(0, a.length - cut))) cut += 1;
    removed += cut; added += b.length - (a.length - cut);
    if (before.front >= 0 && queue.front >= 0) ok(queue.front >= before.front && queue.rear >= before.rear, () => `${at()}: ${queue.key} moved a pointer back`);
    if (before.front === -1 && queue.front !== -1) ok(queue.front === 0, () => `${at()}: ${queue.key} did not start at 0`);
  });
  ok(removed === s.stats.dequeues - p.stats.dequeues && added === s.stats.enqueues - p.stats.enqueues, () => `${at()}: ${removed} dequeues / ${added} enqueues do not match the counters`);
};

const inversions = (a, wrong) => { let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (wrong(a[i], a[j])) c += 1; return c; };

function all(values, targets, setups, newValues = [55]) {
  const n = values.length;
  for (const { capacity, removed } of setups) {
    const params = { capacity, removed };
    const first = n ? removed : -1; // index of FRONT after the set-up
    const start = (r) => check(r.states[0].queues[0].front === first && r.states[0].queues[0].rear === (n ? removed + n - 1 : -1), `set-up [${values}] ${JSON.stringify(params)}`);

    const t = verify('traversal', 'frontToRear', values, params);
    start(t);
    check(same(t.out, values) && t.end.output.trim() === (n ? values.join(' ') : '(empty)') && (t.end.stats.visited ?? 0) === n, `traversal [${values}]`);

    for (const target of targets) {
      const s = verify('searching', 'linear', values, { ...params, target });
      const place = values.indexOf(target);
      check(s.end.result.index === (place < 0 ? -1 : first + place) && s.end.stats.comparisons === (place < 0 ? n : place + 1), `search ${target} in [${values}]: ${s.end.result.index}`);
      check(s.states.every((x) => JSON.stringify(x.queues) === JSON.stringify(s.states[0].queues)), `search ${target} in [${values}]: the queue changed`);
      check(s.end.outcome === (place < 0 ? 'not-found' : 'found'), 'search outcome');
    }

    for (const dir of ['asc', 'desc']) {
      const want = sorted(values, dir);
      const full = (n * (n - 1)) / 2;
      const inOrder = same(values, want);
      const run = Object.fromEntries(Object.keys(OPERATIONS.sorting.variants).map((v) => [v, verify('sorting', v, values, params, dir)]));
      Object.entries(run).forEach(([v, r]) => {
        check(same(r.out, want), `${v} ${dir} [${values}] gave [${r.out}]`);
        check(r.end.stats.enqueues === r.end.stats.dequeues && Math.max(...r.states.map((s) => s.queues.slice(1).reduce((k, x) => k + x.size, 0))) <= n, `${v} ${dir} [${values}]: counts or extra space`);
      });
      // Exact counts behind the complexity panel
      const { bubble, selection, insertion } = run;
      const wrong = inversions(values, (a, b) => (dir === 'asc' ? a > b : a < b));
      check(selection.end.stats.comparisons === full && (selection.end.stats.passes ?? 0) === Math.max(n - 1, 0) && selection.end.stats.dequeues === 2 * n * Math.max(n - 1, 0), `selection [${values}]: counts`);
      check((bubble.end.stats.swaps ?? 0) === wrong && bubble.end.stats.comparisons <= full && bubble.end.stats.dequeues === 2 * n * (bubble.end.stats.passes ?? 0), `bubble ${dir} [${values}]: counts`);
      check(insertion.end.stats.comparisons <= full + Math.max(n - 1, 0), `insertion ${dir} [${values}]: comparisons`);
      if (inOrder && n > 1) check(bubble.end.stats.comparisons === n - 1 && bubble.end.stats.passes === 1 && insertion.end.stats.comparisons === n - 1 && insertion.end.stats.dequeues === 2 * n, `best case ${dir} [${values}]`);
      if (n > 1 && new Set(values).size === n && same(values, sorted(values, dir === 'asc' ? 'desc' : 'asc'))) {
        check(bubble.end.stats.comparisons === full && insertion.end.stats.comparisons === 2 * (n - 1) && insertion.end.stats.dequeues === 2 * n + (n - 1) * (n + 1), `reverse order ${dir} [${values}]: ${insertion.end.stats.dequeues}`);
      }
    }

    for (const value of newValues) {
      const e = verify('insertion', 'enqueue', values, { ...params, value });
      const full = n > 0 && removed + n === capacity;
      check(same(e.out, full ? values : [...values, value]) && e.end.outcome === (full ? 'overflow' : undefined), `enqueue ${value} on [${values}] ${JSON.stringify(params)}`);
      check(e.states.filter((s) => s.pending).length === (full ? 0 : 1) && (e.end.output.startsWith('Queue Overflow') === full), 'enqueue: states or output');
      // Overflow although slots before FRONT are free, and the first element at 0
      check(e.end.queues[0].rear === (full ? capacity - 1 : n ? removed + n : 0) && e.end.queues[0].front === (n ? removed : 0), `enqueue on [${values}] ${JSON.stringify(params)}: ends`);
    }
    const d = verify('deletion', 'dequeue', values, params);
    check(same(d.out, values.slice(1)) && d.end.outcome === (n ? undefined : 'underflow') && d.end.queues[0].front === (n > 1 ? removed + 1 : -1) && same(d.end.held.map((h) => h.value), values.slice(0, 1)), `dequeue from [${values}]`);
    for (const [op, r] of [['deletion', d]]) check([...r.legend].every((x) => LEGEND[op].includes(x)), `${op}: a colour is missing in the legend`);
  }
}
const setupsFor = (n) => [{ capacity: Math.max(n, 1), removed: 0 }, { capacity: n + 3, removed: 1 }, { capacity: n + 2, removed: 2 }].filter((s) => s.capacity <= 20 && s.removed + n <= s.capacity);

// Every queue of 0 to 4 elements over {-1, 0, 2}: all orders and duplicate patterns, with and without freed slots.
let level = [[]];
for (let n = 0; n <= 4; n++) { level.forEach((a) => all(a, [-1, 0, 2, 7], setupsFor(n), [0])); level = level.flatMap((a) => [-1, 0, 2].map((v) => [...a, v])); }
// Every order of 5 different values
const permutations = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => permutations(a.filter((_, j) => j !== i)).map((p) => [x, ...p])));
permutations([1, 2, 3, 4, 5]).forEach((a) => all(a, [a[2]], [{ capacity: 5, removed: 0 }], []));
// Named cases
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];
[[-999, 999, 0], [999, -999], [5, 5, 5, 5, 5], [12, 7, 25, 7, 31], A20.slice(0, 12), A20, sorted(A20, 'asc'), sorted(A20, 'desc')]
  .forEach((a) => all(a, [a[0], a[a.length - 1], a[a.length >> 1], 1000], setupsFor(a.length), [-999, 999]));
// Random queues, seeded so a failure can be repeated
const rnd = seeded(20261224);
for (let k = 0; k < 40; k++) {
  const a = Array.from({ length: rnd(12) }, () => (k % 3 ? rnd(1999) - 999 : rnd(6) - 2));
  all(a, [a.length ? a[rnd(a.length)] : 1, rnd(100)], setupsFor(a.length).slice(k % 2), [rnd(1999) - 999]);
}

// The structure itself, against a plain list: 20,000 mixed operations.
const throws = (fn, text) => { try { fn(); return false; } catch (e) { return e.message === text; } };
let q = new LinearQueue(6); let model = []; let used = 0; let wastedOverflows = 0; let resets = 0;
for (let k = 0; k < 20000; k++) {
  if (rnd(2)) {
    const full = used === 6;
    if (full) { check(throws(() => q.enqueue({ value: k }), 'Queue Overflow'), 'overflow expected'); if (model.length < 6) wastedOverflows += 1; } else { q.enqueue({ value: k }); model.push(k); used += 1; }
  } else if (!model.length) check(throws(() => q.dequeue(), 'Queue Underflow') && throws(() => q.peek(), 'Queue Underflow') && throws(() => q.peekRear(), 'Queue Underflow'), 'underflow expected');
  else { check(q.dequeue().value === model.shift(), 'FIFO'); if (!model.length) { used = 0; resets += 1; } }
  check(same(q.elements().map((e) => e.value), model) && q.size() === model.length && q.isEmpty() === !model.length && q.isFull() === (used === 6)
    && (model.length ? q.rear === used - 1 && q.front === used - model.length && q.peek().value === model[0] && q.peekRear().value === model.at(-1) : q.front === -1 && q.rear === -1), `model step ${k}`);
}
check(wastedOverflows > 100 && resets > 100, `the random run must reach overflows with free slots (${wastedOverflows}) and resets (${resets})`);

// Input rules
const input = (entries, texts, fields = Object.keys(texts)) => validateQueueInput(entries, texts, fields);
['', ' ', 'abc', '2.5', '0', '-3', '21', '1e1'].forEach((c) => check(input([], { capacity: c }).invalid.capacity === true, `capacity "${c}" accepted`));
['', 'x', '-1', '1.5', '21'].forEach((c) => check(input([], { capacity: '5', removed: c }).invalid.removed === true, `removed "${c}" accepted`));
check(input(['1', '2', '3'], { capacity: '2' }).errors.length === 1 && input(['1', '2'], { capacity: '3', removed: '2' }).errors.length === 1 && input(['1'], { capacity: '3', removed: '2' }).errors.length === 0, 'capacity against the elements');
check(input([], { capacity: '3', removed: '4' }).errors.length === 1 && input([], { capacity: '3', removed: '3' }).errors.length === 0, 'earlier elements must have fitted too');
[['x'], [''], ['1.5'], ['1000'], ['-1000'], Array(21).fill('1')].forEach((e) => check(validateElements(e).errors.length > 0 && validateElements(e).values.length === 0, `elements ${e} accepted`));
check(validateElements([]).errors.length === 0 && Object.is(validateElements(['-0']).values[0], 0) && same(validateElements([' 7 ', '-999', '+5']).values, [7, -999, 5]), 'valid elements');
['', 'q', '3.5', '1000'].forEach((v) => { check(input(['1'], { value: v, capacity: '3' }).invalid.value === true, `value "${v}" accepted`); check(input(['1'], { target: v, capacity: '3' }).invalid.target === true, `target "${v}" accepted`); });

kit.report((Date.now() - t0) / 1000);
