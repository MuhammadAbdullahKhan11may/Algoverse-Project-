/*
 * Logic and invariant tests for the priority queue. Run: node tests/logic.test.mjs
 * Expected results come from a plain JavaScript model (a list and one comparison), never from the module.
 */
import { createKit, same, seeded } from '../../shared/testing/checkRun.mjs';
import { PriorityQueue } from '../priorityQueue.js';
import { OPERATIONS } from '../priorityQueueCatalog.js';
import { validatePriorityInput } from '../operations/validation.js';
import { layoutQueues, METRICS } from '../../shared/visualization/layout.js';

const t0 = Date.now();
const LEGEND = {
  bubble: ['comparing', 'swapping', 'sorted'], selection: ['selected', 'comparing', 'moving', 'sorted'], insertion: ['selected', 'comparing', 'moving', 'partial', 'sorted'],
  enqueue: ['new', 'comparing', 'moving', 'inserted'], dequeue: ['deleting', 'moving'],
};

/* The elements are always at 0..rear. */
function order({ front, rear, unusable }, N) {
  if (unusable.length) throw new Error('no slot can be used up');
  if (rear === -1 && front === -1) return [];
  if (front !== 0 || !Number.isInteger(rear) || rear < 0 || rear >= N) throw new Error(`impossible ends ${front}, ${rear}`);
  return Array.from({ length: rear + 1 }, (_, i) => i);
}
const kit = createKit({ operations: OPERATIONS, order });
const { check, verify } = kit;
const ahead = (a, b) => a.p < b.p || (a.p === b.p && a.o < b.o); // a is served before b
const byRank = (list, dir = 'asc') => [...list].sort((a, b) => (dir === 'asc' ? a.p - b.p : b.p - a.p) || a.o - b.o);
const flat = (list) => list.map((el) => `${el.v}/${el.p}/${el.o}`);
const inSlots = (queue) => queue.slots.filter(Boolean).map((el) => ({ v: el.value, p: el.priority, o: el.insertionOrder }));
const text = (list) => (list.length ? list.map((el) => `${el.v}(p${el.p},#${el.o})`).join(' ') : '(empty)');

/* Every state of one run: priorities and numbers never change, the order holds, and the best element is marked. */
function everyState(r, model, sorting) {
  const rank = new Map(model.map((el) => [el.id, el]));
  r.states.forEach((s, k) => {
    const [queue] = s.queues;
    const els = [...queue.slots.filter(Boolean), ...s.held];
    const at = () => `${s.operation}/${s.variant} ${flat(model)} step ${k} (${s.line})`;
    check(els.every((el) => { const m = rank.get(el.id); return m && el.value === m.v && el.priority === m.p && (el.insertionOrder ?? m.o) === m.o; }), () => `${at()}: an element changed`);
    const list = inSlots(queue);
    // Settled or with one open slot, the elements in the array are always in processing order, except while sorting.
    if (!sorting) check(list.every((el, i) => !i || ahead(list[i - 1], el)), () => `${at()}: order ${flat(list)}`);
    const best = byRank(list)[0];
    check(best ? rank.get(queue.best).o === best.o : queue.best === null, () => `${at()}: wrong element marked as highest priority`);
    check(Boolean(s.pending) === (s.gap !== undefined) && (!s.pending || (queue.slots[s.gap] === null && s.gap <= queue.rear)), () => `${at()}: open slot ${s.gap}`);
    // The diagram draws the open slot exactly where the engine left it open.
    if (s.pending) check(same(layoutQueues(s, 640, METRICS.regular).blocks[0].slots.filter((x) => x.pending).map((x) => x.i), [s.gap]), () => `${at()}: open slot drawn in the wrong place`);
    if (k) {
      // One statement moves at most one element by one slot, or swaps two neighbours.
      const where = (state) => new Map(state.queues[0].slots.map((el, i) => [el?.id, i]).filter(([id]) => id));
      const p = where(r.states[k - 1]); const moved = [...where(s)].filter(([id, i]) => p.has(id) && p.get(id) !== i);
      check(moved.length === (s.line === 'swap' ? 2 : /[sS]hift$/.test(s.line) ? 1 : 0) && moved.every(([id, i]) => Math.abs(p.get(id) - i) === 1), () => `${at()}: ${moved.length} elements moved`);
    }
  });
  check([...r.legend].filter((x) => x !== 'default').every((x) => (LEGEND[r.end.variant] ?? ['current', 'visited', 'comparing', 'compared', 'match']).includes(x)), () => `${r.end.variant}: a colour is missing in the legend: ${[...r.legend]}`);
}

function all(values, priorities, targets, capacities, inserts) {
  const n = values.length;
  const model = values.map((v, i) => ({ id: `e${i}`, v, p: priorities[i], o: i + 1 }));
  const line = byRank(model);
  const name = `[${flat(model)}]`;
  for (const capacity of capacities) {
    const params = { capacity, priorities };
    const start = (r, list) => check(same(flat(inSlots(r.states[0].queues[0])), flat(list)), `set-up ${name}`);
    const final = (r, list) => check(same(flat(inSlots(r.end.queues[0])), flat(list)) && same(r.end.result.after, list.length ? text(list).split(' ') : []) && r.end.output.endsWith(r.end.operation === 'traversal' ? '' : `Front to rear: ${text(list)}`), `${r.end.operation}/${r.end.variant} ${name} gave ${flat(inSlots(r.end.queues[0]))}`);

    const t = verify('traversal', 'frontToRear', values, params);
    start(t, line); everyState(t, model); final(t, line);
    check(t.end.output.trim() === text(line) && (t.end.stats.visited ?? 0) === n, `traversal ${name}: ${t.end.output}`);

    for (const target of targets) {
      const s = verify('searching', 'linear', values, { ...params, target });
      const at = line.findIndex((el) => el.v === target);
      everyState(s, model); final(s, line);
      check(s.end.result.index === at && s.end.stats.comparisons === (at < 0 ? n : at + 1) && s.end.outcome === (at < 0 ? 'not-found' : 'found'), `search ${target} in ${name}: ${s.end.result.index}`);
      check(s.states.every((x) => JSON.stringify(x.queues) === JSON.stringify(s.states[0].queues)), `search ${target} in ${name}: the queue changed`);
    }

    for (const dir of ['asc', 'desc']) {
      const want = byRank(model, dir);
      const pairs = (n * (n - 1)) / 2;
      let inversions = 0;
      model.forEach((a, i) => model.slice(i + 1).forEach((b) => { if (dir === 'asc' ? a.p > b.p : a.p < b.p) inversions += 1; }));
      const run = Object.fromEntries(Object.keys(OPERATIONS.sorting.variants).map((v) => [v, verify('sorting', v, values, params, dir)]));
      Object.values(run).forEach((r) => { start(r, model); everyState(r, model, true); final(r, want); check(r.states.every((s) => s.queues.length === 1), 'sorting uses no second queue'); });
      const st = Object.fromEntries(Object.entries(run).map(([v, r]) => [v, r.end.stats]));
      check((st.bubble.swaps ?? 0) === inversions && (st.insertion.shifts ?? 0) === inversions && (st.selection.shifts ?? 0) === inversions, `${dir} ${name}: ${inversions} inversions`);
      check(st.selection.comparisons === pairs && st.bubble.comparisons <= pairs && st.insertion.comparisons <= pairs, `${dir} ${name}: comparisons`);
      if (!inversions && n > 1) check(st.bubble.comparisons === n - 1 && st.insertion.comparisons === n - 1, `best case ${dir} ${name}`);
    }

    for (const [value, priority] of inserts) {
      const e = verify('insertion', 'enqueue', values, { ...params, value, priority });
      const added = { id: 'new', v: value, p: priority, o: n + 1 };
      const full = n === capacity;
      const want = full ? line : byRank([...model, added]);
      const behind = line.filter((el) => el.p > priority).length;
      everyState(e, [...model, added]); final(e, want);
      check(e.end.outcome === (full ? 'overflow' : undefined) && e.end.output.startsWith('Queue Overflow') === full, `enqueue on ${name}: outcome`);
      check(full || ((e.end.stats.shifts ?? 0) === behind && e.end.stats.comparisons === Math.min(behind + 1, n)), `enqueue p${priority} on ${name}: ${e.end.stats.shifts} shifts, ${e.end.stats.comparisons} comparisons`);
    }
    const d = verify('deletion', 'dequeue', values, params);
    everyState(d, model); final(d, line.slice(1));
    check(d.end.outcome === (n ? undefined : 'underflow') && same(d.end.held.map((h) => h.id), line.slice(0, 1).map((h) => h.id)) && (d.end.stats.shifts ?? 0) === Math.max(n - 1, 0), `dequeue from ${name}`);
  }
}

// Every combination of three priorities for up to five elements, with equal and different values.
let level = [[]];
for (let n = 0; n <= 5; n++) {
  level.forEach((p, k) => {
    const values = p.map((_, i) => (k % 2 ? [4, 4, 0, 4, -7][i] : i + 1));
    all(values, p, [4, 0, 99], n < 5 ? [Math.max(n, 1), n + 2] : [n + 1], [[4, 1], [0, 5], [-7, 10]]);
  });
  level = level.flatMap((p) => [1, 5, 10].map((x) => [...p, x]));
}
// The two examples of the specification: A 3, B 1, C 2, D 1 gives B D C A, and A 2, B 1, C 2, D 1 gives B D A C.
const served = (p) => { const q = new PriorityQueue(4); p.forEach((priority, i) => q.enqueue({ value: 'ABCD'[i], priority })); return Array.from({ length: 4 }, () => q.dequeue().value).join(''); };
check(served([3, 1, 2, 1]) === 'BDCA' && served([2, 1, 2, 1]) === 'BDAC', 'the examples of the specification');

const rnd = seeded(20261226);
const list = (n, f) => Array.from({ length: n }, f);
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];
[
  [[-999, 999, 0], [10, 1, 5]], [[5, 5, 5, 5, 5], [2, 1, 2, 1, 2]], [[8, 8, 8, 8], [3, 3, 3, 3]],
  [A20, list(20, () => 1 + rnd(10))], [A20, list(20, (_, i) => 10 - (i >> 1))], [A20, list(20, (_, i) => 1 + (i >> 1))], [A20, list(20, () => 7)],
].forEach(([v, p]) => all(v, p, [v[0], v.at(-1), 1000], [...new Set([v.length, Math.min(v.length + 3, 20)])], [[-999, 1], [999, 10], [5, p[0]]]));
for (let k = 0; k < 60; k++) {
  const n = rnd(13);
  const v = list(n, () => (k % 3 ? rnd(1999) - 999 : rnd(5) - 2)); const p = list(n, () => 1 + rnd(k % 2 ? 10 : 3));
  all(v, p, [n ? v[rnd(n)] : 1, rnd(9)], [Math.max(n + rnd(4), 1)], [[rnd(1999) - 999, 1 + rnd(10)]]);
}

// The structure itself against the model: 20,000 mixed operations for each capacity.
const throws = (fn, message) => { try { fn(); return false; } catch (e) { return e.message === message; } };
for (const N of [1, 2, 3, 7, 20]) {
  const q = new PriorityQueue(N); let model = []; let o = 0; let grow = true;
  const count = { over: 0, under: 0, emptied: 0, ties: 0 };
  for (let k = 0; k < 20000; k++) {
    if (k % 50 === 0) grow = !grow;
    if (rnd(10) < (grow ? 7 : 3)) {
      const priority = 1 + rnd(k % 100 < 50 ? 10 : 2);
      if (model.length === N) { check(throws(() => q.enqueue({ value: k, priority }), 'Queue Overflow'), 'overflow expected'); count.over += 1; } else {
        if (model.some((el) => el.p === priority)) count.ties += 1;
        q.enqueue({ value: k, priority }); o += 1; model = byRank([...model, { v: k, p: priority, o }]);
      }
    } else if (!model.length) { check(['dequeue', 'peek'].every((f) => throws(() => q[f](), 'Queue Underflow')), 'underflow expected'); count.under += 1; } else {
      const got = q.dequeue(); const want = model.shift();
      check(got.value === want.v && got.priority === want.p && got.insertionOrder === want.o, `N ${N}: highest priority first`);
      if (!model.length) count.emptied += 1;
    }
    check(q.rear === model.length - 1 && q.front === (model.length ? 0 : -1) && q.size() === model.length && q.isEmpty() === !model.length && q.isFull() === (model.length === N)
      && same(q.elements().map((e) => `${e.value}/${e.priority}/${e.insertionOrder}`), flat(model)) && q.arr.slice(model.length).every((x) => x === null), `N ${N}, model step ${k}`);
  }
  check(count.over > 100 && count.under > 50 && count.emptied > 50 && (N === 1 || count.ties > 500), `N ${N}: the random run must reach every case ${JSON.stringify(count)}`);
}

// Input rules
const input = (entries, texts) => validatePriorityInput(entries, texts, Object.keys(texts));
['3,1', ' 3 , 1 ', '3 1', '10,1'].forEach((p) => check(input(['5', '6'], { priorities: p, capacity: '2' }).errors.length === 0, `priorities "${p}" refused`));
check(same(input(['5', '6'], { priorities: ' 3 , 10', capacity: '2' }).params.priorities, [3, 10]), 'priorities are read in order');
['', '1', '1,2,3', '0,1', '11,1', '1.5,2', '-1,2', 'a,b', '1,', '1,,2'].forEach((p) => { const r = input(['5', '6'], { priorities: p, capacity: '5' }); check(r.invalid.priorities === true && r.errors.length === 1, `priorities "${p}" accepted`); });
['', '0', '11', '-1', '2.5', 'x'].forEach((p) => check(input([], { value: '1', priority: p, priorities: '', capacity: '5' }).invalid.priority === true, `priority "${p}" accepted`));
['1', '10'].forEach((p) => check(input([], { value: '1', priority: p, priorities: '', capacity: '5' }).errors.length === 0, `priority "${p}" refused`));
check(same(input([], { priorities: '3,1', capacity: '5' }).params.priorities, []) && input([], { priorities: '3,1', capacity: '5' }).errors.length === 0, 'left-over priorities of an empty queue are dropped');
check(input(['1', '2', '3'], { priorities: '1,1,1', capacity: '2' }).invalid.capacity === true && input(['x'], { priorities: '1', capacity: '2' }).errors.length === 1, 'the shared rules still apply');
['', '0', '21', 'abc'].forEach((c) => check(input([], { priorities: '', capacity: c }).invalid.capacity === true, `capacity "${c}" accepted`));

kit.report((Date.now() - t0) / 1000);
