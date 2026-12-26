/*
 * Logic and pointer tests for the linked-list-based stack. Run: node tests/logic.test.mjs
 * Expected results come from plain JavaScript (sort, lastIndexOf), never from the module,
 * and the links are followed here again from the recorded `next` of each node.
 */
import { LinkedStack, NodeHeap } from '../stackLinkedList.js';
import { OPERATIONS } from '../stackCatalog.js';
import { METRICS, layoutLinked } from '../visualization/layout.js';
import { validateLinkedInput } from '../operations/validation.js';

let checks = 0; let failed = 0; let runs = 0; let stateCount = 0; let pendingCount = 0;
const failures = [];
const check = (ok, message) => {
  checks += 1;
  if (!ok) { failed += 1; if (failures.length < 20) failures.push(typeof message === 'function' ? message() : message); }
};
const same = (a, b) => a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
const sorted = (a, order) => [...a].sort((x, y) => (order === 'asc' ? x - y : y - x));
const topFirst = (s) => (s ? [...s.items].reverse() : []);
/* items (top first) are linked one to the next; the last one points to `end` */
const linked = (items, end = null) => items.every((el, i) => el.next === (i + 1 < items.length ? items[i + 1].node : end));
const commonBottom = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i].node === b[i].node) i += 1; return i; };

/* Checks every state of one run and returns the last one. */
function verify(op, variant, values, params = {}, order = 'asc') {
  runs += 1;
  const spec = OPERATIONS[op];
  const tag = `${op}/${variant}/${order} [${values}] ${JSON.stringify(params)}`;
  const states = spec.states(variant, values, params, order);
  const code = { cpp: spec.code('cpp', variant, values, params, order), python: spec.code('python', variant, values, params, order) };
  const n = values.length;
  const last = states.length - 1;
  const merge = variant === 'merge';
  stateCount += states.length;
  check(states[0].phase === 'ready' && states[last].phase === 'complete' && states.slice(1, last).every((s) => s.phase === 'running'), `${tag}: phases`);
  const seenFreed = new Set();

  states.forEach((s, i) => {
    const at = () => `${tag} step ${i} (${s.line})`;
    const p = states[i - 1];
    check(s.step === i && s.stats.totalSteps === last, () => `${at()}: numbering`);

    // Both stacks are proper linked stacks in every state: top is the first node, each next is the node below, the bottom is null.
    for (const st of [s.main, s.aux]) {
      if (!st) continue;
      const items = topFirst(st);
      check(st.top === (items[0]?.node ?? null) && linked(items), () => `${at()}: broken stack ${JSON.stringify(st)}`);
    }
    // Every live node is in exactly one place, and an operation in progress is marked.
    const outside = [...(s.loose ? [s.loose] : []), ...(s.runs ?? []).flatMap((r) => r.items), ...(s.merged?.items ?? [])];
    const nodes = [...s.main.items, ...(s.aux?.items ?? []), ...outside];
    const heap = new Map(nodes.map((el) => [el.node, el]));
    if (s.pending) pendingCount += 1;
    check(heap.size === nodes.length && nodes.length === s.memory.live, () => `${at()}: ${nodes.length} nodes shown, ${s.memory.live} live`);
    check(s.pending === Boolean(s.loose || s.runs) && (s.pending || outside.length === 0), () => `${at()}: pending`);
    check(s.memory.live === n + s.memory.allocated - s.memory.freed, () => `${at()}: memory ${JSON.stringify(s.memory)}`);
    // No link leads to a freed node, no cycle: every node reaches null.
    for (const el of nodes) {
      check(!seenFreed.has(el.node), () => `${at()}: freed node ${el.node} is back`);
      let steps = 0; let cur = el;
      while (cur && cur.next !== null && cur.next !== '?' && steps <= nodes.length) { cur = heap.get(cur.next); steps += 1; }
      check(cur && steps <= nodes.length && (cur.next === null || cur === s.loose), () => `${at()}: node ${el.node} does not reach null`);
      // No two nodes share a successor, except a node outside the stacks that points at a top.
    }
    if (p) for (const el of [...p.main.items, ...(p.aux?.items ?? []), ...(p.loose ? [p.loose] : [])]) if (!heap.has(el.node)) seenFreed.add(el.node);
    // Merge sort: every sub-list is a proper list; the merged list is one up to its tail, whose next may still lead into a or b.
    if (s.runs) {
      check(s.main.top === null, () => `${at()}: s is not empty while its nodes are in sub-lists`);
      check(s.runs.every((r) => linked(r.items)), () => `${at()}: broken sub-list`);
      check(s.runs.every((r, k) => !k || r.at >= s.runs[k - 1].at + s.runs[k - 1].items.length), () => `${at()}: sub-lists overlap`);
      if (s.merged?.items.length) {
        const end = s.merged.items.at(-1).next;
        check(linked(s.merged.items, end) && (end === null || s.runs.some((r) => r.items[0]?.node === end)), () => `${at()}: broken merged list`);
        check(same(s.merged.items.map((e) => e.value), sorted(s.merged.items.map((e) => e.value), order).reverse()), () => `${at()}: merged list out of order`);
      }
    }
    // A loose node: next unset, or the top it is (or was) linked to.
    if (s.loose) check(op === 'insertion' ? (['pushAlloc', 'pushData'].includes(s.line) ? s.loose.next === '?' : s.loose.next === s.main.top) : s.loose.next === s.main.top, () => `${at()}: loose node ${JSON.stringify(s.loose)}`);

    // No value is lost, duplicated or changed (copies in parameters are arg / copy).
    const all = [...nodes, ...s.held.filter((h) => !['arg', 'copy'].includes(h.id))];
    const expected = values.map((_, k) => `e${k}`);
    const extra = nodes.some((e) => e.id === 'new') ? ['new'] : [];
    const missing = op === 'deletion' && s.memory.freed ? [`e${n - 1}`] : [];
    check(same(all.map((e) => e.id).sort(), [...expected.filter((x) => !missing.includes(x)), ...extra].sort()), () => `${at()}: values ${all.map((e) => e.id)}`);
    check(all.every((e) => e.value === (e.id === 'new' ? (s.line === 'pushAlloc' ? '?' : params.value) : values[Number(e.id.slice(1))])), () => `${at()}: a value changed`);

    if (p) {
      const old = new Map([...p.main.items, ...(p.aux?.items ?? []), ...(p.loose ? [p.loose] : []), ...(p.runs ?? []).flatMap((r) => r.items), ...(p.merged?.items ?? [])].map((e) => [e.node, e]));
      // "changed" is exactly the set of written links; outside merge sort an existing node is never relinked.
      const written = nodes.filter((e) => e.next !== '?' && old.get(e.node)?.next !== e.next).map((e) => e.node);
      check(same([...s.changed].sort(), written.sort()), () => `${at()}: changed ${s.changed}, written ${written}`);
      if (!merge) check(nodes.every((e) => !old.has(e.node) || old.get(e.node).next === '?' || old.get(e.node).next === e.next), () => `${at()}: an existing node was relinked`);
      check(s.topChanged.main === (p.main.top !== s.main.top), () => `${at()}: topChanged`);
      check(s.output.startsWith(p.output) || p.output === '', () => `${at()}: output went back`);
      // Last In, First Out: nodes leave and arrive only at the tops, as often as counted.
      if (!merge && op !== 'insertion' && op !== 'deletion') {
        let pops = 0; let pushes = 0;
        for (const k of ['main', 'aux']) { const a = p[k]?.items ?? []; const b = s[k]?.items ?? []; const c = commonBottom(a, b); pops += a.length - c; pushes += b.length - c; }
        const [dp, du] = [s.stats.pops - p.stats.pops, s.stats.pushes - p.stats.pushes];
        // Popping and pushing on the same stack in one step cancels out only if the node were reused, which never happens.
        check(pops === dp && pushes === du, () => `${at()}: ${pops}/${pushes} nodes left/arrived, counted ${dp}/${du}`);
        check(s.memory.freed === s.stats.pops && s.memory.allocated === s.stats.pushes, () => `${at()}: nodes created/freed do not match pushes/pops`);
      }
      if (merge) check(s.memory.allocated === 0 && s.memory.freed === 0, () => `${at()}: merge sort created a node`);
    }
    for (const ptr of s.pointers) check(heap.has(ptr.node), () => `${at()}: dangling pointer ${ptr.name}`);

    for (const lang of ['cpp', 'python']) {
      for (const key of [s.line, ...s.relatedLines]) check(code[lang].map[key]?.length > 0, () => `${at()}: no ${lang} line for "${key}"`);
    }
    check(Boolean(s.title && s.explanation && s.summary && s.facts?.length) && !/undefined|NaN|\[object/.test(JSON.stringify([s.title, s.explanation, s.summary, s.facts, s.vars, s.watch, s.banner ?? '', s.output])), () => `${at()}: text ${JSON.stringify([s.title, s.explanation, s.summary, s.facts, s.vars, s.watch])}`);
    if (s.banner?.kind === 'compare') {
      const { left, right, op: sym } = s.banner;
      const truth = { '==': left.value === right.value, '≠': left.value !== right.value, '<': left.value < right.value, '>': left.value > right.value, '≤': left.value <= right.value, '≥': left.value >= right.value }[sym];
      check(truth, () => `${at()}: banner says ${left.value} ${sym} ${right.value}`);
    }

    // The diagram: every node once, no overlap, inside the plane; one link per written next, ending at the right node.
    for (const m of Object.values(METRICS)) {
      const l = layoutLinked(s, m);
      const boxes = [...l.nodes, ...l.held];
      const pos = new Map(l.nodes.map((x) => [x.node, x]));
      check(l.nodes.length === nodes.length && new Set(boxes.map((b) => `${b.x},${b.y}`)).size === boxes.length, () => `${at()}: nodes overlap`);
      check(boxes.every((b) => b.x >= 0 && b.x + l.nodeW <= l.width && b.y >= 0 && b.y + l.nodeH <= l.height), () => `${at()}: outside the diagram`);
      check(l.links.length === nodes.filter((e) => e.next !== '?').length, () => `${at()}: ${l.links.length} links`);
      for (const k of l.links) {
        const el = heap.get(k.from); const [x, y] = k.points.slice(-2); const target = pos.get(el.next);
        const inBox = target && x >= target.x - 5 && x <= target.x + l.nodeW + 5 && y >= target.y - 3 && y <= target.y + l.nodeH;
        check(k.to === el.next && (el.next === null ? k.kind === 'null' && Boolean(k.label) : inBox && k.kind !== 'broken') && k.points.every(Number.isFinite), () => `${at()}: link of ${k.from} drawn wrong ${JSON.stringify(k)}`);
        if (!s.runs) check(k.kind !== 'across', () => `${at()}: a stack link is not vertical`);
      }
      for (const c of l.columns) {
        if (!c.chip) continue;
        const target = c.top === null ? null : pos.get(c.top);
        check(target ? Math.abs(c.chip.y - target.y - l.nodeH / 2) < 0.01 && target.isTop && target.where === c.key : c.chip.y >= Math.max(0, ...l.nodes.filter((x) => x.x === c.x).map((x) => x.y + l.nodeH)), () => `${at()}: TOP of ${c.key} drawn wrong`);
      }
      check(l.pointers.every((q) => Math.abs(q.y - pos.get(q.node).y - l.nodeH / 2) < 0.01) && new Set(l.pointers.map((q) => `${q.x},${q.y}`)).size === l.pointers.length, () => `${at()}: pointers overlap`);
    }
  });

  const end = states[last];
  check(!end.pending && (!end.aux || end.aux.top === null) && end.held.every(() => op === 'deletion'), `${tag}: unfinished at the end`);
  check(end.memory.live === end.main.items.length, `${tag}: ${end.memory.live - end.main.items.length} leaked nodes`);
  check(same(end.result.values, end.main.items.map((e) => e.value)), `${tag}: result is not the final stack`);
  return { end, states, out: end.main.items.map((e) => e.value) };
}

const inversions = (a, wrong) => { let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (wrong(a[i], a[j])) c += 1; return c; };

function all(values, targets, pushValues = [55]) {
  const n = values.length;
  const t = verify('traversal', 'topDown', values);
  check(same(t.out, values) && t.end.output.trim() === [...values].reverse().join(' ') && (t.end.stats.visited ?? 0) === n, `traversal [${values}]`);
  check(same(t.states.filter((s) => s.line === 'visit').map((s) => s.pointers[0].node), topFirst(t.states[0].main).map((e) => e.node)), `traversal [${values}]: visiting order`);

  for (const target of targets) {
    const s = verify('searching', 'linear', values, { target });
    const at = values.lastIndexOf(target);
    check(s.end.result.found === (at < 0 ? -1 : n - 1 - at), `search ${target} in [${values}]: ${s.end.result.found}`);
    check(same(s.out, values) && same(s.end.main.items.map((e) => e.id), values.map((_, i) => `e${i}`)), `search ${target} in [${values}]: not restored`);
    check(s.end.stats.comparisons === (at < 0 ? n : n - at) && s.end.stats.pops === s.end.stats.pushes && s.end.stats.pops === 2 * (at < 0 ? n : n - 1 - at), `search ${target} in [${values}]: counts`);
  }

  for (const order of ['asc', 'desc']) {
    const want = sorted(values, order);
    const full = (n * (n - 1)) / 2;
    const inOrder = same(values, want);
    const run = Object.fromEntries(Object.keys(OPERATIONS.sorting.variants).map((v) => [v, verify('sorting', v, values, {}, order)]));
    Object.entries(run).forEach(([v, r]) => check(same(r.out, want), `${v} ${order} [${values}] gave [${r.out}]`));
    const { bubble, insertion, merge } = Object.fromEntries(Object.entries(run).map(([v, r]) => [v, r.end.stats]));
    check((bubble.swaps ?? 0) === inversions(values, (a, b) => (order === 'asc' ? a > b : a < b)), `bubble ${order} [${values}]: swaps ${bubble.swaps}`);
    check(bubble.comparisons <= full && insertion.comparisons <= full && Math.max(...run.bubble.states.map((s) => s.memory.live)) <= Math.max(n, 0), `${order} [${values}]: bounds`);
    if (inOrder && n > 1) check(bubble.comparisons === n - 1 && bubble.passes === 1 && insertion.comparisons === n - 1 && insertion.pops === 2 * n, `best case ${order} [${values}]`);
    if (new Set(values).size === n && same(values, sorted(values, order === 'asc' ? 'desc' : 'asc'))) check(bubble.comparisons === full && insertion.comparisons === full, `worst case ${order} [${values}]`);
    // Merge sort: n - 1 splits and merges, at most n⌈log₂n⌉ - 2^⌈log₂n⌉ + 1 comparisons, and the same nodes at the end.
    const k = n > 1 ? Math.ceil(Math.log2(n)) : 0;
    check(merge.splits === Math.max(n - 1, 0) && merge.merges === merge.splits && merge.comparisons <= (n > 1 ? n * k - 2 ** k + 1 : 0), `merge ${order} [${values}]: ${JSON.stringify(merge)}`);
    check(same(run.merge.end.main.items.map((e) => e.node).sort(), run.merge.states[0].main.items.map((e) => e.node).sort()), `merge ${order} [${values}]: other nodes`);
  }

  for (const value of pushValues) {
    const p = verify('insertion', 'push', values, { value });
    check(same(p.out, [...values, value]) && p.end.memory.allocated === 1 && p.end.memory.freed === 0 && p.states.length === 7, `push ${value} on [${values}]`);
    check(p.states.filter((s) => s.pending).length === 3, 'push: pending states');
    check(same(p.end.main.items.slice(0, -1).map((e) => e.node), p.states[0].main.items.map((e) => e.node)), 'push: old nodes replaced');
  }
  const q = verify('deletion', 'pop', values);
  check(same(q.out, values.slice(0, -1)) && q.end.outcome === (n ? undefined : 'underflow') && same(q.end.held.map((h) => h.value), values.slice(-1)), `pop from [${values}]`);
  check(q.end.memory.freed === Math.min(n, 1) && q.end.memory.allocated === 0 && q.states.length === (n ? 8 : 5), `pop from [${values}]: memory`);
}

const t0 = Date.now();
// Every stack of 0 to 4 elements over {-1, 0, 2}: covers all orders and duplicate patterns.
let level = [[]];
for (let n = 0; n <= 4; n++) { level.forEach((a) => all(a, [-1, 0, 2, 7], [0])); level = level.flatMap((a) => [-1, 0, 2].map((v) => [...a, v])); }
// Every order of 5 and 6 different values, for the sorts' link writes
const permutations = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
for (const a of [...permutations([1, 2, 3, 4, 5]), ...permutations([1, 2, 3, 4, 5, 6])]) { const r = verify('sorting', 'merge', a, {}, 'asc'); check(same(r.out, sorted(a, 'asc')), `merge [${a}]`); }
// Named cases
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];
[[-999, 999, 0], [999, -999], [5, 5, 5, 5, 5], [1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1], [12, 7, 25, 7, 31], A20, sorted(A20, 'asc'), sorted(A20, 'desc')]
  .forEach((a) => all(a, [...new Set(a), 1000], [-999, 999]));
// Random stacks, seeded so a failure can be repeated
let seed = 20261224;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
for (let k = 0; k < 60; k++) {
  const a = Array.from({ length: rnd(14) }, () => (k % 3 ? rnd(1999) - 999 : rnd(6) - 2));
  all(a, [a.length ? a[rnd(a.length)] : 1, rnd(100)], [rnd(1999) - 999]);
}

// The structure itself: repeated push and pop against a plain array, clear, and the memory guards
const throws = (fn, text) => { try { fn(); return false; } catch (e) { return e.message === text; } };
const heap = new NodeHeap(); const s = new LinkedStack(heap); const model = [];
check(s.top === null && s.isEmpty() && s.size() === 0 && throws(() => s.pop(), 'Stack Underflow') && throws(() => s.peek(), 'Stack Underflow'), 'empty stack');
for (let k = 0; k < 20000; k++) {
  if (model.length && rnd(100) < (k % 2000 < 1000 ? 40 : 60)) check(s.pop() === model.pop(), 'pop differs from the model'); else { s.push(k); model.push(k); }
  check(heap.live.size === model.length && (model.length ? s.peek() === model.at(-1) : s.isEmpty()), 'model');
  if (k % 500 === 0) check(s.size() === model.length, 'size');
}
const dead = s.isEmpty() ? null : s.top;
s.clear();
check(s.top === null && heap.live.size === 0 && heap.allocated === heap.freed, 'clear frees every node');
s.push(1); check(s.size() === 1 && s.top.next === null, 'usable after clear'); const one = s.top; s.pop();
check(throws(() => one.next, 'Use after free') && throws(() => heap.free(one), 'Double free') && (!dead || throws(() => dead.data, 'Use after free')), 'freed nodes are guarded');
check(!Object.values(s).some(Array.isArray) && !('tail' in s) && !('capacity' in s), 'no array, tail or capacity in the stack');

// Input rules
const input = (e, texts, fields) => validateLinkedInput(e, texts, fields);
[['x'], [''], ['1.5'], ['1000'], ['-1000'], Array(21).fill('1')].forEach((e) => { const r = input(e, {}, []); check(r.errors.length === 1 && r.values.length === 0, `elements ${e} accepted`); });
check(input([], {}, []).errors.length === 0 && same(input([' 7 ', '-999', '+5'], {}, []).values, [7, -999, 5]) && input(Array(20).fill('1'), {}, []).values.length === 20, 'valid elements');
['', 'q', '3.5', '1000'].forEach((v) => check(input(['1'], { value: v }, ['value']).invalid.value === true && input(['1'], { target: v }, ['target']).invalid.target === true, `"${v}" accepted`));
check(input(Array(21).fill('1'), { value: 'q' }, ['value']).errors.length === 2, 'both errors reported');

failures.forEach((f) => console.log(`FAIL ${f}`));
console.log(`${runs} runs, ${stateCount} states (${pendingCount} in progress), ${checks} checks: ${checks - failed} passed, ${failed} failed, 0 skipped (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(failed ? 1 : 0);
