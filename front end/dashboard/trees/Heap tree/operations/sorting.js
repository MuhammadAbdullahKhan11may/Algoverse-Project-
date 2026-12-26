/* Heap Sort in the array of the heap: ascending with a max heap, descending with a min heap. */
import { HeapRun, condition, listOf, plural } from '../execution/HeapRun.js';
import { buildProgram, printOut } from '../execution/program.js';
import { buildHeap, siftDown } from './heapify.js';

export const SORT_KIND = { ascending: 'max', descending: 'min' };
const LABELS = { ascending: 'Ascending', descending: 'Descending' };

export function sortStates(variant, values) {
  const run = new HeapRun(SORT_KIND[variant], values, { operation: 'sorting', variant, codeCaption: `Heap Sort, ${variant}` }, true);
  const { heap, kind } = run;
  const n = heap.size;
  const out = { id: 'extracted', title: 'Extracted roots', note: 'in the order of extraction', empty: 'none yet', items: [] };
  run.strips = [out];
  run.step({
    line: 'start',
    title: `Heap Sort, ${variant}`,
    summary: 'Ready',
    explanation: n
      ? `The array ${values.join(', ')} is not sorted yet. First it becomes a ${kind.name}. Then its root, the ${kind.most} value, moves behind the heap again and again. The input list itself stays as it is.`
      : 'There are no values, so there is nothing to sort.',
    facts: [{ label: 'Heap type', value: kind.label }, { label: 'Values', value: n }],
  });
  buildHeap(run);
  run.printHeap();
  run.v = { n };
  run.step({
    line: 'sort.init',
    relatedLines: ['main.call'],
    title: `The ${kind.name} is ready`,
    summary: `n = ${n}`,
    explanation: n ? `The ${kind.most} value, ${heap.key(0)}, is at the root. In ${variant} order it belongs at the end.` : 'The heap is empty.',
    mark: n ? { 0: 'selected' } : {},
    facts: [{ label: 'Heap', value: listOf(heap.keys(), ', ') }],
  });
  while (heap.size > 0) {
    const last = heap.size - 1;
    const root = heap.key(0);
    if (last > 0) { heap.swap(0, last); run.count('swaps'); }
    run.v = { n };
    run.edges = [];
    run.step({
      line: 'sort.swap',
      relatedLines: ['sort.loop'],
      cond: condition(`${heap.size} > 0`, true),
      ...(last > 0 ? { banner: { kind: 'swap', tone: 'swap', left: { label: 'root', value: root }, right: { label: `last [${last}]`, value: heap.key(0) }, verdict: 'extract the root' } } : {}),
      title: last > 0 ? `Swap the root ${root} with the last element ${heap.key(0)}` : `${root} is the only element left`,
      summary: last > 0 ? `${root}: index 0 → ${last}` : 'already in place',
      explanation: last > 0 ? `${root} is the ${kind.most} value of the active heap, so index ${last} is its final place.` : `It is root and last element at the same time, so it already is in its final place.`,
      mark: { 0: 'swapping', [last]: 'swapping' },
      facts: [{ label: 'Extracted root', value: root }, { label: 'Final index', value: last }],
    });
    heap.size -= 1;
    run.sortedFrom = heap.size;
    run.status[run.id(last)] = 'sorted';
    out.items.push({ id: run.id(last), text: root, status: 'sorted' });
    run.step({
      line: 'sort.size',
      title: `${root} joins the sorted section`,
      summary: `size = ${heap.size}`,
      explanation: `The heap ends one index earlier now, so ${root} is outside it and is never touched again. ${heap.size > 1 ? `The new root ${heap.key(0)} may be too ${kind.less} for its place.` : heap.size ? `One element is left, and that is always a heap.` : 'The active heap is empty.'}`,
      facts: [{ label: 'Active heap', value: heap.size ? `index 0 to ${heap.size - 1}` : 'empty' }, { label: 'Sorted section', value: last === n - 1 ? `index ${last}` : `index ${last} to ${n - 1}` }],
    });
    if (heap.size > 1) siftDown(run, 0, ['sort.down']);
  }
  run.v = { n };
  run.step({
    line: 'sort.done',
    relatedLines: ['sort.loop'],
    cond: condition('0 > 0', false),
    title: 'The active heap is empty',
    summary: 'loop ends',
    explanation: n ? 'Every value is in the sorted section.' : 'The loop did not run.',
    facts: [{ label: 'Active heap', value: 'empty' }],
  });
  const sorted = heap.data.slice(0, n).map((e) => e.key);
  run.v = {};
  run.print(`${LABELS[variant]}: ${listOf(sorted)}`);
  run.print(`Input: ${listOf(values)}`);
  run.step({
    line: 'report',
    phase: 'complete',
    title: `Sorted in ${variant} order`,
    summary: listOf(sorted, ', '),
    explanation: n
      ? `The ${kind.name} gave its ${kind.most} value ${n === 1 ? 'once' : `${n} times`}, and each one was stored in front of the values before it. So the array is ${variant}. The input list did not change.`
      : 'There was nothing to sort.',
    facts: [{ label: 'Sorted', value: listOf(sorted, ', ') }, { label: 'Comparisons', value: run.counters.comparisons }, { label: 'Swaps', value: plural(run.counters.swaps, 'swap') }],
  });
  return run.finish(sorted);
}

export function sortCode(lang, variant, values) {
  const out = printOut(LABELS[variant]);
  return buildProgram(lang, SORT_KIND[variant], values, {
    members: ['sort'],
    main: {
      cpp: [
        ['vector<int> out = heap.sort();', 'main.call'], ...out.cpp,
        ['cout << "Input:" << (values.empty() ? " (empty)" : "");', 'report'], ['for (int value : values) cout << " " << value;', 'report'], ['cout << "\\n";', 'report'],
      ],
      python: [['out = heap.sort()', 'main.call'], ...out.python, ['print("Input:", *(values or ["(empty)"]))', 'report']],
    },
  });
}
