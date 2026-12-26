/*
 * Checks that hold for every state of every operation on every queue type. A phase's
 * logic test calls verify(...) for each run and adds the checks of its own rules.
 *
 *   const kit = createKit({ operations, order });
 *   order(snapshot) -> slot indexes from FRONT to REAR, or throws if the ends are impossible
 */
import { METRICS, layoutQueues } from '../visualization/layout.js';

export const same = (a, b) => a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
export const sorted = (a, order) => [...a].sort((x, y) => (order === 'asc' ? x - y : y - x));
const WIDTHS = { regular: [330, 480, 700], compact: [256, 296, 326, 540] };

export function createKit({ operations, order: slotOrder, insertedId = 'new' }) {
  const kit = { checks: 0, failed: 0, runs: 0, states: 0, partial: 0, failures: [] };
  const check = (ok, message) => {
    kit.checks += 1;
    if (!ok) { kit.failed += 1; if (kit.failures.length < 20) kit.failures.push(typeof message === 'function' ? message() : message); }
  };
  const real = (s) => s.slots.map((el, i) => (el ? { ...el, i } : null)).filter(Boolean);

  /* Checks every state of one run and returns { end, states, out }. */
  function verify(op, variant, values, params, order = 'asc') {
    kit.runs += 1;
    const spec = operations[op];
    const tag = `${op}/${variant}/${order} [${values}] ${JSON.stringify(params)}`;
    const states = spec.states(variant, values, params, order);
    const code = { cpp: spec.code('cpp', variant, values, params, order), python: spec.code('python', variant, values, params, order) };
    const last = states.length - 1;
    kit.states += states.length;
    check(states[0].phase === 'ready' && states[last].phase === 'complete' && states.slice(1, last).every((s) => s.phase === 'running'), `${tag}: phases`);

    const legend = new Set();
    states.forEach((s, k) => {
      const at = () => `${tag} step ${k} (${s.line})`;
      check(s.step === k && s.stats.totalSteps === last, () => `${at()}: numbering`);
      if (s.pending) kit.partial += 1;

      // FRONT, REAR, size and the occupied slots agree. One reserved slot may be unfilled while an enqueue is marked pending.
      const lines = s.queues.map((queue) => {
        const path = slotOrder(queue, s.capacity);
        check((queue.front === -1) === (queue.rear === -1) && queue.size === path.length && queue.slots.length === s.capacity, () => `${at()}: ${queue.key} front ${queue.front}, rear ${queue.rear}, size ${queue.size}`);
        const holes = path.filter((i) => !queue.slots[i]);
        check(holes.length === (s.pending && queue.key === 'q' ? 1 : 0), () => `${at()}: ${queue.key} has ${holes.length} unfilled slots`);
        check(real(queue).every((el) => path.includes(el.i)) && queue.unusable.every((i) => !path.includes(i)), () => `${at()}: ${queue.key} has an element outside FRONT..REAR`);
        check(queue.created || queue.size === 0, () => `${at()}: ${queue.key} used before it was created`);
        return path.map((i) => queue.slots[i]).filter(Boolean);
      });

      // No element is lost, duplicated or changed.
      const all = [...lines.flat(), ...s.held];
      const inserted = all.some((el) => el.id === insertedId);
      check(same(all.map((el) => el.id).sort(), [...values.map((_, i) => `e${i}`), ...(inserted ? [insertedId] : [])].sort()), () => `${at()}: elements ${all.map((el) => el.id)}`);
      check(all.every((el) => el.value === (el.id === insertedId ? params.value : values[Number(el.id.slice(1))])), () => `${at()}: a value changed`);

      if (k) {
        const p = states[k - 1];
        check(p.output === '' || s.output.startsWith(p.output), () => `${at()}: output went back`);
        kit.compare?.(p, s, at, check);
      }

      // The step points at real code lines in both languages, and its texts are complete.
      for (const lang of ['cpp', 'python']) {
        for (const key of [s.line, ...s.relatedLines]) check(code[lang].map[key]?.length > 0, () => `${at()}: no ${lang} line for "${key}"`);
      }
      const texts = [s.title, s.explanation, s.summary, s.facts, s.vars, s.watch, s.banner ?? '', s.output];
      check(Boolean(s.title && s.explanation && s.summary && s.facts?.length) && !/undefined|NaN|null|\[object/.test(JSON.stringify(texts)), () => `${at()}: text ${JSON.stringify(texts)}`);
      // Displayed pointers and sizes are the ones of the queues drawn beside them.
      for (const { label, value } of [...s.vars, ...s.watch]) {
        const sized = s.queues.find((x) => label === `${x.key} size`);
        if (sized) check(value === (sized.created ? sized.size : '—'), () => `${at()}: ${label} shows ${value}`);
        if (label === 'front' || label === 'rear') check(value === s.queues[0][label], () => `${at()}: ${label} shows ${value}`);
      }
      if (s.banner?.kind === 'compare') {
        const { left, right, op: sym } = s.banner;
        const truth = { '==': left.value === right.value, '≠': left.value !== right.value, '<': left.value < right.value, '>': left.value > right.value, '≤': left.value <= right.value, '≥': left.value >= right.value }[sym];
        check(truth, () => `${at()}: banner says ${left.value} ${sym} ${right.value}`);
      }
      Object.values(s.status).forEach((x) => legend.add(x));

      // The diagram: every element in the slot of its index, everything inside the stage, tags at their slots.
      for (const [name, m] of Object.entries(METRICS)) {
        const width = WIDTHS[name][(k + kit.runs) % WIDTHS[name].length];
        const l = layoutQueues(s, width, m);
        check(l.elements.length === all.length && new Set(l.elements.map((e) => `${e.x},${e.y}`)).size === all.length, () => `${at()}: overlapping elements`);
        check(l.elements.every((e) => e.x >= 0 && e.x + l.slotW <= width && e.y >= 0 && e.y + l.slotH <= l.height), () => `${at()}: element outside a ${width}px stage`);
        l.blocks.forEach((b, j) => {
          const queue = s.queues[j];
          check(b.slots.every((slot, i) => slot.x >= 0 && slot.x + l.slotW <= width && slot.y + l.slotH <= l.height && (!i || slot.y > b.slots[i - 1].y || slot.x >= b.slots[i - 1].x + l.slotW)), () => `${at()}: slots of ${b.key} overlap or leave a ${width}px stage`);
          check(l.elements.filter((e) => e.where === b.key).every((e) => e.x === b.slots[e.index].x && e.y === b.slots[e.index].y), () => `${at()}: ${b.key} drawn wrong`);
          check(Boolean(b.ring) === Boolean(queue.ring) && (!b.ring || (b.ring.leftX >= 0 && b.ring.right <= width && b.ring.labelX >= (queue.bothEnds ? 108 : 92) && b.ring.labelX <= width - (queue.bothEnds ? 108 : 92) && b.ring.bottom + 9 <= l.height)), () => `${at()}: ring of ${b.key} leaves a ${width}px stage`);
          for (const [t, index] of [[b.frontTag, queue.front], [b.rearTag, queue.rear]]) {
            check(index < 0 ? t === null : t.index === index && t.x === b.slots[index].x + l.slotW / 2 && t.slotY === b.slots[index].y && t.x >= 20 && t.x + 20 <= width, () => `${at()}: FRONT or REAR of ${b.key} drawn wrong at ${width}px`);
          }
        });
      }
    });

    const end = states[last];
    check(!end.pending && end.queues.slice(1).every((x) => x.size === 0), `${tag}: unfinished at the end`);
    const out = slotOrder(end.queues[0], end.capacity).map((i) => end.queues[0].slots[i].value);
    check(same(end.result.values, out), `${tag}: result is not the final queue`);
    return { end, states, out, legend };
  }

  function report(seconds) {
    kit.failures.forEach((f) => console.log(`FAIL ${f}`));
    console.log(`${kit.runs} runs, ${kit.states} states (${kit.partial} in progress), ${kit.checks} checks: ${kit.checks - kit.failed} passed, ${kit.failed} failed, 0 skipped (${seconds.toFixed(1)} s)`);
    process.exit(kit.failed ? 1 : 0);
  }
  return Object.assign(kit, { check, verify, report });
}

/* Repeatable random numbers: rnd(n) is a whole number from 0 to n - 1. */
export function seeded(seed) {
  let x = seed;
  return (n) => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor((x / 2147483648) * n); };
}
