import { levelsOf } from '../structures/heap.js';
import HeapCanvas from './HeapCanvas.jsx';

const SIFTED = ['moving', 'Checked element', 'heapify is looking at it'];
const COMPARING = ['comparing', 'Comparing', 'with its parent or child'];
const CHILD = ['selected', 'Chosen child', 'the only one that may go up'];
const SWAPPING = ['swapping', 'Swapped', 'have just changed places'];
const FINISHED = ['visited', 'Subtree is a heap', 'nothing to do below'];
const up = [['inserted', 'New element', 'at the next free index'], SIFTED, COMPARING, SWAPPING];
const recursive = [['comparing', 'Entered', 'its call starts'], ['moving', 'Waiting', 'its call is still running'], ['current', 'Visiting', 'written to the output'], ['visited', 'Visited', 'already written']];
const LEGENDS = {
  levelOrder: recursive.slice(2), preorder: recursive, inorder: recursive, postorder: recursive,
  search: [['comparing', 'Comparing', 'with the value'], ['compared', 'Compared', 'a different value'], ['match', 'Match', 'the first equal value']],
  maximum: [['selected', 'Best so far', 'largest one seen'], ['comparing', 'Comparing', 'with the best'], ['compared', 'Compared', 'not larger'], ['match', 'Result', 'the maximum']],
  minimum: [['selected', 'Best so far', 'smallest one seen'], ['comparing', 'Comparing', 'with the best'], ['compared', 'Compared', 'not smaller'], ['match', 'Result', 'the minimum']],
  node: up, maxHeap: up, minHeap: up,
  build: [SIFTED, COMPARING, CHILD, SWAPPING, FINISHED],
  root: [['deleting', 'Root', 'to be extracted'], SIFTED, COMPARING, CHILD, SWAPPING],
  specific: [COMPARING, ['compared', 'Compared', 'a different value'], ['match', 'Match', 'found'], ['deleting', 'Target', 'to be deleted'], SIFTED, CHILD, SWAPPING],
  last: [['deleting', 'Last element', 'to be deleted']],
};
const sorting = [SIFTED, COMPARING, ['selected', 'Chosen', 'child that may go up, or the next root'], SWAPPING, FINISHED, ['sorted', 'Sorted', 'not in the heap any more']];

/* What the shared visualization card shows for the heap. */
export const HEAP_VIEW = {
  Canvas: HeapCanvas,
  legends: (state) => (state.operation === 'sorting' ? sorting : LEGENDS[state.variant]),
  resultTitles: {
    found: 'Value Found', 'not-found': 'Value Not Found', rejected: 'Not Found · Heap Unchanged', overflow: 'Heap Is Full', underflow: 'Empty Heap · Nothing to Delete',
    traversal: 'Traversal Completed', sorting: 'Heap Sort Completed', insertion: 'Completed', deletion: 'Deletion Completed',
  },
  direction: 'by index',
  tiles: ({ operation, stats: st, size, capacity, room }, n) => [
    ...(operation === 'traversal' ? [['Visited', st.visited, `of ${n}`]] : [['Comparisons', st.comparisons, null]]),
    ...(operation === 'traversal' || operation === 'searching' ? [] : [['Swaps', st.swaps, null]]),
    [operation === 'sorting' ? 'Active heap' : 'Size', size, `of ${operation === 'sorting' ? room.cells : capacity}`],
    ['Levels', levelsOf(size), null],
  ],
  pointerLegend: (
    <>
      <li><span className="hp-swatch-edge is-compared" aria-hidden="true" /><strong>Compared</strong> parent and child</li>
      <li><span className="hp-swatch-edge is-broken" aria-hidden="true" /><strong>Broken</strong> heap property does not hold here</li>
    </>
  ),
};
