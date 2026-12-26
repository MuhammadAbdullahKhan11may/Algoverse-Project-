/*
 * Extract Root, Delete Specific Node and Delete Last Node. The last element always fills the gap, so
 * the tree stays complete. Then Heapify Up or Heapify Down restores the heap property if needed.
 */
import { HeapRun, condition, plural } from '../execution/HeapRun.js';
import { PRINT_HEAP, buildProgram } from '../execution/program.js';
import { parentOf } from '../structures/heap.js';
import { compareBanner, siftDown, siftUp } from './heapify.js';
import { findValue } from './searching.js';

const LABELS = { root: 'Extract root', specific: 'Delete a specific node', last: 'Delete the last node' };

/* data[i] = data[size - 1]; size--. The removed element leaves both drawings. */
function fillGap(run, i) {
  const { heap } = run;
  const last = heap.size - 1;
  const gone = heap.key(i);
  const same = i === last;
  heap.data[i] = heap.data[last];
  heap.data[last] = null;
  heap.size = last;
  run.removed = { label: 'removed', key: gone };
  run.v = same ? {} : { i };
  run.step({
    line: 'rem.move',
    relatedLines: ['rem.size'],
    title: same ? `Remove ${gone}, the last element` : `Move the last element ${heap.key(i)} to index ${i}`,
    summary: `size = ${last}`,
    explanation: same
      ? `Index ${i} is the end of the array, so nothing has to fill the gap. The size is ${last} now.`
      : `The place at index ${i} must not stay empty. Taking the last element, from index ${last}, keeps the tree complete. The size is ${last} now.`,
    mark: same ? {} : { [i]: 'moving' },
    facts: [{ label: 'Removed', value: gone }, { label: 'Replacement', value: same ? 'none' : heap.key(i) }, { label: 'Size', value: last }],
  });
}

function nothing(run) {
  run.print('Nothing to delete: the heap is empty');
  run.printHeap();
  run.step({
    line: 'report',
    phase: 'complete',
    outcome: 'underflow',
    title: 'Nothing to delete',
    summary: 'heap is empty',
    explanation: 'The heap has no elements and did not change.',
    facts: [{ label: 'Size', value: 0 }],
  });
  return run.finish();
}

function report(run, gone, how) {
  const { heap, kind } = run;
  const { comparisons, swaps } = run.counters;
  run.v = {};
  run.status = {};
  run.print(`Deleted: ${gone}`);
  run.printHeap();
  run.step({
    line: 'report',
    relatedLines: ['rem.done'],
    phase: 'complete',
    title: `Deleted ${gone}`,
    summary: `heap: ${heap.keys().join(', ') || '(empty)'}`,
    explanation: `${how} ${heap.size ? `The ${plural(heap.size, 'remaining element forms', 'remaining elements form')} a valid ${kind.name}.` : 'The heap is empty now.'}`,
    facts: [{ label: 'Deleted value', value: gone }, { label: 'Comparisons', value: comparisons }, { label: 'Swaps', value: swaps }, { label: 'Size', value: heap.size }],
  });
  return run.finish();
}

function start(run, variant, explanation, facts = []) {
  run.step({
    line: 'start',
    title: LABELS[variant],
    summary: 'Ready',
    explanation: `${run.prepared()} ${explanation}`,
    facts: [...facts, { label: 'Size', value: run.heap.size }],
  });
}

function checkEmpty(run) {
  const empty = !run.heap.size;
  if (empty) {
    run.step({
      line: 'rem.empty',
      relatedLines: ['main.call'],
      cond: condition('0 == 0', true),
      title: 'The heap is empty',
      summary: 'nothing to remove',
      explanation: 'The size is 0, so there is no element to remove.',
      facts: [{ label: 'Size', value: 0 }],
    });
  }
  return empty;
}

function extractRoot(run) {
  const { heap, kind } = run;
  start(run, 'root', `The root is always the ${kind.extreme}.`);
  if (checkEmpty(run)) return nothing(run);
  const gone = heap.key(0);
  run.v = { out: gone };
  run.step({
    line: 'rem.save',
    relatedLines: ['rem.empty'],
    cond: condition(`${heap.size} == 0`, false),
    title: `Save the root, ${gone}`,
    summary: `out = ${gone}`,
    explanation: `${gone} is the ${kind.extreme} of the heap. It is kept in a variable, because its cell is about to be overwritten.`,
    mark: { 0: 'deleting' },
    facts: [{ label: kind.id === 'max' ? 'Maximum' : 'Minimum', value: gone }],
  });
  fillGap(run, 0);
  if (heap.size) siftDown(run, 0, ['rem.down']);
  const { swaps } = run.counters;
  return report(run, gone, `The ${kind.extreme} ${gone} was extracted${swaps ? `, and Heapify Down moved its replacement down with ${plural(swaps, 'swap')}` : ''}.`);
}

function deleteSpecific(run, value) {
  const { heap, kind } = run;
  start(run, 'specific', `First ${value} has to be found by linear search.`, [{ label: 'Value', value }]);
  const i = findValue(run, value, ['rem.find']);
  if (i < 0) {
    run.print(`${value} is not in the heap`);
    run.printHeap();
    run.step({
      line: 'report',
      relatedLines: ['rem.absent'],
      phase: 'complete',
      outcome: heap.size ? 'rejected' : 'underflow',
      title: `${value} was not deleted`,
      summary: 'value not found',
      explanation: heap.size ? `${value} is not in the heap, so nothing was removed.` : 'The heap is empty, so there is nothing to delete.',
      facts: [{ label: 'Comparisons', value: run.counters.comparisons }, { label: 'Size', value: heap.size }],
    });
    return run.finish();
  }
  const again = heap.keys().flatMap((k, at) => (k === value && at !== i ? [at] : []));
  run.v = { i };
  run.status = {};
  run.step({
    line: 'rem.absent',
    relatedLines: ['rem.find'],
    cond: condition(`${i} == -1`, false),
    title: `Delete ${value} at index ${i}`,
    summary: `i = ${i}`,
    explanation: again.length ? `${value} is also at index ${again.join(', ')}. Only the first one, at index ${i}, is deleted.` : `${value} was found at index ${i}.`,
    mark: { [i]: 'deleting' },
    facts: [{ label: 'Index', value: i }, { label: 'Other elements with this value', value: again.length }],
  });
  fillGap(run, i);
  let how = `${value} was the last element, so nothing else changed.`;
  if (i === heap.size) {
    run.step({
      line: 'rem.last',
      cond: condition(`${i} == ${heap.size}`, true),
      title: 'No check is needed',
      summary: 'return',
      explanation: 'The deleted element was the last one. No other element has moved, so every parent and child is still right.',
      facts: [{ label: 'Size', value: heap.size }],
    });
  } else {
    const p = parentOf(i);
    const up = i > 0 && heap.beats(i, p);
    run.v = i ? { i, p } : { i };
    run.edges = i ? [i] : [];
    if (i) run.count('comparisons');
    run.step({
      line: up ? 'rem.up' : 'rem.down',
      relatedLines: up ? ['rem.last'] : ['rem.last', 'rem.up'],
      cond: condition(i ? `${heap.key(i)} ${kind.op} ${heap.key(p)}` : 'i > 0', up),
      banner: i ? compareBanner(run, i, 'child', p, 'parent', up, up ? 'go up' : 'go down') : undefined,
      title: up ? `Heapify Up is needed for ${heap.key(i)}` : `Heapify Down checks ${heap.key(i)}`,
      summary: up ? 'siftUp(i)' : 'siftDown(i)',
      explanation: up
        ? `${heap.key(i)} is ${kind.more} than its parent ${heap.key(p)}, so it is too low in the tree. This can happen because it comes from another branch.`
        : i ? `${heap.key(i)} is not ${kind.more} than its parent ${heap.key(p)}, so the property holds above it. It can only be wrong below.` : `The root has no parent, so only its children matter.`,
      mark: { [i]: 'moving', ...(i ? { [p]: 'comparing' } : {}) },
      facts: [{ label: 'Replacement', value: heap.key(i) }, { label: 'Parent', value: i ? heap.key(p) : 'none' }, { label: 'Direction', value: up ? 'up' : 'down' }],
    });
    run.edges = [];
    if (up) siftUp(run, i, ['rem.up']); else siftDown(run, i, ['rem.down']);
    const { swaps } = run.counters;
    how = `Heapify ${up ? 'Up' : 'Down'} ${swaps ? `restored the heap property with ${plural(swaps, 'swap')}` : 'found nothing to change'}.`;
  }
  return report(run, value, how);
}

function deleteLast(run) {
  const { heap } = run;
  start(run, 'last', 'The last element is the one at index size - 1, at the right end of the lowest level.');
  if (checkEmpty(run)) return nothing(run);
  const at = heap.size - 1;
  const gone = heap.key(at);
  run.v = { out: gone };
  run.step({
    line: 'rem.save',
    relatedLines: ['rem.empty'],
    cond: condition(`${heap.size} == 0`, false),
    title: `The last element is ${gone}`,
    summary: `out = ${gone}`,
    explanation: `It is at index ${heap.size} - 1 = ${at}. It is a leaf, so no element depends on it.`,
    mark: { [at]: 'deleting' },
    facts: [{ label: 'Index', value: at }, { label: 'Value', value: gone }],
  });
  heap.data[at] = null;
  heap.size = at;
  run.removed = { label: 'removed', key: gone };
  run.step({
    line: 'rem.size',
    title: `Remove ${gone}: size = ${at}`,
    summary: `size = ${at}`,
    explanation: 'Reducing the size takes the cell out of the heap. All other elements keep their index, their parent and their children, so no heapify is needed.',
    facts: [{ label: 'Size', value: at }],
  });
  return report(run, gone, `${gone} was removed in O(1), without any comparison.`);
}

export function deleteStates(variant, values, { value }, kind) {
  const run = new HeapRun(kind, values, { operation: 'deletion', variant, codeCaption: LABELS[variant] });
  if (variant === 'root') return extractRoot(run);
  return variant === 'last' ? deleteLast(run) : deleteSpecific(run, value);
}

export function deleteCode(lang, variant, values, { value }, kind) {
  if (variant === 'specific') {
    return buildProgram(lang, kind, values, {
      members: ['find', 'remove'],
      helpers: ['siftUp'],
      main: {
        cpp: [[`if (heap.remove(${value})) cout << "Deleted: ${value}\\n";`, ['main.call', 'report']], [`else cout << "${value} is not in the heap\\n";`, 'report'], ...PRINT_HEAP.cpp],
        python: [[`print("Deleted: ${value}" if heap.remove(${value}) else "${value} is not in the heap")`, ['main.call', 'report']], ...PRINT_HEAP.python],
      },
    });
  }
  const [cpp, python] = variant === 'root' ? ['extractRoot', 'extract_root'] : ['deleteLast', 'delete_last'];
  return buildProgram(lang, kind, values, {
    members: [cpp],
    main: {
      cpp: [['int out = 0;', 'main.call'], [`if (heap.${cpp}(out)) cout << "Deleted: " << out << "\\n";`, ['main.call', 'report']], ['else cout << "Nothing to delete: the heap is empty\\n";', 'report'], ...PRINT_HEAP.cpp],
      python: [[`out = heap.${python}()`, 'main.call'], ['print(f"Deleted: {out}" if out is not None else "Nothing to delete: the heap is empty")', 'report'], ...PRINT_HEAP.python],
    },
  });
}
