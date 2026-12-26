/*
 * Heapify Up, Heapify Down and Build Heap as recorded steps. They are not techniques of their own:
 * insertion, deletion and Heap Sort run them. The algorithm itself is in ../structures/heap.js.
 */
import { condition } from '../execution/HeapRun.js';
import { leftOf, rightOf } from '../structures/heap.js';

export const compareBanner = (run, a, aName, b, bName, wins, verdict) => ({
  kind: 'compare', op: run.heap.key(a) === run.heap.key(b) ? '==' : run.heap.key(a) > run.heap.key(b) ? '>' : '<', tone: wins ? 'match' : 'info',
  left: { label: `${aName} [${a}]`, value: run.heap.key(a) }, right: { label: `${bName} [${b}]`, value: run.heap.key(b) }, verdict,
});
/* After a swap: the element that was at `from` is at `to` now. */
const swapBanner = (run, from, to, verdict) => ({
  kind: 'swap', tone: 'swap', verdict,
  left: { label: `[${from}] → [${to}]`, value: run.heap.key(to) }, right: { label: `[${to}] → [${from}]`, value: run.heap.key(from) },
});
const equalNote = (run, a, b) => (run.heap.key(a) === run.heap.key(b) ? ' Equal values are never swapped.' : '');

/* The variables of the caller are hidden while the procedure runs. */
function inside(run, work) {
  const { v, edges } = run;
  const end = work();
  run.v = v;
  run.edges = edges;
  return end;
}

export function siftUp(run, start, relatedLines = []) {
  const { heap, kind } = run;
  return inside(run, () => heap.siftUp(start, {
    compare(i, p, rises) {
      run.v = { i, p };
      run.edges = [i];
      run.count('comparisons');
      run.step({
        line: 'up.loop',
        relatedLines: ['up.parent', ...relatedLines],
        cond: condition(`${heap.key(i)} ${kind.op} ${heap.key(p)}`, rises),
        banner: compareBanner(run, i, 'child', p, 'parent', rises, rises ? 'swap' : 'no swap'),
        title: `Heapify Up: compare ${heap.key(i)} with its parent ${heap.key(p)}`,
        summary: rises ? 'must go up' : 'stays here',
        explanation: `The parent of index ${i} is (${i} - 1) / 2 = ${p}. ${rises
          ? `${heap.key(i)} is ${kind.more} than ${heap.key(p)}, so it belongs above it.`
          : `${heap.key(i)} is not ${kind.more} than ${heap.key(p)}, so the heap property holds and nothing above can be wrong.${equalNote(run, i, p)}`}`,
        mark: { [i]: 'moving', [p]: 'comparing' },
        facts: [{ label: 'Index', value: i }, { label: 'Parent index', value: p }, { label: 'Swap', value: rises ? 'yes' : 'no' }],
      });
    },
    swap(from, to) {
      run.v = { i: to };
      run.count('swaps');
      run.step({
        line: 'up.swap',
        relatedLines: ['up.move', ...relatedLines],
        banner: swapBanner(run, from, to, 'one level up'),
        title: `Swap ${heap.key(to)} and ${heap.key(from)}`,
        summary: `${heap.key(to)}: index ${from} → ${to}`,
        explanation: `${heap.key(to)} moves up to index ${to} and ${heap.key(from)} moves down to index ${from}. The tree keeps its shape, only the values change places.`,
        mark: { [from]: 'swapping', [to]: 'swapping' },
        facts: [{ label: 'New index', value: to }, { label: 'Swaps so far', value: run.counters.swaps }],
      });
    },
    root(i) {
      run.v = { i };
      run.edges = [];
      run.step({
        line: 'up.loop',
        relatedLines,
        cond: condition('i > 0', false),
        title: `${heap.key(i)} is the root`,
        summary: 'Heapify Up ends',
        explanation: `Index 0 has no parent, so there is nothing left to compare. ${heap.key(i)} is the ${kind.extreme} of the heap.`,
        mark: { [i]: 'moving' },
        facts: [{ label: 'Final index', value: 0 }],
      });
    },
  }));
}

export function siftDown(run, start, relatedLines = []) {
  const { heap, kind } = run;
  return inside(run, () => heap.siftDown(start, {
    pick(i, l, r, child) {
      run.v = { i, child };
      run.edges = r === null ? [l] : [l, r];
      if (r !== null) run.count('comparisons');
      run.step({
        line: 'dn.pick',
        relatedLines: ['dn.loop', 'dn.left', ...relatedLines],
        cond: r === null ? condition(`${rightOf(i)} < ${heap.size}`, false) : condition(`${heap.key(r)} ${kind.op} ${heap.key(l)}`, child === r),
        banner: r === null ? undefined : compareBanner(run, l, 'left', r, 'right', true, `take ${heap.key(child)}`),
        title: r === null ? `${heap.key(i)} has only a left child, ${heap.key(l)}` : `Heapify Down: which child of ${heap.key(i)} is ${kind.more}?`,
        summary: `child = ${child}`,
        explanation: r === null
          ? `The left child is at 2 · ${i} + 1 = ${l}. The right child would be at index ${rightOf(i)}, which is outside the heap of size ${heap.size}.`
          : `The children of index ${i} are at ${l} and ${r}. ${heap.key(l) === heap.key(r) ? `Both are ${heap.key(l)}, so the left one is taken.` : `${heap.key(child)} is the ${kind.more} one. Only it can become the parent of the other.`}`,
        mark: { [i]: 'moving', [l]: 'comparing', ...(r === null ? {} : { [r]: 'comparing' }), [child]: 'selected' },
        facts: [{ label: 'Left index', value: l }, { label: 'Right index', value: r ?? 'none' }, { label: 'Chosen child', value: `${heap.key(child)} at index ${child}` }],
      });
    },
    compare(i, child, sinks) {
      run.v = { i, child };
      run.edges = [child];
      run.count('comparisons');
      run.step({
        line: 'dn.stop',
        relatedLines,
        cond: condition(`${heap.key(child)} ${kind.opposite} ${heap.key(i)}`, !sinks),
        banner: compareBanner(run, i, 'parent', child, 'child', sinks, sinks ? 'swap' : 'no swap'),
        title: `Compare ${heap.key(i)} with ${heap.key(child)}`,
        summary: sinks ? 'must go down' : 'stays here',
        explanation: sinks
          ? `The child ${heap.key(child)} is ${kind.more} than its parent ${heap.key(i)}, so they have to change places.`
          : `The child ${heap.key(child)} is not ${kind.more} than its parent ${heap.key(i)}, so the heap property holds here and in the subtrees below.${equalNote(run, i, child)}`,
        mark: { [i]: 'moving', [child]: 'comparing' },
        facts: [{ label: 'Index', value: i }, { label: 'Child index', value: child }, { label: 'Swap', value: sinks ? 'yes' : 'no' }],
      });
    },
    swap(from, to) {
      run.v = { i: to };
      run.count('swaps');
      run.step({
        line: 'dn.swap',
        relatedLines: ['dn.move', ...relatedLines],
        banner: swapBanner(run, from, to, 'one level down'),
        title: `Swap ${heap.key(to)} and ${heap.key(from)}`,
        summary: `${heap.key(to)}: index ${from} → ${to}`,
        explanation: `${heap.key(from)} moves up to index ${from} and ${heap.key(to)} moves down to index ${to}. The check goes on there.`,
        mark: { [from]: 'swapping', [to]: 'swapping' },
        facts: [{ label: 'New index', value: to }, { label: 'Swaps so far', value: run.counters.swaps }],
      });
    },
    leaf(i) {
      run.v = { i };
      run.edges = [];
      run.step({
        line: 'dn.loop',
        relatedLines,
        cond: condition(`${leftOf(i)} < ${heap.size}`, false),
        title: `${heap.key(i)} has no children`,
        summary: 'Heapify Down ends',
        explanation: `The left child would be at 2 · ${i} + 1 = ${leftOf(i)}, outside the heap of size ${heap.size}. ${heap.key(i)} is a leaf, so it stays here.`,
        mark: { [i]: 'moving' },
        facts: [{ label: 'Final index', value: i }],
      });
    },
  }));
}

/* Every element from index `from` on is the root of a finished heap. */
const markHeaps = (run, from) => {
  run.status = {};
  for (let i = from; i < run.heap.size; i += 1) run.status[run.id(i)] = 'visited';
};

export function buildHeap(run) {
  const { heap, kind } = run;
  const first = Math.floor(heap.size / 2) - 1;
  markHeaps(run, first + 1);
  run.v = { i: first };
  run.step({
    line: 'build.loop',
    title: first < 0 ? 'Build Heap has nothing to do' : `Build Heap starts at index ${first}`,
    summary: `i = ${first}`,
    explanation: first < 0
      ? `${heap.size ? 'One element' : 'An empty array'} is always a heap. The last element with a child would be at size / 2 - 1 = ${first}, so the loop does not run.`
      : `The last element with a child is at size / 2 - 1 = ${first}. All elements after it are leaves, and a leaf is already a heap by itself.`,
    mark: first < 0 ? {} : { [first]: 'moving' },
    facts: [{ label: 'Last non-leaf index', value: first < 0 ? 'none' : first }, { label: 'Leaves', value: heap.size - first - 1 }],
  });
  for (let i = first; i >= 0; i -= 1) {
    if (i < first) {
      run.v = { i };
      run.step({
        line: 'build.loop',
        title: `Next index: ${i}`,
        summary: `i = ${i}, value ${heap.key(i)}`,
        explanation: `Everything below index ${i} is a ${kind.name} already. Heapify Down takes ${heap.key(i)} to its place, and then index ${i} is the root of a ${kind.name} too.`,
        mark: { [i]: 'moving' },
        facts: [{ label: 'Index', value: i }, { label: 'Value', value: heap.key(i) }],
      });
    }
    run.v = { i };
    siftDown(run, i, ['build.loop']);
    markHeaps(run, i);
  }
  run.v = {};
  run.status = {};
  run.building = false;
}
