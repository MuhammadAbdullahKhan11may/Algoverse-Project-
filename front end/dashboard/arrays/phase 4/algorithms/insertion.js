import { MAX_SIZE } from '../../phase 1/utils/arrayValidation.js';

/*
 * Array insertion engine (Phase 4): insert at the beginning, at the end, or at an index.
 * This is the array operation, not Phase 3's Insertion Sort.
 *
 * The model is a fixed-capacity array, exactly like the C++ code:
 *
 *   int arr[CAPACITY];  int n;     // CAPACITY = 20 (the dashboard's maximum array size)
 *
 * The visualization shows n + 1 positions: the n elements plus the free slot at index n.
 * The engine performs the real operation step by step on that storage and records one
 * execution state after every operation the C++ / Python code performs:
 *
 *   ready → capacity check → (index check) → grow by one → shift … shift → loop ends → place → print
 *   (insert at end: ready → capacity check → locate index n → place → print; nothing shifts)
 *
 * Every state has the core shape Phases 1–3 use (step, phase, title, explanation, summary,
 * line, relatedLines, facts, watch, codeCaption, output, stats), so the shared
 * PlaybackControls, ExecutionSteps and CodeViewer work unchanged, plus:
 *
 *   operation         'beginning' | 'end' | 'index'
 *   original          the input array (never mutated)
 *   value, target     the value being inserted and its target index
 *   array, ids        value / stable element id per position 0..n (null = empty position;
 *                     the new element's id is 'new')
 *   cells             visual status per position (see CELL_STATUS)
 *   pointers          [{ id, label, index }]: the loop variable i and the target position
 *   banner            the operation in symbols (shift) or a short note
 *   vars              program variables [{ label, value }]
 *   view              { value, inserted, target, moves[], originalSize, size }
 *   stats             { shifts, shiftsNeeded, originalSize, size, inserted, totalSteps }
 *   result            { original, updated, value, index, shifts } on the final state
 *
 * Shifts are counted from executed arr[i] = arr[i - 1] operations only, so every
 * number rewinds correctly when the user steps backwards.
 */

export const CAPACITY = MAX_SIZE;
export const OPERATION_IDS = ['beginning', 'end', 'index'];
export const OPERATION_LABELS = { beginning: 'Insert at Beginning', end: 'Insert at End', index: 'Insert at Index' };

/*
 * stay      before the target index: never moves
 * waiting   at or after the target index: still has to shift right
 * shifting  shifted by this step
 * shifted   already shifted earlier (now one index higher)
 * inserted  the new element
 * done      final state: every original element in its final place
 * capacity  the unused slot at index n (fixed-capacity storage, not part of the array yet)
 * gap       an empty position that is part of the array
 * target    the empty target position, ready for the new value
 */
export const CELL_STATUS = ['stay', 'waiting', 'shifting', 'shifted', 'inserted', 'done', 'capacity', 'gap', 'target'];

export const fmt = (values) => `[${values.map((v) => (v == null ? '_' : v)).join(', ')}]`;
export const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;

/* The index the new value ends up at. */
export function targetIndexFor(operation, n, index) {
  if (operation === 'beginning') return 0;
  if (operation === 'end') return n;
  return index;
}

/* Expected result, computed independently of the step engine. */
export const insertedArray = (values, target, value) => [...values.slice(0, target), value, ...values.slice(target)];

/* True when the operation can run: 1..CAPACITY - 1 integers, an integer value and (for 'index') 0 <= index <= n. */
export function canInsert(operation, values, value, index) {
  if (!OPERATION_IDS.includes(operation)) return false;
  if (!Array.isArray(values) || values.length === 0 || values.length >= CAPACITY) return false;
  if (!values.every(Number.isInteger) || !Number.isInteger(value)) return false;
  if (operation === 'index' && !(Number.isInteger(index) && index >= 0 && index <= values.length)) return false;
  return true;
}

export function generateInsertStates(operation, values, value, index = null) {
  if (!canInsert(operation, values, value, index)) return [];

  const n = values.length;
  const t = targetIndexFor(operation, n, index);
  const original = [...values];
  const expected = insertedArray(original, t, value);
  const label = OPERATION_LABELS[operation];
  const atIndex = operation === 'index';
  const atEnd = operation === 'end';
  const idxName = atIndex ? 'index' : '0'; // what the C++ / Python loop compares i with

  // Storage: n elements plus the free capacity slot at index n.
  const items = [...original.map((v, id) => ({ id, v })), null];
  const newItem = { id: 'new', v: value };
  const shiftsNeeded = n - t;
  const moves = original.map((v, k) => ({ value: v, from: k, to: k + 1 })).filter((m) => m.from >= t);

  let size = n; // n in C++, len(arr) in Python
  let grown = false; // index n is part of the array (n++ / append) or still free capacity
  let shifts = 0;
  let inserted = false;
  let complete = false;
  let i = null; // the loop variable
  let pos = null; // insert at end: pos = n
  let targetShown = operation !== 'end'; // the target pointer appears once the position is known
  const shiftedIds = new Set();
  const states = [];

  const cells = ({ shifting = null, targetFree = false } = {}) => items.map((x, k) => {
    if (x == null) {
      if (targetFree && k === t) return 'target';
      if (k === n && !grown) return 'capacity';
      return 'gap';
    }
    if (x.id === 'new') return 'inserted';
    if (complete) return 'done';
    if (k === shifting) return 'shifting';
    if (shiftedIds.has(x.id)) return 'shifted';
    return x.id >= t ? 'waiting' : 'stay';
  });

  const pointers = ({ showI = true } = {}) => {
    const list = [];
    if (showI && i != null) list.push({ id: 'i', label: 'i', index: i });
    if (targetShown && !complete) list.push({ id: 'target', label: atEnd ? 'pos' : atIndex ? 'index' : 'target', index: t });
    return list;
  };

  const vars = () => {
    const list = [{ label: 'size', value: size }, { label: 'value', value }];
    if (atIndex) list.push({ label: 'index', value: t });
    if (atEnd) list.push({ label: 'pos', value: pos ?? '—' });
    else list.push({ label: 'i', value: i ?? '—' });
    return list;
  };

  const view = () => ({
    value,
    inserted,
    target: t,
    originalSize: n,
    size,
    moves: moves.map((m) => ({ ...m, status: shiftedIds.has(m.from) ? 'done' : 'waiting' })),
  });

  // The array as the program sees it: positions 0..size-1.
  const visible = () => items.slice(0, size).map((x) => (x ? x.v : null));

  function push(f) {
    const state = {
      operation,
      label,
      n,
      original,
      value,
      target: t,
      step: states.length,
      phase: f.phase,
      title: f.title,
      explanation: f.explanation,
      summary: f.summary,
      next: f.next ?? null,
      array: items.map((x) => (x ? x.v : null)),
      ids: items.map((x) => (x ? x.id : null)),
      cells: f.cells ?? cells(),
      bands: null,
      pointers: f.pointers ?? pointers(),
      banner: f.banner ?? null,
      vars: vars(),
      view: view(),
      line: f.line,
      relatedLines: f.related ?? [],
      output: f.output ?? '',
      outcome: f.outcome ?? null,
      result: f.result ?? null,
      codeCaption: `${label} · value ${value}${atIndex ? ` at index ${t}` : ''}`,
      stats: { shifts, shiftsNeeded, originalSize: n, size, inserted, totalSteps: 0 },
    };

    const facts = [{ label: 'Operation', value: f.operation }];
    if (f.indexes != null) facts.push({ label: 'Indexes', value: f.indexes });
    if (f.condition) {
      facts.push({
        label: 'Condition',
        value: `${f.condition.text} → ${f.condition.result}`,
        tone: f.condition.result ? 'is-true' : 'is-false',
      });
    }
    if (f.action) facts.push({ label: f.action.label, value: f.action.value });
    state.vars.forEach((v) => facts.push({ label: v.label, value: String(v.value) }));
    facts.push({ label: 'Current array', value: fmt(visible()) });
    if (f.next) facts.push({ label: 'Next', value: f.next });
    state.facts = facts;

    const watch = state.vars.map((v) => ({ label: v.label, value: v.value }));
    if (f.condition) {
      watch.push({
        label: f.condition.code,
        value: `${f.condition.text} → ${f.condition.result}`,
        tone: f.condition.result ? 'is-true' : 'is-false',
        wide: true,
      });
    } else if (f.action) {
      watch.push({ label: f.action.label.toLowerCase(), value: f.action.value, wide: true });
    }
    state.watch = watch;

    states.push(state);
  }

  /* ---------------- Ready ---------------- */
  const where = atEnd ? 'at the end' : `at index ${t}`;
  let plan;
  if (operation === 'beginning') {
    plan =
      `Insert ${value} at the beginning of ${fmt(original)}. Index 0 is taken by ${original[0]}, so ${n === 1 ? 'that element' : `all ${n} elements`} must first move one position to the right. ` +
      'The shifting starts with the last element, so no value is overwritten before it has been copied. ' +
      `Then ${value} goes into index 0 and the array grows from ${n} to ${n + 1} elements.`;
  } else if (atEnd) {
    plan =
      `Insert ${value} at the end of ${fmt(original)}. The last element, ${original[n - 1]}, is at index ${n - 1}, so the first free position is index ${n}. ` +
      `No existing element has to move: ${value} is written straight into index ${n} and the array grows from ${n} to ${n + 1} elements.`;
  } else if (t < n) {
    plan =
      `Insert ${value} at index ${t} of ${fmt(original)}. Index ${t} holds ${original[t]}, so the ${plural(n - t, 'element')} from index ${t} onward ${fmt(original.slice(t))} must each move one position to the right, starting with the last one. ` +
      `Elements before index ${t} stay where they are. Then ${value} goes into index ${t} and the array grows from ${n} to ${n + 1} elements.`;
  } else {
    plan =
      `Insert ${value} at index ${t} of ${fmt(original)}. Index ${t} is the array's length, the position right after the last element, so this works exactly like inserting at the end: ` +
      `no element has to move. ${value} goes into index ${t} and the array grows from ${n} to ${n + 1} elements.`;
  }
  push({
    phase: 'ready',
    title: 'Ready to Insert',
    explanation: `${plan} Press Play or Next Step to begin.`,
    summary: `Insert ${value} ${operation === 'beginning' ? 'at the beginning' : where}`,
    line: 'call',
    related: ['array', 'size', 'value', 'indexVar'],
    operation: 'Not started',
    next: 'Check that the array has room for one more element',
  });

  /* ---------------- Capacity check ---------------- */
  push({
    phase: 'check',
    title: 'Check the Capacity',
    explanation:
      `Before inserting, the code makes sure there is room. The array holds ${plural(n, 'element')} and its capacity is ${CAPACITY}, so size == CAPACITY is ${n} == ${CAPACITY}, which is false. ` +
      `There is space for one more element, so the insertion continues. The dashed slot at index ${n} is that free space.`,
    summary: `${n} of ${CAPACITY} used → room for one more`,
    banner: { kind: 'text', text: `Capacity check: ${n} of ${CAPACITY} positions used, so there is room for one more element.` },
    condition: { code: 'size == CAPACITY', text: `${n} == ${CAPACITY}`, result: false },
    line: 'checkFull',
    operation: 'Check the capacity',
    next: atIndex ? `Check that index ${t} is valid` : atEnd ? 'Find the first free position' : 'Grow the array by one position',
  });

  if (atIndex) {
    push({
      phase: 'check',
      title: 'Check the Index',
      explanation:
        `A valid insertion index is between 0 and n = ${n}, inclusive (n itself means "right after the last element"). ` +
        `The condition index < 0 || index > n is ${t} < 0 || ${t} > ${n}, which is false, so index ${t} is accepted.` +
        (t === n ? ` Because the index equals n, this insertion behaves exactly like inserting at the end.` : ''),
      summary: `0 ≤ ${t} ≤ ${n} → index is valid`,
      banner: { kind: 'text', text: `Index ${t} is valid: 0 ≤ ${t} ≤ ${n}.` },
      condition: { code: 'index < 0 || index > n', text: `${t} < 0 || ${t} > ${n}`, result: false },
      line: 'checkIndex',
      operation: 'Check the index',
      indexes: `${t}`,
      next: 'Grow the array by one position',
    });
  }

  if (atEnd) {
    /* ---------------- End: locate, place ---------------- */
    pos = n;
    targetShown = true;
    push({
      phase: 'locate',
      title: 'Find the First Free Position',
      explanation:
        `The last element, ${original[n - 1]}, is at index ${n - 1}, so the first free position is index n = ${n} (pos = n). ` +
        'Nothing is stored there yet, so no existing element has to move. That is why inserting at the end needs no shifting at all.',
      summary: `pos = n = ${n} (no shifting needed)`,
      cells: cells({ targetFree: true }),
      banner: { kind: 'text', text: `pos = n = ${n}: the position right after the last element is free, so nothing has to shift.` },
      action: { label: 'Position', value: `pos = n = ${n}` },
      line: 'locate',
      operation: 'Find the first free position',
      indexes: `${n}`,
      next: `Write ${value} into index ${n}`,
    });

    items[n] = newItem;
    inserted = true;
    size = n + 1;
    grown = true;
    push({
      phase: 'insert',
      title: `Insert ${value} at Index ${n}`,
      explanation:
        `arr[${n}] = ${value} writes the new value right after ${original[n - 1]}, and the size grows from ${n} to ${n + 1} (C++: n++; in Python, append() does both in one call). ` +
        `No existing element moved, so every element keeps its index. The array is now ${fmt(expected)}.`,
      summary: `arr[${n}] = ${value}`,
      banner: { kind: 'text', tone: 'done', text: `${value} inserted at index ${n}. Elements shifted: 0.` },
      action: { label: 'Insert', value: `arr[${n}] = ${value}` },
      line: 'place',
      related: ['grow'],
      operation: 'Insert the value',
      indexes: `${n}`,
      next: 'Print the updated array',
    });
  } else {
    /* ---------------- Beginning / index: grow, shift, place ---------------- */
    size = n + 1;
    grown = true;
    push({
      phase: 'grow',
      title: 'Make Room for One More',
      explanation:
        `The array grows by one position (C++: n++, Python: arr.append(None)). It now has ${n + 1} positions, indexes 0–${n}, and the new last position, index ${n}, is still empty.` +
        (t < n
          ? ` Shifting starts there: each element moves one place right, from the last one (index ${n - 1}) back to index ${t}.`
          : ` The target index is ${t}, which is exactly this empty position, so nothing has to shift.`),
      summary: `Size ${n} → ${n + 1}: index ${n} is empty`,
      banner: { kind: 'text', text: `Size ${n} → ${n + 1}: index ${n} is a new, empty position.` },
      action: { label: 'Grow', value: `size ${n} → ${n + 1}` },
      line: 'grow',
      operation: 'Grow the array by one',
      indexes: `${n}`,
      next: t < n ? `Shift ${original[n - 1]} from index ${n - 1} to index ${n}` : `Check the loop condition i > ${idxName}`,
    });

    for (let k = n; k > t; k -= 1) {
      i = k;
      const moved = items[k - 1];
      items[k] = moved;
      items[k - 1] = null;
      shifts += 1;
      shiftedIds.add(moved.id);
      const first = k === n;
      const last = k - 1 === t;
      push({
        phase: 'shift',
        title: `Shift ${moved.v} Right`,
        explanation:
          `i = ${k}: arr[${k}] = arr[${k - 1}] copies ${moved.v} from index ${k - 1} to index ${k}.` +
          (first ? ' The last element moves first, so nothing is overwritten before it has been copied.' : '') +
          ` Index ${k - 1} is now free to receive the next value.` +
          (first ? ` (In memory it still holds the old copy of ${moved.v} until it is overwritten, so it is shown as free.)` : '') +
          (last
            ? ` That was the last shift: index ${t} is free.`
            : ` Next, i decreases to ${k - 1} and ${items[k - 2].v} moves from index ${k - 2} to index ${k - 1}.`),
        summary: `Shift ${moved.v}: index ${k - 1} → ${k}`,
        cells: cells({ shifting: k }),
        banner: {
          kind: 'shift',
          left: { label: `arr[${k - 1}]`, value: moved.v },
          right: { label: `arr[${k}]`, value: moved.v },
          verdict: `Index ${k - 1} → ${k}`,
          tone: 'swap',
        },
        condition: { code: `i > ${idxName}`, text: `${k} > ${t}`, result: true },
        line: 'shift',
        related: ['loop'],
        operation: 'Shift one position right',
        indexes: `${k - 1} → ${k}`,
        next: last ? 'The loop condition is checked again' : `Shift ${items[k - 2].v} from index ${k - 2} to index ${k - 1}`,
      });
    }

    i = t;
    push({
      phase: 'loopEnd',
      title: shifts ? `Index ${t} Is Free` : 'Nothing to Shift',
      explanation:
        (shifts
          ? `i is now ${t}, so the loop condition i > ${idxName} is ${t} > ${t}, which is false: the shifting stops. ` +
            `All ${plural(shifts, 'element')} from the old index ${t} onward moved one position right, and index ${t} is free for ${value}.`
          : `The loop starts at i = ${t}, the target index itself, so the condition i > ${idxName} is ${t} > ${t}, which is false and the loop body never runs. ` +
            `No element sits at or after index ${t}, so nothing has to move: index ${t} is already free for ${value}.`),
      summary: `Loop ends (${t} > ${t} is false)`,
      cells: cells({ targetFree: true }),
      banner: { kind: 'text', text: `Loop ends at i = ${t}: index ${t} is free for ${value}.` },
      condition: { code: `i > ${idxName}`, text: `${t} > ${t}`, result: false },
      line: 'loop',
      operation: 'Stop shifting',
      indexes: `${t}`,
      next: `Write ${value} into index ${t}`,
    });

    items[t] = newItem;
    inserted = true;
    const before = t > 0 ? items[t - 1].v : null;
    const after = t < n ? items[t + 1].v : null;
    push({
      phase: 'insert',
      title: `Insert ${value} at Index ${t}`,
      explanation:
        `arr[${t}] = ${value} writes the new value into the free position. ` +
        (before == null ? `${value} is now the first element` : `It now sits after ${before}`) +
        (after == null ? '.' : `${before == null ? ', followed by' : ', before'} ${after}, which moved to index ${t + 1}.`) +
        ` The array holds ${n + 1} elements: ${fmt(expected)}.`,
      summary: `arr[${t}] = ${value}`,
      pointers: pointers({ showI: false }),
      banner: { kind: 'text', tone: 'done', text: `${value} inserted at index ${t}. Elements shifted: ${shifts}.` },
      action: { label: 'Insert', value: `arr[${t}] = ${value}` },
      line: 'place',
      operation: 'Insert the value',
      indexes: `${t}`,
      next: 'Print the updated array',
    });
    i = null;
  }

  /* ---------------- Complete ---------------- */
  complete = true;
  const updated = items.map((x) => x.v);
  push({
    phase: 'complete',
    outcome: 'inserted',
    title: 'Insertion Complete',
    explanation:
      `${label}: ${value} is at index ${t} and the array grew from ${n} to ${n + 1} elements. ` +
      (shifts === 0
        ? 'No element had to move. '
        : `${plural(shifts, 'element')} shifted one position right${shifts === n ? ' (every element)' : ''}, so each of them now has an index one higher. `) +
      `The program prints the updated array: ${fmt(updated)}.`,
    summary: `Updated: ${fmt(updated)}`,
    banner: { kind: 'text', tone: 'done', text: `Updated array: ${fmt(updated)}` },
    line: 'print',
    related: ['call'],
    operation: 'Print the updated array',
    output: `Array after insertion: ${updated.join(' ')}`,
    result: { original, updated, value, index: t, shifts },
    next: 'Finished',
  });

  const totalSteps = states.length - 1;
  states.forEach((s) => { s.stats.totalSteps = totalSteps; });
  return states;
}
