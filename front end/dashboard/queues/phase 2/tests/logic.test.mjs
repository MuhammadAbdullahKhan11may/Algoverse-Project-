/*
 * Logic and invariant tests for the circular queue. Run: node tests/logic.test.mjs
 * Expected results come from plain JavaScript (sort, indexOf, a plain list), never from the module.
 */
import { createKit, same, seeded, sorted } from '../../shared/testing/checkRun.mjs';
import { validateQueueInput } from '../../shared/operations/validation.js';
import { CircularQueue } from '../circularQueue.js';
import { OPERATIONS } from '../circularQueueCatalog.js';

const t0 = Date.now();
const LEGEND = { insertion: ['new', 'inserted'], deletion: ['deleting'] };

/* Slot indexes from FRONT to REAR, one step at a time and back to 0 after the last slot. */
function order({ front, rear, unusable, ring }, N) {
  if (unusable.length || !ring) throw new Error('every free slot of a ring can be used');
  if (front === -1 && rear === -1) return [];
  if (![front, rear].every((i) => Number.isInteger(i) && i >= 0 && i < N)) throw new Error(`impossible ends ${front}, ${rear}`);
  const path = [front];
  while (path.at(-1) !== rear) path.push(path.at(-1) === N - 1 ? 0 : path.at(-1) + 1);
  return path;
}
const kit = createKit({ operations: OPERATIONS, order });
const { check, verify } = kit;
const seen = { rear: 0, front: 0, i: 0, freed: 0 };

// First In, First Out between two neighbouring states. Each queue may only lose elements at its front
// and gain them at its rear, as often as the counters say; every such move takes the pointer exactly
// one slot further around the ring, and the arrow lights up exactly when that is the last slot -> 0.
kit.compare = (p, s, at, ok) => {
  let removed = 0; let added = 0;
  const N = s.capacity;
  const ids = (queue) => order(queue, N).map((i) => queue.slots[i]?.id).filter(Boolean);
  s.queues.forEach((queue, k) => {
    const before = p.queues[k];
    const a = ids(before); const b = ids(queue);
    let cut = 0;
    while (cut <= a.length && !same(a.slice(cut), b.slice(0, a.length - cut))) cut += 1;
    const plus = b.length - (a.length - cut);
    removed += cut; added += plus;
    if (before.front >= 0 && queue.front >= 0) {
      ok(queue.front === (before.front + cut) % N, () => `${at()}: FRONT of ${queue.key} went ${before.front} -> ${queue.front} after ${cut} dequeues`);
      const moved = (queue.rear - before.rear + N) % N;
      ok(p.pending ? moved === 0 : moved === (s.pending && k === 0 ? 1 : plus), () => `${at()}: REAR of ${queue.key} went ${before.rear} -> ${queue.rear}`);
    }
    if (before.front === -1 && queue.front !== -1) ok(queue.front === 0, () => `${at()}: ${queue.key} did not start at 0`);
    const open = before.front >= 0 && queue.front >= 0;
    const want = open && before.rear === N - 1 && queue.rear === 0 && N > 1 ? 'rear' : open && before.front === N - 1 && queue.front === 0 && N > 1 ? 'front' : null;
    ok(queue.wrapped === want, () => `${at()}: ${queue.key} shows the wrap ${queue.wrapped}, not ${want}`);
    if (want) seen[want] += 1;
  });
  ok(removed === s.stats.dequeues - p.stats.dequeues && added === s.stats.enqueues - p.stats.enqueues, () => `${at()}: ${removed} dequeues / ${added} enqueues do not match the counters`);
  const i = (state) => state.vars.find((v) => v.label === 'i')?.value;
  if (s.line === 'move') {
    ok(i(s) === (i(p) + 1) % N && (s.wrap === 'i') === (i(p) === N - 1) && s.explanation.includes('wraps around') === (s.wrap === 'i'), () => `${at()}: i went ${i(p)} -> ${i(s)}, wrap ${s.wrap}`);
    if (s.wrap) seen.i += 1;
  } else ok(!s.wrap, () => `${at()}: wrap without a move`);
  if (s.freed !== undefined) { seen.freed += 1; ok(s.queues[0].slots[s.freed] === null, () => `${at()}: slot ${s.freed} is not free`); }
};

function all(values, targets, setups, newValues = [55]) {
  const n = values.length;
  for (const { capacity: N, removed } of setups) {
    const params = { capacity: N, removed };
    const place = (k) => (removed + k) % N; // slot of the k-th element after the set-up
    const start = (r) => {
      const [queue] = r.states[0].queues;
      check(queue.front === (n ? removed : -1) && queue.rear === (n ? place(n - 1) : -1) && values.every((v, k) => queue.slots[place(k)]?.value === v), `set-up [${values}] ${JSON.stringify(params)}`);
    };

    const t = verify('traversal', 'frontToRear', values, params);
    start(t);
    check(same(t.out, values) && t.end.output.trim() === (n ? values.join(' ') : '(empty)') && (t.end.stats.visited ?? 0) === n, `traversal [${values}]`);
    check(same(t.states.filter((s) => s.line === 'visit').map((s) => s.vars.find((v) => v.label === 'i').value), values.map((_, k) => place(k))), `traversal [${values}] ${JSON.stringify(params)}: slots visited`);

    for (const target of targets) {
      const s = verify('searching', 'linear', values, { ...params, target });
      const k = values.indexOf(target);
      check(s.end.result.index === (k < 0 ? -1 : place(k)) && s.end.stats.comparisons === (k < 0 ? n : k + 1) || (!n && s.end.result.index === -1), `search ${target} in [${values}] ${JSON.stringify(params)}: ${s.end.result.index}`);
      check(s.states.every((x) => same([x.queues[0].front, x.queues[0].rear], [s.states[0].queues[0].front, s.states[0].queues[0].rear]) && JSON.stringify(x.queues[0].slots) === JSON.stringify(s.states[0].queues[0].slots)), `search ${target} in [${values}]: the queue changed`);
      check(s.end.outcome === (k < 0 ? 'not-found' : 'found'), 'search outcome');
    }

    for (const dir of ['asc', 'desc']) {
      const want = sorted(values, dir);
      const pairs = (n * (n - 1)) / 2;
      const run = Object.fromEntries(Object.keys(OPERATIONS.sorting.variants).map((v) => [v, verify('sorting', v, values, params, dir)]));
      Object.entries(run).forEach(([v, r]) => {
        check(same(r.out, want), `${v} ${dir} [${values}] gave [${r.out}]`);
        check(r.end.stats.enqueues === r.end.stats.dequeues && Math.max(...r.states.map((s) => s.queues.slice(1).reduce((k, x) => k + x.size, 0))) <= n, `${v} ${dir} [${values}]: counts or extra space`);
      });
      const { bubble, selection, insertion } = run;
      check(selection.end.stats.comparisons === pairs && bubble.end.stats.comparisons <= pairs && insertion.end.stats.comparisons <= pairs + Math.max(n - 1, 0), `${dir} [${values}]: comparisons`);
      if (same(values, want) && n > 1) check(bubble.end.stats.comparisons === n - 1 && bubble.end.stats.passes === 1 && insertion.end.stats.comparisons === n - 1 && insertion.end.stats.dequeues === 2 * n, `best case ${dir} [${values}]`);
    }

    for (const value of newValues) {
      const e = verify('insertion', 'enqueue', values, { ...params, value });
      const full = n === N;
      check(same(e.out, full ? values : [...values, value]) && e.end.outcome === (full ? 'overflow' : undefined), `enqueue ${value} on [${values}] ${JSON.stringify(params)}`);
      check(e.states.filter((s) => s.pending).length === (full ? 0 : 1) && e.end.output.startsWith('Queue Overflow') === full, 'enqueue: states or output');
      check(e.end.queues[0].front === (n ? removed : 0) && e.end.queues[0].rear === (full ? place(n - 1) : n ? place(n) : 0), `enqueue on [${values}] ${JSON.stringify(params)}: ends`);
      check([...e.legend].every((x) => LEGEND.insertion.includes(x)), 'enqueue: a colour is missing in the legend');
    }
    const d = verify('deletion', 'dequeue', values, params);
    check(same(d.out, values.slice(1)) && d.end.outcome === (n ? undefined : 'underflow') && d.end.queues[0].front === (n > 1 ? place(1) : -1) && same(d.end.held.map((h) => h.value), values.slice(0, 1)) && d.end.freed === (n ? removed : undefined), `dequeue from [${values}] ${JSON.stringify(params)}`);
    check([...d.legend].every((x) => LEGEND.deletion.includes(x)), 'dequeue: a colour is missing in the legend');
  }
}
// FRONT at every index, in a full ring and in one with free slots.
const every = (n) => [Math.max(n, 1), n + 2].flatMap((capacity) => Array.from({ length: capacity }, (_, removed) => ({ capacity, removed })));
// FRONT at the start, in the middle and in the last slot.
const some = (n) => [Math.max(n, 1), Math.min(n + 3, 20)].flatMap((capacity) => [...new Set([0, capacity >> 1, capacity - 1])].map((removed) => ({ capacity, removed })));

let level = [[]];
for (let n = 0; n <= 4; n++) { level.forEach((a) => all(a, [-1, 0, 2, 7], n < 4 ? every(n) : some(n), [0])); level = level.flatMap((a) => [-1, 0, 2].map((v) => [...a, v])); }
const permutations = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => permutations(a.filter((_, j) => j !== i)).map((p) => [x, ...p])));
permutations([1, 2, 3, 4, 5]).forEach((a) => all(a, [a[2]], [{ capacity: 5, removed: 3 }], []));
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];
[[-999, 999, 0], [5, 5, 5, 5, 5], [12, 7, 25, 7, 31], A20.slice(0, 12), A20, sorted(A20, 'desc')]
  .forEach((a) => all(a, [a[0], a[a.length - 1], a[a.length >> 1], 1000], some(a.length), [-999, 999]));
const rnd = seeded(20261225);
for (let k = 0; k < 40; k++) {
  const a = Array.from({ length: rnd(12) }, () => (k % 3 ? rnd(1999) - 999 : rnd(6) - 2));
  const capacity = Math.max(a.length + rnd(4), 1);
  all(a, [a.length ? a[rnd(a.length)] : 1, rnd(100)], [{ capacity, removed: rnd(capacity) }], [rnd(1999) - 999]);
}
check(Object.values(seen).every((c) => c > 100), `wraps of rear, front and i and freed slots must all occur: ${JSON.stringify(seen)}`);

// The structure itself against a plain list: 20,000 mixed operations for each capacity.
const throws = (fn, text) => { try { fn(); return false; } catch (e) { return e.message === text; } };
for (const N of [1, 2, 3, 6, 20]) {
  const q = new CircularQueue(N); const model = []; const count = { rear: 0, front: 0, over: 0, under: 0, resets: 0 };
  let start = 0; // slot of model[0]
  let grow = true;
  for (let k = 0; k < 20000; k++) {
    if (k % 40 === 0) grow = !grow; // long phases, so large rings also become full and empty
    if (rnd(10) < (grow ? 7 : 3)) {
      if (model.length === N) { check(throws(() => q.enqueue({ value: k }), 'Queue Overflow'), 'overflow expected'); count.over += 1; } else {
        const r = q.rear; q.enqueue({ value: k }); model.push(k); if (r === N - 1 && N > 1) count.rear += 1;
      }
    } else if (!model.length) { check(['dequeue', 'peek', 'peekRear'].every((f) => throws(() => q[f](), 'Queue Underflow')), 'underflow expected'); count.under += 1; } else {
      check(q.dequeue().value === model.shift(), `N ${N}: FIFO`);
      if (model.length) { start += 1; if (start === N) { start = 0; count.front += 1; } } else { start = 0; count.resets += 1; }
    }
    const ends = model.length ? q.front === start && q.rear === (start + model.length - 1) % N && q.peek().value === model[0] && q.peekRear().value === model.at(-1) : q.front === -1 && q.rear === -1;
    check(ends && same(q.elements().map((e) => e.value), model) && q.size() === model.length && q.isEmpty() === !model.length && q.isFull() === (model.length === N), `N ${N}, model step ${k}`);
  }
  check(count.over > 100 && count.under > 50 && count.resets > 50 && (N === 1 || (count.rear > 50 && count.front > 50)), `N ${N}: the random run must reach every case ${JSON.stringify(count)}`);
}
// Fill, dequeue several, enqueue new ones: exactly the freed slots are used, and nothing else moves.
for (let N = 2; N <= 20; N++) for (let out = 1; out < N; out++) {
  const q = new CircularQueue(N);
  for (let k = 0; k < N; k++) q.enqueue({ value: k });
  for (let k = 0; k < out; k++) q.dequeue();
  for (let k = 0; k < out; k++) q.enqueue({ value: 100 + k });
  check(q.isFull() && q.front === out && q.rear === out - 1 && same(q.arr.map((e) => e.value), Array.from({ length: N }, (_, i) => (i < out ? 100 + i : i))) && throws(() => q.enqueue({ value: 0 }), 'Queue Overflow'), `reuse N ${N}, ${out} freed`);
}

// Input rules: elements must fit, and FRONT must begin inside the array. Wrapping is allowed.
const input = (entries, texts) => validateQueueInput(entries, texts, Object.keys(texts), { reuse: true });
check(input(['1', '2'], { capacity: '2', removed: '1' }).errors.length === 0 && input(['1'], { capacity: '1', removed: '0' }).errors.length === 0, 'a queue that wraps was refused');
check(input(['1', '2', '3'], { capacity: '2', removed: '0' }).invalid.capacity === true && input(['1', '2', '3'], { capacity: '2', removed: '1' }).invalid.capacity === true, 'too many elements accepted');
['3', '20'].forEach((r) => check(input(['1'], { capacity: '3', removed: r }).invalid.removed === true, `FRONT at ${r} of 3 accepted`));
['', 'x', '-1', '1.5', '21'].forEach((c) => check(input([], { capacity: '5', removed: c }).invalid.removed === true, `removed "${c}" accepted`));
['', 'abc', '0', '-3', '21'].forEach((c) => check(input([], { capacity: c, removed: '0' }).invalid.capacity === true, `capacity "${c}" accepted`));

kit.report((Date.now() - t0) / 1000);
