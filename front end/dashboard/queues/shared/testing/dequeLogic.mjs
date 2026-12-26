/*
 * Logic and invariant tests for a deque in a ring; Phase 4 and Phase 5 call it from tests/logic.test.mjs.
 * Expected results come from plain JavaScript (sort, indexOf, a plain list), never from the module.
 *
 * OPERATIONS  the catalog of the type
 * Deque       its class
 * extra       (kit) => void: checks of one type, before the report. perState(queue, order) runs on every state.
 */
import { createKit, same, seeded, sorted } from './checkRun.mjs';
import { validateQueueInput } from '../operations/validation.js';
import { inOrder, layoutQueues, METRICS } from '../visualization/layout.js';

export function dequeLogic({ OPERATIONS, Deque, perState, extra }) {
  const t0 = Date.now();
  const LEGEND = { insertion: ['new', 'inserted'], deletion: ['deleting'] };

  /* Slot indexes from FRONT to REAR, one step at a time and back to 0 after the last slot. */
  function order({ front, rear, unusable, ring, bothEnds }, N) {
    if (unusable.length || !ring || !bothEnds) throw new Error('every free slot of a deque can be used');
    if (front === -1 && rear === -1) return [];
    if (![front, rear].every((i) => Number.isInteger(i) && i >= 0 && i < N)) throw new Error(`impossible ends ${front}, ${rear}`);
    const path = [front];
    while (path.at(-1) !== rear) path.push(path.at(-1) === N - 1 ? 0 : path.at(-1) + 1);
    return path;
  }
  const kit = createKit({ operations: OPERATIONS, order });
  const { check, verify } = kit;
  const seen = { rear: 0, front: 0, 'rear-back': 0, 'front-back': 0, i: 0, freed: 0 };

  /* What one insertion or deletion does to a list and its two pointers, written as cases instead of modulo. */
  const next = (i, N) => (i === N - 1 ? 0 : i + 1);
  const previous = (i, N) => (i === 0 ? N - 1 : i - 1);
  function apply(op, { list, front, rear }, x, N) {
    const ends = { front, rear };
    let out = list; let wrap = null;
    if (op === 'insertFront') { out = [x, ...list]; ends.front = previous(front, N); if (front === 0) wrap = 'front-back'; }
    if (op === 'insertRear') { out = [...list, x]; ends.rear = next(rear, N); if (rear === N - 1) wrap = 'rear'; }
    if (op === 'deleteFront') { out = list.slice(1); ends.front = next(front, N); if (front === N - 1) wrap = 'front'; }
    if (op === 'deleteRear') { out = list.slice(0, -1); ends.rear = previous(rear, N); if (rear === 0) wrap = 'rear-back'; }
    if (!list.length) return { list: out, front: 0, rear: 0, wrap: null };
    if (!out.length) return { list: out, front: -1, rear: -1, wrap: null };
    return { list: out, ...ends, wrap };
  }

  // Between two neighbouring states every deque changes by at most one element, at the end the operation
  // uses; its pointers move exactly one slot, and the arrow lights up exactly when one goes around the ring.
  kit.compare = (p, s, at, ok) => {
    const N = s.capacity;
    const ids = (queue) => order(queue, N).map((i) => queue.slots[i]?.id ?? 'open');
    let grown = 0; let shrunk = 0;
    s.queues.forEach((queue, k) => {
      const before = p.queues[k];
      const a = ids(before); const b = ids(queue);
      const d = b.length - a.length;
      if (d === 0) {
        const filled = a.map((id) => (id === 'open' && !s.pending ? 'new' : id));
        ok(same(filled, b) && queue.front === before.front && queue.rear === before.rear && queue.wrapped === null, () => `${at()}: ${queue.key} changed without an operation`);
        return;
      }
      if (d > 0) grown += d; else shrunk -= d;
      const op = s.operation === 'sorting' ? (d > 0 ? 'insertRear' : 'deleteFront') : s.variant;
      const want = apply(op, { list: a, front: before.front, rear: before.rear }, op === 'insertRear' ? b.at(-1) : b[0], N);
      ok(Math.abs(d) === 1 && op.startsWith(d > 0 ? 'insert' : 'delete') && same(want.list, b), () => `${at()}: ${queue.key} [${a}] -> [${b}] is not ${op}`);
      ok(queue.front === want.front && queue.rear === want.rear, () => `${at()}: ends of ${queue.key} are ${queue.front}, ${queue.rear}, not ${want.front}, ${want.rear}`);
      ok(queue.wrapped === want.wrap, () => `${at()}: ${queue.key} shows the wrap ${queue.wrapped}, not ${want.wrap}`);
      if (want.wrap) seen[want.wrap] += 1;
    });
    if (s.operation === 'sorting') ok(grown === s.stats.enqueues - p.stats.enqueues && shrunk === s.stats.dequeues - p.stats.dequeues, () => `${at()}: moves do not match the counters`);
    const label = (state, name) => state.vars.find((v) => v.label === name)?.value;
    if (s.line === 'move') {
      const [i, j] = [label(p, 'i'), label(s, 'i')];
      ok(j === next(i, N) && (s.wrap === 'i') === (i === N - 1) && s.explanation.includes('wraps around') === (s.wrap === 'i'), () => `${at()}: i went ${i} -> ${j}, wrap ${s.wrap}`);
      if (s.wrap) seen.i += 1;
    } else ok(!s.wrap, () => `${at()}: wrap without a move`);
    if (s.freed !== undefined) { seen.freed += 1; ok(s.queues[0].slots[s.freed] === null, () => `${at()}: slot ${s.freed} is not free`); }
    if (['insertion', 'deletion'].includes(s.operation)) {
      const end = s.variant.endsWith('Front') ? 'front' : 'rear';
      ok(s.activeEnd === end && label(s, 'count') === s.queues[0].size, () => `${at()}: active end ${s.activeEnd}, count ${label(s, 'count')}`);
      const [block] = layoutQueues(s, 480, METRICS.regular).blocks;
      const open = block.slots.filter((x) => x.pending).map((x) => x.i);
      ok(block.activeEnd === end && same(open, s.pending ? [s.queues[0][end]] : []), () => `${at()}: open slot drawn at ${open}`);
    }
    if (perState) s.queues.forEach((queue) => ok(perState(queue, order(queue, N), N), () => `${at()}: ${queue.key}: check of this type`));
    // The line under the diagram shows the elements from FRONT to REAR.
    ok(same(inOrder(s.queues[0]).map((el) => el?.id ?? 'open'), ids(s.queues[0])), () => `${at()}: order line`);
  };

  function all(values, targets, setups, newValues = [55]) {
    const n = values.length;
    for (const { capacity: N, removed } of setups) {
      const params = { capacity: N, removed };
      const place = (k) => (removed + k) % N; // slot of the k-th element after the set-up
      const name = `[${values}] ${JSON.stringify(params)}`;

      const t = verify('traversal', 'frontToRear', values, params);
      const [queue] = t.states[0].queues;
      check(queue.front === (n ? removed : -1) && queue.rear === (n ? place(n - 1) : -1) && values.every((v, k) => queue.slots[place(k)]?.value === v), `set-up ${name}`);
      check(same(t.out, values) && t.end.output.trim() === (n ? values.join(' ') : '(empty)') && (t.end.stats.visited ?? 0) === n, `traversal ${name}`);
      check(same(t.states.filter((s) => s.line === 'visit').map((s) => s.vars.find((v) => v.label === 'i').value), values.map((_, k) => place(k))), `traversal ${name}: slots visited`);

      for (const target of targets) {
        const s = verify('searching', 'linear', values, { ...params, target });
        const k = values.indexOf(target);
        check(s.end.result.index === (k < 0 ? -1 : place(k)) && s.end.stats.comparisons === (k < 0 ? n : k + 1), `search ${target} in ${name}: ${s.end.result.index}`);
        check(s.states.every((x) => JSON.stringify(x.queues[0]) === JSON.stringify(s.states[0].queues[0])), `search ${target} in ${name}: the deque changed`);
        check(s.end.outcome === (k < 0 ? 'not-found' : 'found'), 'search outcome');
      }

      for (const dir of ['asc', 'desc']) {
        const want = sorted(values, dir);
        const pairs = (n * (n - 1)) / 2;
        const run = Object.fromEntries(Object.keys(OPERATIONS.sorting.variants).map((v) => [v, verify('sorting', v, values, params, dir)]));
        Object.entries(run).forEach(([v, r]) => {
          check(same(r.out, want), `${v} ${dir} ${name} gave [${r.out}]`);
          check(r.end.stats.enqueues === r.end.stats.dequeues && Math.max(...r.states.map((s) => s.queues.slice(1).reduce((k, x) => k + x.size, 0))) <= n, `${v} ${dir} ${name}: counts or extra space`);
        });
        const { bubble, selection, insertion } = run;
        check(selection.end.stats.comparisons === pairs && bubble.end.stats.comparisons <= pairs && insertion.end.stats.comparisons <= pairs + Math.max(n - 1, 0), `${dir} ${name}: comparisons`);
        if (same(values, want) && n > 1) check(bubble.end.stats.comparisons === n - 1 && bubble.end.stats.passes === 1 && insertion.end.stats.comparisons === n - 1 && insertion.end.stats.dequeues === 2 * n, `best case ${dir} ${name}`);
      }

      // Both ends: the result, the ends, the number of steps (the same for every size: O(1)) and the freed slot.
      const start = { list: values, front: queue.front, rear: queue.rear };
      const full = n === N;
      for (const value of newValues) for (const v of ['insertFront', 'insertRear']) {
        const e = verify('insertion', v, values, { ...params, value });
        const want = full ? start : apply(v, start, value, N);
        const [q] = e.end.queues;
        check(same(e.out, want.list) && q.front === want.front && q.rear === want.rear && e.end.outcome === (full ? 'overflow' : v), `${v} ${value} on ${name} gave [${e.out}], ends ${q.front}, ${q.rear}`);
        check(e.states.filter((s) => s.pending).length === (full ? 0 : 1) && e.states.length === (full ? 5 : 7) && e.end.output.startsWith('Deque Overflow') === full, `${v} on ${name}: states or output`);
        check([...e.legend].every((x) => LEGEND.insertion.includes(x)), `${v}: a colour is missing in the legend`);
      }
      for (const v of ['deleteFront', 'deleteRear']) {
        const d = verify('deletion', v, values, params);
        const want = n ? apply(v, start, null, N) : start;
        const [q] = d.end.queues;
        const gone = v === 'deleteFront' ? 0 : n - 1;
        check(same(d.out, want.list) && q.front === want.front && q.rear === want.rear && d.end.outcome === (n ? v : 'underflow'), `${v} from ${name} gave [${d.out}], ends ${q.front}, ${q.rear}`);
        check(same(d.end.held.map((h) => h.value), n ? [values[gone]] : []) && d.end.freed === (n ? place(gone) : undefined) && d.states.length === (n ? 6 : 4) && d.end.output.startsWith('Deque Underflow') === !n, `${v} from ${name}: removed value, freed slot or states`);
        check([...d.legend].every((x) => LEGEND.deletion.includes(x)), `${v}: a colour is missing in the legend`);
      }
    }
  }
  // FRONT at every index, in a full ring and in one with free slots.
  const every = (n) => [Math.max(n, 1), n + 2].flatMap((capacity) => Array.from({ length: capacity }, (_, removed) => ({ capacity, removed })));
  // FRONT at the start, in the middle and in the last slot.
  const some = (n) => [Math.max(n, 1), Math.min(n + 3, 20)].flatMap((capacity) => [...new Set([0, capacity >> 1, capacity - 1])].map((removed) => ({ capacity, removed })));

  let level = [[]];
  for (let n = 0; n <= 4; n++) { level.forEach((a) => all(a, n < 4 ? [-1, 0, 2, 7] : [2, 7], n < 4 ? every(n) : some(n).slice(1, 5), [0])); level = level.flatMap((a) => [-1, 0, 2].map((v) => [...a, v])); }
  const permutations = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => permutations(a.filter((_, j) => j !== i)).map((p) => [x, ...p])));
  permutations([1, 2, 3, 4, 5]).forEach((a) => all(a, [a[2]], [{ capacity: 5, removed: 3 }], []));
  const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];
  [[-999, 999, 0], [5, 5, 5, 5, 5], [12, 7, 25, 7, 31], A20.slice(0, 12), A20]
    .forEach((a) => all(a, [a[0], a[a.length - 1], a[a.length >> 1], 1000], some(a.length), [-999, 999]));
  const rnd = seeded(20261226);
  for (let k = 0; k < 40; k++) {
    const a = Array.from({ length: rnd(12) }, () => (k % 3 ? rnd(1999) - 999 : rnd(6) - 2));
    const capacity = Math.max(a.length + rnd(4), 1);
    all(a, [a.length ? a[rnd(a.length)] : 1, rnd(100)], [{ capacity, removed: rnd(capacity) }], [rnd(1999) - 999]);
  }
  check(Object.values(seen).every((c) => c > 50), `wraps in both directions, of i, and freed slots must all occur: ${JSON.stringify(seen)}`);

  // The structure itself against a plain list: 20,000 mixed operations at both ends for each capacity,
  // comparing the whole logical order, both pointers and the untouched slots after every one.
  const throws = (fn, text) => { try { fn(); return false; } catch (e) { return e.message === text; } };
  const values = (q) => q.elements().map((e) => e.value);
  for (const N of [1, 2, 3, 6, 20]) {
    const q = new Deque(N); let m = { list: [], front: -1, rear: -1 };
    const count = { insertFront: 0, insertRear: 0, deleteFront: 0, deleteRear: 0, over: 0, under: 0, resets: 0 };
    const wraps = { front: 0, rear: 0, 'front-back': 0, 'rear-back': 0 };
    let grow = true;
    for (let k = 0; k < 20000; k++) {
      if (k % 60 === 0) grow = !grow; // long phases, so large rings also become full and empty
      const op = `${rnd(10) < (grow ? 7 : 3) ? 'insert' : 'delete'}${rnd(2) ? 'Front' : 'Rear'}`;
      const slots = JSON.stringify(q.arr);
      if (op.startsWith('insert') && m.list.length === N) {
        check(throws(() => q[op]({ value: k }), 'Deque Overflow') && JSON.stringify(q.arr) === slots, `N ${N}: overflow expected, nothing written`); count.over += 1;
      } else if (op.startsWith('delete') && !m.list.length) {
        check(['deleteFront', 'deleteRear', 'peekFront', 'peekRear'].every((f) => throws(() => q[f](), 'Deque Underflow')), `N ${N}: underflow expected`); count.under += 1;
      } else {
        const gone = q[op]({ value: k });
        if (gone) check(gone.value === (op === 'deleteFront' ? m.list[0] : m.list.at(-1)), `N ${N}: ${op} returned ${gone.value}`);
        m = apply(op, m, k, N); count[op] += 1;
        if (m.wrap) wraps[m.wrap] += 1;
        if (!m.list.length) count.resets += 1;
      }
      check(q.front === m.front && q.rear === m.rear && same(values(q), m.list) && q.size() === m.list.length && q.isEmpty() === !m.list.length && q.isFull() === (m.list.length === N)
        && (!m.list.length || (q.peekFront().value === m.list[0] && q.peekRear().value === m.list.at(-1) && q.rear === (q.front + q.size() - 1) % N)), `N ${N}, step ${k} (${op}): [${values(q)}] ends ${q.front}, ${q.rear}, expected [${m.list}] ${m.front}, ${m.rear}`);
    }
    check(Object.values(count).every((c) => c > 40) && (N === 1 || Object.values(wraps).every((c) => c > 40)), `N ${N}: the random run must reach every case ${JSON.stringify([count, wraps])}`);
  }
  // One end only: a queue in either direction, and a stack at either end. Fill, empty, and use it again.
  for (let N = 1; N <= 20; N++) for (const enter of ['insertFront', 'insertRear']) for (const leave of ['deleteFront', 'deleteRear']) {
    const q = new Deque(N);
    for (const round of [0, 100]) {
      for (let k = 0; k < N; k++) q[enter]({ value: round + k });
      check(q.isFull() && throws(() => q.insertFront({ value: 1 }), 'Deque Overflow') && throws(() => q.insertRear({ value: 1 }), 'Deque Overflow'), `fill N ${N}`);
      const out = Array.from({ length: N }, () => q[leave]().value - round);
      const up = Array.from({ length: N }, (_, k) => k);
      check(same(out, enter.slice(6) === leave.slice(6) ? up.reverse() : up) && q.isEmpty() && q.front === -1 && q.rear === -1, `N ${N}: ${enter} then ${leave} gave ${out}`);
    }
  }

  // Input rules: elements must fit, and FRONT must begin inside the array. Wrapping is allowed.
  const input = (entries, texts) => validateQueueInput(entries, texts, Object.keys(texts), { reuse: true });
  check(input(['1', '2'], { capacity: '2', removed: '1' }).errors.length === 0, 'a deque that wraps was refused');
  check(input(['1', '2', '3'], { capacity: '2', removed: '0' }).invalid.capacity === true, 'too many elements accepted');
  check(input(['1'], { capacity: '3', removed: '3' }).invalid.removed === true, 'FRONT at 3 of 3 accepted');
  ['', 'x', '1.5', '1000', '-1000'].forEach((v) => check(input([], { capacity: '5', removed: '0', value: v }).invalid.value === true, `value "${v}" accepted`));
  ['', 'abc', '0', '-3', '21'].forEach((c) => check(input([], { capacity: c, removed: '0' }).invalid.capacity === true, `capacity "${c}" accepted`));

  // The shared texts and programs must speak of a deque.
  const words = new Set();
  const collect = (x) => { if (typeof x === 'string') words.add(x); else if (x && typeof x === 'object') Object.values(x).forEach(collect); };
  for (const spec of Object.values(OPERATIONS)) { collect(spec); for (const v of Object.keys(spec.variants)) for (const dir of ['asc', 'desc']) { const p = { capacity: 4, removed: 1, value: 9, target: 1 }; collect(spec.complexity(v)); collect(spec.states(v, [3, 1, 2], p, dir)); for (const lang of ['cpp', 'python']) collect(spec.code(lang, v, [3, 1, 2], p, dir).lines); } }
  for (const w of words) check(!/queue|FIFO|first in, first out|waited/i.test(w), `queue wording: ${w}`);

  extra?.(kit);
  kit.report((Date.now() - t0) / 1000);
}
