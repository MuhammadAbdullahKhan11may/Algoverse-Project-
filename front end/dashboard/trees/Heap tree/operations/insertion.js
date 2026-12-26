/* Insertion at the next free index with Heapify Up, and Build Heap from an unordered array. */
import { HeapRun, condition, listOf, plural } from '../execution/HeapRun.js';
import { PRINT_HEAP, buildProgram } from '../execution/program.js';
import { CAPACITY, parentOf } from '../structures/heap.js';
import { buildHeap, siftUp } from './heapify.js';

const FIXED = { maxHeap: 'max', minHeap: 'min' };
/* Two techniques belong to one heap type; the others use the chosen one. */
export const insertKind = (variant, kind) => FIXED[variant] ?? kind;

function insertOne(variant, values, value, kindId) {
  const run = new HeapRun(kindId, values, { operation: 'insertion', variant, codeCaption: `Insert into a ${kindId} heap` });
  const { heap, kind } = run;
  run.v = { value };
  run.removed = { label: 'new value, not in the heap yet', key: value };
  run.step({
    line: 'start',
    title: `Insert ${value}`,
    summary: 'Ready',
    explanation: `${run.prepared()} ${value} will go to the next free index, because the tree must stay complete. Heapify Up then moves it to its place.`,
    facts: [{ label: 'Value', value }, { label: 'Size', value: `${heap.size} of ${CAPACITY}` }],
  });
  const full = heap.size === CAPACITY;
  run.step({
    line: 'ins.full',
    relatedLines: ['main.call'],
    cond: condition(`${heap.size} == ${CAPACITY}`, full),
    title: full ? 'The array is full' : 'There is a free cell',
    summary: full ? 'return false' : `next free index: ${heap.size}`,
    explanation: full ? `All ${CAPACITY} cells are used, so there is no next index.` : `The heap uses the indices 0 to size - 1. The next free index is the size itself, ${heap.size}.`,
    facts: [{ label: 'Size', value: heap.size }, { label: 'Capacity', value: CAPACITY }],
  });
  if (full) {
    run.print(`${value}: the heap is full`);
    run.printHeap();
    run.step({
      line: 'report',
      phase: 'complete',
      outcome: 'overflow',
      title: `${value} was not inserted`,
      summary: 'heap is full',
      explanation: 'The heap did not change. Remove an element first, or start with fewer values.',
      facts: [{ label: 'Size', value: `${heap.size} of ${CAPACITY}` }],
    });
    return run.finish();
  }
  const at = heap.append(value);
  const id = run.id(at);
  run.removed = null;
  run.v = { value };
  run.step({
    line: 'ins.put',
    relatedLines: ['ins.size'],
    title: `Write ${value} to index ${at}`,
    summary: `size = ${heap.size}`,
    explanation: at === 0
      ? 'The heap was empty, so the new element is the root.'
      : `Index ${at} is the next place on the lowest level, so the tree stays complete. Its parent is at (${at} - 1) / 2 = ${parentOf(at)}. Whether the heap property holds is checked next.`,
    mark: { [at]: 'inserted' },
    facts: [{ label: 'Insertion index', value: at }, { label: 'Parent index', value: at ? parentOf(at) : 'none' }, { label: 'Size', value: heap.size }],
  });
  const end = siftUp(run, at, ['ins.up']);
  run.v = {};
  run.status[id] = 'inserted';
  const { swaps, comparisons } = run.counters;
  run.print(`${value}: inserted`);
  run.printHeap();
  run.step({
    line: 'report',
    relatedLines: ['ins.done'],
    phase: 'complete',
    title: `Inserted ${value} at index ${end}`,
    summary: `heap: ${heap.keys().join(', ')}`,
    explanation: `${value} went in at index ${at} and ${swaps ? `moved up to index ${end} with ${plural(swaps, 'swap')}` : 'stayed there'}. Only the path to the root was checked, and the result is a valid ${kind.name}.`,
    facts: [{ label: 'Final index', value: end }, { label: 'Comparisons', value: comparisons }, { label: 'Swaps', value: swaps }, { label: 'Size', value: `${heap.size} of ${CAPACITY}` }],
  });
  return run.finish();
}

function buildStates(values, kindId) {
  const run = new HeapRun(kindId, values, { operation: 'insertion', variant: 'build', codeCaption: `Build a ${kindId} heap` }, true);
  const { heap, kind } = run;
  const n = heap.size;
  const wrong = heap.broken().length;
  run.step({
    line: 'start',
    title: `Build a ${kind.name}`,
    summary: 'Ready',
    explanation: n
      ? `The values are in the array in the order of the input, and the tree shows the same array. ${wrong ? `At ${plural(wrong, 'place')} a child is ${kind.more} than its parent.` : `It already is a ${kind.name}, but the algorithm still has to check that.`}`
      : 'There are no values.',
    facts: [{ label: 'Input', value: listOf(values, ', ') }, { label: 'Values', value: n }],
  });
  buildHeap(run);
  const { swaps, comparisons } = run.counters;
  run.printHeap();
  run.step({
    line: 'report',
    relatedLines: ['main.build'],
    phase: 'complete',
    title: `The ${kind.name} is complete`,
    summary: `heap: ${listOf(heap.keys(), ', ')}`,
    explanation: n
      ? `${plural(comparisons, 'comparison')} and ${plural(swaps, 'swap')} for ${plural(n, 'value')}. Half of the elements are leaves and do not move at all, and only the root can go down all levels. That is why Build Heap takes O(n), not O(n log n).`
      : 'An empty array is an empty heap.',
    facts: [{ label: 'Heap', value: listOf(heap.keys(), ', ') }, { label: 'Comparisons', value: comparisons }, { label: 'Swaps', value: swaps }],
  });
  return run.finish();
}

export function insertStates(variant, values, { value }, kind) {
  return variant === 'build' ? buildStates(values, kind) : insertOne(variant, values, value, insertKind(variant, kind));
}

export function insertCode(lang, variant, values, { value }, kind) {
  if (variant === 'build') return buildProgram(lang, kind, values, { main: PRINT_HEAP, print: false });
  return buildProgram(lang, insertKind(variant, kind), values, {
    members: ['insert'],
    helpers: ['siftUp'],
    main: {
      cpp: [[`bool inserted = heap.insert(${value});`, 'main.call'], [`cout << "${value}: " << (inserted ? "inserted" : "the heap is full") << "\\n";`, 'report'], ...PRINT_HEAP.cpp],
      python: [[`inserted = heap.insert(${value})`, 'main.call'], [`print("${value}:", "inserted" if inserted else "the heap is full")`, 'report'], ...PRINT_HEAP.python],
    },
  });
}
