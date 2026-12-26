import { MAX_SIZE } from '../../phase 1/utils/arrayValidation.js';

/*
 * Array deletion engine (Phase 5): delete at the beginning, at the end, at an index, or
 * the first occurrence of a value.
 *
 * The model is a fixed-capacity array, exactly like the C++ code:
 *
 *   int arr[CAPACITY];  int n;     // CAPACITY = 20 (the dashboard's maximum array size)
 *
 * The visualization shows the n positions of the original array. The engine performs the
 * real operation step by step on that storage and records one execution state after every
 * operation the C++ / Python code performs:
 *
 *   beginning / index:  ready → empty check → (index check) → select → shift … shift → loop ends → shrink → report → print
 *   end:                ready → empty check → select → shrink → report → print           (nothing shifts)
 *   value:              ready → empty check → pos = -1 → compare … compare (match) → found → found check
 *                       → shift … shift → loop ends → shrink → report → print
 *
 * Every state has the core shape Phases 1–4 use (step, phase, title, explanation, summary,
 * line, relatedLines, facts, watch, codeCaption, output, stats), so the shared
 * PlaybackControls, ExecutionSteps and CodeViewer work unchanged, plus:
 *
 *   operation         'beginning' | 'end' | 'index' | 'value'
 *   original          the input array (never mutated)
 *   target            the value to delete (Delete by Value) or null
 *   array, ids        value / stable element id per position 0..n-1 (null = free position)
 *   cells             visual status per position (see CELL_STATUS)
 *   pointers          [{ id, label, index }]: the loop variable i and the deletion position
 *   banner            the operation in symbols (compare, shift) or a short note
 *   vars              program variables [{ label, value }]
 *   view              { index, deletedValue, selected, removed, removedId, moves[], ... }
 *   stats             { comparisons, shifts, originalSize, size, removed, ... totalSteps }
 *   result            { original, updated, deletedValue, index, shifts, comparisons, duplicates } on the final state
 *
 * Comparisons and shifts are counted from executed operations only, so every number
 * rewinds correctly when the user steps backwards. Delete by Value only runs when the
 * value is in the array: a missing value is reported by the input validation instead,
 * so the previous visualization stays on screen.
 */

export const CAPACITY = MAX_SIZE;
export const OPERATION_IDS = ['beginning', 'end', 'index', 'value'];
export const OPERATION_LABELS = {
  beginning: 'Delete at Beginning', end: 'Delete at End', index: 'Delete at Index', value: 'Delete by Value',
};

/*
 * idle      Delete by Value: not compared yet
 * checking  Delete by Value: being compared with the target
 * checked   Delete by Value: compared earlier, not a match (keeps its index)
 * stay      before the deletion index: never moves
 * deleting  the element selected for deletion
 * waiting   after the deletion index: still has to shift left
 * shifting  shifted by this step
 * shifted   already shifted earlier (now one index lower)
 * gap       a free position inside the array (its old value has already been copied left)
 * capacity  the position the array no longer uses after it shrank (fixed-capacity storage)
 * done      final state: every remaining element in its final place
 */
export const CELL_STATUS = ['idle', 'checking', 'checked', 'stay', 'deleting', 'waiting', 'shifting', 'shifted', 'gap', 'capacity', 'done'];

export const fmt = (values) => `[${values.map((v) => (v == null ? '_' : v)).join(', ')}]`;
export const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/* The index of the element that is deleted (-1: Delete by Value without a match). */
export function targetIndexFor(operation, values, index, target) {
  if (operation === 'beginning') return 0;
  if (operation === 'end') return values.length - 1;
  if (operation === 'index') return index;
  return values.indexOf(target);
}

/* Expected result, computed independently of the step engine. */
export const deletedArray = (values, t) => [...values.slice(0, t), ...values.slice(t + 1)];

/* True when the operation can run: 1..CAPACITY integers, a valid index (0..n-1) or a value that is in the array. */
export function canDelete(operation, values, index = null, target = null) {
  if (!OPERATION_IDS.includes(operation)) return false;
  if (!Array.isArray(values) || values.length === 0 || values.length > CAPACITY) return false;
  if (!values.every(Number.isInteger)) return false;
  if (operation === 'index' && !(Number.isInteger(index) && index >= 0 && index < values.length)) return false;
  if (operation === 'value' && !(Number.isInteger(target) && values.includes(target))) return false;
  return true;
}

export function generateDeleteStates(operation, values, index = null, target = null) {
  if (!canDelete(operation, values, index, target)) return [];

  const n = values.length;
  const t = targetIndexFor(operation, values, index, target);
  const original = [...values];
  const label = OPERATION_LABELS[operation];
  const atIndex = operation === 'index';
  const atEnd = operation === 'end';
  const byValue = operation === 'value';
  const deletedValue = original[t];
  const markLabel = { beginning: 'del', end: 'last', index: 'index', value: 'pos' }[operation];

  const items = original.map((v, id) => ({ id, v }));
  const shiftsNeeded = n - 1 - t;
  const comparisonsNeeded = byValue ? t + 1 : 0;
  const moves = original.map((v, k) => ({ value: v, from: k, to: k - 1 })).filter((m) => m.from > t);
  const duplicates = byValue ? original.map((v, k) => (v === target && k > t ? k : null)).filter((k) => k != null) : [];

  let size = n; // n in C++, len(arr) in Python
  let known = !byValue; // the deletion index is known (Delete by Value: once the match is found)
  let selected = false; // the element to delete has been identified
  let removed = false; // it has left the array (overwritten by the first shift, or dropped by the shrink)
  let complete = false;
  let shifts = 0;
  let comparisons = 0;
  let i = null; // the loop variable (search loop or shift loop)
  let pos = byValue ? null : undefined; // Delete by Value: pos (-1 until the match is found)
  let deletedVar = null; // the `deleted` variable (beginning / end / index)
  let searchedTo = -1; // Delete by Value: highest index compared so far
  let printed = ''; // program output so far
  const shiftedIds = new Set();
  const states = [];

  const cells = ({ shifting = null, checking = null } = {}) => items.map((x, k) => {
    if (k >= size) return 'capacity';
    if (x == null) return 'gap';
    if (complete) return 'done';
    if (k === shifting) return 'shifting';
    if (shiftedIds.has(x.id)) return 'shifted';
    if (selected && !removed && x.id === t) return 'deleting';
    if (k === checking) return 'checking';
    if (byValue && x.id <= searchedTo) return 'checked';
    if (byValue && !known) return 'idle';
    return x.id > t ? 'waiting' : 'stay';
  });

  const pointers = ({ showI = true } = {}) => {
    const out = [];
    if (showI && i != null && i < size) out.push({ id: 'i', label: 'i', index: i });
    // index / pos are variables, shown while their position is still part of the array;
    // beginning / end mark the element only until it has left the array.
    const mark = !complete && t < size && (atIndex || (byValue && known) || (selected && !removed));
    if (mark) out.push({ id: 'del', label: markLabel, index: t });
    return out;
  };

  const vars = () => {
    const out = [{ label: 'size', value: size }];
    if (atIndex) out.push({ label: 'index', value: t });
    if (byValue) {
      out.push({ label: 'target', value: target });
      out.push({ label: 'pos', value: pos ?? '—' });
    } else {
      out.push({ label: 'deleted', value: deletedVar ?? '—' });
    }
    if (!atEnd) out.push({ label: 'i', value: i ?? '—' });
    return out;
  };

  const view = () => ({
    index: known ? t : null,
    deletedValue: known ? deletedValue : null,
    target,
    selected,
    removed,
    removedId: removed ? t : null,
    originalSize: n,
    size,
    duplicates: known ? duplicates : [],
    moves: known
      ? moves.map((m) => ({ ...m, status: shiftedIds.has(m.from) ? 'done' : 'waiting', duplicate: byValue && m.value === target }))
      : [],
  });

  // The array as the program sees it: positions 0..size-1.
  const visible = () => items.slice(0, size).map((x) => (x ? x.v : null));

  function push(f) {
    const state = {
      operation,
      label,
      n,
      original,
      target: byValue ? target : null,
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
      removedValue: removed ? deletedValue : null,
      line: f.line,
      relatedLines: f.related ?? [],
      output: f.output ?? printed,
      outcome: f.outcome ?? null,
      result: f.result ?? null,
      codeCaption: `${label}${atIndex ? ` · index ${t}` : byValue ? ` · value ${target}` : ''}`,
      stats: {
        comparisons,
        comparisonsNeeded,
        shifts,
        shiftsNeeded,
        originalSize: n,
        size,
        removed,
        deletedIndex: known ? t : null,
        deletedValue: known ? deletedValue : null,
        totalSteps: 0,
      },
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
  const after = original.slice(t + 1);
  const shrinkText = `the array shrinks from ${n} to ${n - 1} element${n - 1 === 1 ? '' : 's'}`;
  let plan;
  if (operation === 'beginning') {
    plan = n === 1
      ? `Delete the first element of ${fmt(original)}. arr[0] = ${deletedValue} is the only element, so nothing else has to move: ${shrinkText}.`
      : `Delete the first element of ${fmt(original)}. arr[0] = ${deletedValue} is removed, and the ${plural(n - 1, 'element')} after it ${fmt(after)} each move one position to the left, starting with index 1, to close the gap. Then ${shrinkText}.`;
  } else if (atEnd) {
    plan = `Delete the last element of ${fmt(original)}. arr[${t}] = ${deletedValue} is removed simply by shrinking the array: nothing comes after it, so no element has to move and ${shrinkText}.`;
  } else if (atIndex) {
    plan = t < n - 1
      ? `Delete the element at index ${t} of ${fmt(original)}: arr[${t}] = ${deletedValue}. The ${plural(n - 1 - t, 'element')} after it ${fmt(after)} each move one position to the left, starting with index ${t + 1}, to close the gap.` +
        `${t > 0 ? ` Elements before index ${t} stay where they are.` : ' Index 0 is the first element, so this works exactly like Delete at Beginning.'} Then ${shrinkText}.`
      : `Delete the element at index ${t} of ${fmt(original)}: arr[${t}] = ${deletedValue}. Index ${t} is the last index${n === 1 ? ' (the only element)' : ''}, so this works exactly like Delete at End: nothing has to move and ${shrinkText}.`;
  } else {
    const count = original.filter((v) => v === target).length;
    plan =
      `Delete the first occurrence of ${target} in ${fmt(original)}. Its position is not known yet: the search starts at index 0 and compares each element with ${target}, from left to right, until one matches. ` +
      (count > 1 ? `${target} appears ${count} times in this array; only the first occurrence the search reaches is deleted, the others stay. ` : '') +
      `Then the elements after the match shift one position left and ${shrinkText}.`;
  }
  push({
    phase: 'ready',
    title: 'Ready to Delete',
    explanation: `${plan} Press Play or Next Step to begin.`,
    summary: byValue ? `Delete the first ${target}` : `Delete arr[${t}] = ${deletedValue}`,
    line: 'call',
    related: ['array', 'size', 'indexVar', 'targetVar'],
    operation: 'Not started',
    next: 'Check that the array is not empty',
  });

  /* ---------------- Empty check ---------------- */
  push({
    phase: 'check',
    title: 'Check That the Array Is Not Empty',
    explanation:
      `Deleting needs at least one element. The array holds ${plural(n, 'element')}, so size == 0 is ${n} == 0, which is false. ` +
      'There is something to delete, so the deletion continues.',
    summary: `${n} == 0 is false → not empty`,
    banner: { kind: 'text', text: `Empty check: the array holds ${plural(n, 'element')}, so there is something to delete.` },
    condition: { code: 'size == 0', text: `${n} == 0`, result: false },
    line: 'checkEmpty',
    operation: 'Check the array is not empty',
    next: atIndex ? `Check that index ${t} is valid` : byValue ? 'Start the search: pos = -1' : `Select the element at index ${t}`,
  });

  if (atIndex) {
    let note = '';
    if (n === 1) note = ' Index 0 is the only element, so nothing will shift.';
    else if (t === 0) note = ' Index 0 is the first element: this deletion behaves exactly like Delete at Beginning.';
    else if (t === n - 1) note = ` Index ${t} = n − 1 is the last element: this deletion behaves exactly like Delete at End, so nothing will shift.`;
    push({
      phase: 'check',
      title: 'Check the Index',
      explanation:
        `A valid deletion index points at an existing element: 0 to n − 1 = ${n - 1}. ` +
        `The condition index < 0 || index >= size is ${t} < 0 || ${t} >= ${n}, which is false, so index ${t} is accepted.${note}`,
      summary: `0 ≤ ${t} ≤ ${n - 1} → index is valid`,
      banner: { kind: 'text', text: `Index ${t} is valid: 0 ≤ ${t} ≤ ${n - 1}.` },
      condition: { code: 'index < 0 || index >= size', text: `${t} < 0 || ${t} >= ${n}`, result: false },
      line: 'checkIndex',
      operation: 'Check the index',
      indexes: `${t}`,
      next: `Select the element at index ${t}`,
    });
  }

  if (byValue) {
    /* ---------------- Delete by Value: search for the first match ---------------- */
    pos = -1;
    push({
      phase: 'search',
      title: 'Start the Search',
      explanation:
        `pos = -1 means "no match found yet". The loop compares arr[0], arr[1], … with the target ${target}, from left to right, ` +
        'and stops at the first element that matches. That element is the one to delete.',
      summary: 'pos = -1 (no match yet)',
      banner: { kind: 'text', text: `Search for ${target}, starting at index 0.` },
      action: { label: 'Init', value: 'pos = -1' },
      line: 'init',
      operation: 'Start the search',
      next: `Compare arr[0] = ${original[0]} with ${target}`,
    });

    for (let k = 0; k <= t; k += 1) {
      i = k;
      comparisons += 1;
      const v = original[k];
      const match = k === t;
      push({
        phase: 'compare',
        title: match ? `Compare arr[${k}] = ${v}: Match` : `Compare arr[${k}] = ${v}`,
        explanation: match
          ? `i = ${k}: arr[${k}] == target is ${v} == ${target}, which is true. This is the first ${target} from the left, so it is the element to delete.` +
            (k > 0 ? ` The ${plural(k, 'element')} before it did not match.` : ' It matched on the very first comparison.')
          : `i = ${k}: arr[${k}] == target is ${v} == ${target}, which is false. ${v} is not the value being deleted, so it stays where it is and the search moves on to index ${k + 1}.`,
        summary: `${v} == ${target} → ${match}`,
        cells: cells({ checking: k }),
        banner: {
          kind: 'compare',
          left: { label: `arr[${k}]`, value: v },
          op: match ? '==' : '≠',
          right: { label: 'target', value: target },
          verdict: match ? 'Match: stop searching' : 'No match: keep searching',
          tone: match ? 'done' : 'keep',
        },
        condition: { code: 'arr[i] == target', text: `${v} == ${target}`, result: match },
        line: 'compare',
        related: ['search'],
        operation: 'Compare with the target',
        indexes: `${k}`,
        next: match ? `Record pos = ${k} and stop the search` : `Compare arr[${k + 1}] = ${original[k + 1]} with ${target}`,
      });
      if (!match) searchedTo = k;
    }

    pos = t;
    known = true;
    selected = true;
    searchedTo = t - 1;
    const dupText = duplicates.length
      ? ` ${target} also appears at index${duplicates.length > 1 ? 'es' : ''} ${list(duplicates)}. ${duplicates.length > 1 ? 'Those copies stay' : 'That copy stays'} in the array: Delete by Value removes only the first occurrence, and the search stopped before reaching ${duplicates.length > 1 ? 'them' : 'it'}.`
      : '';
    push({
      phase: 'found',
      title: `Found ${target} at Index ${t}`,
      explanation:
        `pos = ${t} records where the first match is, and break ends the search immediately` +
        (t < n - 1 ? `: the ${plural(n - 1 - t, 'element')} after index ${t} ${n - 1 - t === 1 ? 'is' : 'are'} never compared.` : '.') +
        dupText +
        (t < n - 1 ? ` Next, the elements after index ${t} shift one place left to close the gap.` : ` ${target} is the last element, so nothing will have to shift.`),
      summary: `pos = ${t}; stop at the first match`,
      banner: { kind: 'text', text: `First ${target} found at index ${t}: this element is deleted.` },
      action: { label: 'Found', value: `pos = ${t}` },
      line: 'found',
      operation: 'Record the match and stop',
      indexes: `${t}`,
      next: 'Check that the value was found',
    });

    i = null;
    push({
      phase: 'check',
      title: 'Check That the Value Was Found',
      explanation:
        `pos is ${t}, not -1, so the value was found and the deletion continues. ` +
        `(If no element had matched, pos would still be -1: the function would print "Value not found" and leave the array unchanged.)`,
      summary: `${t} == -1 is false → found`,
      banner: { kind: 'text', text: `pos = ${t}, so ${target} was found.` },
      condition: { code: 'pos == -1', text: `${t} == -1`, result: false },
      line: 'checkFound',
      operation: 'Check the value was found',
      indexes: `${t}`,
      next: t < n - 1 ? `Shift ${original[t + 1]} from index ${t + 1} to index ${t}` : 'Check the loop condition',
    });
  } else {
    /* ---------------- Beginning / end / index: select the element ---------------- */
    deletedVar = deletedValue;
    selected = true;
    let why;
    if (n === 1) why = ' It is the only element, so nothing else has to move.';
    else if (t === n - 1) why = ' It is the last element: nothing comes after it, so no element has to move.';
    else why = ` The ${plural(n - 1 - t, 'element')} after index ${t} will each move one place left to close the gap it leaves.`;
    push({
      phase: 'select',
      title: `Select ${deletedValue} at Index ${t}`,
      explanation: `deleted = arr[${t}] saves the element being removed, ${deletedValue}, so it can be reported at the end.${why}`,
      summary: `deleted = arr[${t}] = ${deletedValue}`,
      banner: { kind: 'text', text: `arr[${t}] = ${deletedValue} is the element to delete.` },
      action: { label: 'Select', value: `deleted = arr[${t}] = ${deletedValue}` },
      line: 'select',
      operation: 'Select the element to delete',
      indexes: `${t}`,
      next: atEnd ? `Shrink the array from ${n} to ${n - 1}` : t < n - 1 ? `Shift ${original[t + 1]} from index ${t + 1} to index ${t}` : 'Check the loop condition',
    });
  }

  if (!atEnd) {
    /* ---------------- Shift the later elements left ---------------- */
    for (let k = t; k < n - 1; k += 1) {
      i = k;
      const first = k === t;
      const last = k === n - 2;
      if (first) removed = true; // arr[t] = arr[t + 1] overwrites the deleted element
      const moved = items[k + 1];
      items[k] = moved;
      items[k + 1] = null;
      shifts += 1;
      shiftedIds.add(moved.id);
      push({
        phase: 'shift',
        title: `Shift ${moved.v} Left`,
        explanation:
          `i = ${k}: arr[${k}] = arr[${k + 1}] copies ${moved.v} from index ${k + 1} to index ${k}.` +
          (first
            ? ` This overwrites ${deletedValue}, the element being deleted, so it is no longer in the array. Shifting left starts right after the gap and moves upward, so no value is overwritten before it has been copied.`
            : '') +
          ` Index ${k + 1} is now free to receive the next value.` +
          (first ? ` (In memory it still holds the old copy of ${moved.v} until it is overwritten, so it is shown as free.)` : '') +
          (last
            ? ` That was the last shift: the free position is index ${n - 1}, the old last index.`
            : ` Next, i increases to ${k + 1} and ${items[k + 2].v} moves from index ${k + 2} to index ${k + 1}.`),
        summary: `Shift ${moved.v}: index ${k + 1} → ${k}`,
        cells: cells({ shifting: k }),
        banner: {
          kind: 'shift',
          left: { label: `arr[${k + 1}]`, value: moved.v },
          right: { label: `arr[${k}]`, value: moved.v },
          verdict: `Index ${k + 1} → ${k}`,
          tone: 'swap',
        },
        condition: { code: 'i < size - 1', text: `${k} < ${n - 1}`, result: true },
        line: 'shift',
        related: ['loop'],
        operation: 'Shift one position left',
        indexes: `${k + 1} → ${k}`,
        next: last ? 'The loop condition is checked again' : `Shift ${items[k + 2].v} from index ${k + 2} to index ${k + 1}`,
      });
    }

    i = n - 1;
    push({
      phase: 'loopEnd',
      title: shifts ? 'Gap Closed' : 'Nothing to Shift',
      explanation: shifts
        ? `i is now ${n - 1}, so the loop condition i < size - 1 is ${n - 1} < ${n - 1}, which is false: the shifting stops. ` +
          `All ${plural(shifts, 'element')} after index ${t} moved one position left, and the last position, index ${n - 1}, is no longer needed.`
        : `The loop starts at i = ${t}, and i < size - 1 is ${t} < ${n - 1}, which is false, so the loop body never runs. ` +
          `${deletedValue} is the last element, so no element has to move.`,
      summary: `Loop ends (${n - 1} < ${n - 1} is false)`,
      banner: { kind: 'text', text: shifts ? `Loop ends at i = ${n - 1}: every later element has moved one place left.` : `Loop ends at i = ${t}: nothing has to shift.` },
      condition: { code: 'i < size - 1', text: `${n - 1} < ${n - 1}`, result: false },
      line: 'loop',
      operation: 'Stop shifting',
      indexes: `${n - 1}`,
      next: `Shrink the array from ${n} to ${n - 1}`,
    });
    i = null;
  }

  /* ---------------- Shrink: the last position is no longer part of the array ---------------- */
  const droppedHere = !removed; // nothing shifted: the shrink itself removes the deleted (last) element
  removed = true;
  items[n - 1] = null;
  size = n - 1;
  push({
    phase: 'shrink',
    title: `Shrink the Array to ${n - 1}`,
    explanation:
      `size-- (C++: n--, Python: arr.pop()) shrinks the array from ${n} to ${n - 1} element${n - 1 === 1 ? '' : 's'}. ` +
      (droppedHere
        ? `${deletedValue} was the last element, so dropping index ${n - 1} removes it. No other element moved.`
        : `Index ${n - 1} held only an old copy of ${original[n - 1]}, which has already moved to index ${n - 2}; it is now free capacity, outside the array.`) +
      (n - 1 === 0 ? ' The array is now empty.' : ''),
    summary: `Size ${n} → ${n - 1}: index ${n - 1} is free`,
    banner: { kind: 'text', text: `Size ${n} → ${n - 1}: index ${n - 1} is free.` },
    action: { label: 'Shrink', value: `size ${n} → ${n - 1}` },
    line: 'shrink',
    operation: 'Shrink the array by one',
    indexes: `${n - 1}`,
    next: 'Report the deleted value',
  });

  /* ---------------- Report ---------------- */
  printed = byValue ? `Deleted ${target} from index ${t}` : `Deleted ${deletedValue}`;
  push({
    phase: 'report',
    title: 'Report the Deleted Value',
    explanation: byValue
      ? `The function prints the deleted value, ${target}, and the index it was found at, ${t}, then returns to main.`
      : `The function prints the saved value, deleted = ${deletedValue}, then returns to main.`,
    summary: printed,
    banner: { kind: 'text', tone: 'done', text: `${deletedValue} deleted from index ${t}. Elements shifted: ${shifts}.` },
    line: 'report',
    operation: 'Print the deleted value',
    next: 'Print the updated array',
  });

  /* ---------------- Complete ---------------- */
  complete = true;
  const updated = items.slice(0, size).map((x) => x.v);
  const kept = duplicates.length
    ? `The other ${target}${duplicates.length > 1 ? 's' : ''} (originally at index${duplicates.length > 1 ? 'es' : ''} ${list(duplicates)}, now ${list(duplicates.map((k) => k - 1))}) stayed in the array, because only the first occurrence is deleted. `
    : '';
  push({
    phase: 'complete',
    outcome: 'deleted',
    title: 'Deletion Complete',
    explanation:
      `${label}: ${deletedValue} was removed from index ${t} and the array shrank from ${n} to ${n - 1} element${n - 1 === 1 ? '' : 's'}. ` +
      (byValue ? `The search needed ${plural(comparisons, 'comparison')}. ` : '') +
      (shifts === 0
        ? 'No element had to move. '
        : `${plural(shifts, 'element')} shifted one position left${shifts === n - 1 && n > 2 ? ' (every remaining element)' : ''}, so each of them now has an index one lower. `) +
      kept +
      `The program prints the updated array: ${fmt(updated)}.`,
    summary: `Updated: ${fmt(updated)}`,
    banner: { kind: 'text', tone: 'done', text: `Updated array: ${fmt(updated)}` },
    line: 'print',
    related: ['call'],
    operation: 'Print the updated array',
    output: `${printed}\n${['Array after deletion:', ...updated].join(' ')}`,
    result: { original, updated, deletedValue, index: t, shifts, comparisons, duplicates },
    next: 'Finished',
  });

  const totalSteps = states.length - 1;
  states.forEach((s) => { s.stats.totalSteps = totalSteps; });
  return states;
}
