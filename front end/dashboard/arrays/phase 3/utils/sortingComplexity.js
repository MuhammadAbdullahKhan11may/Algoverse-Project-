/* Descriptions, complexity facts, legends and counting notes for the six sorting algorithms. */

export const SORT_ALGORITHMS = {
  bubble: {
    id: 'bubble',
    label: 'Bubble Sort',
    tagline: 'Swap neighbours that are out of order',
    description:
      'Bubble Sort repeatedly compares adjacent elements and swaps them when they are in the wrong order. Each pass carries the largest remaining value to the end of the unsorted part (the smallest, in descending order). If a whole pass makes no swaps, the array is already sorted and the algorithm stops early.',
    example: [5, 3, 8, 2, 1],
    complexity: [
      { name: 'Best Case', value: 'O(n)', note: 'Already sorted: one pass of n − 1 comparisons, no swaps, then the early exit stops it.' },
      { name: 'Average Case', value: 'O(n²)', note: 'Random order: about n² / 4 swaps across up to n − 1 passes.' },
      { name: 'Worst Case', value: 'O(n²)', note: 'Reverse order: every pair is compared and swapped, n(n − 1) / 2 times.' },
      { name: 'Space Complexity', value: 'O(1)', note: 'Sorts in place; only i, j and swapped are stored.' },
    ],
    counting: 'Comparisons count arr[j] vs arr[j + 1] checks. Swaps count the swaps performed. A pass is counted when the inner loop finishes.',
  },
  selection: {
    id: 'selection',
    label: 'Selection Sort',
    tagline: 'Select the minimum, place it next',
    description:
      'Selection Sort repeatedly scans the unsorted part to find its smallest element (the largest, in descending order) and places it at the beginning of the unsorted part with one swap. The sorted part at the front grows by one element per round.',
    example: [64, 25, 12, 22, 11],
    complexity: [
      { name: 'Best Case', value: 'O(n²)', note: 'Even when sorted, every round scans the whole unsorted part: n(n − 1) / 2 comparisons.' },
      { name: 'Average Case', value: 'O(n²)', note: 'Always n(n − 1) / 2 comparisons; at most n − 1 swaps.' },
      { name: 'Worst Case', value: 'O(n²)', note: 'Same number of comparisons for every input of size n.' },
      { name: 'Space Complexity', value: 'O(1)', note: 'Sorts in place; only i, j and the minimum index are stored.' },
    ],
    counting: 'Comparisons count arr[j] vs current-minimum checks. Updates count how often the minimum (or maximum) index changes. Swaps are only made when the minimum is not already in place.',
  },
  insertion: {
    id: 'insertion',
    label: 'Insertion Sort',
    tagline: 'Shift larger values, insert the key',
    description:
      'Insertion Sort builds a sorted portion one element at a time. It takes the next element as the key, shifts every larger element of the sorted portion one place to the right (every smaller one, in descending order), and inserts the key into the gap. Elements are shifted, not swapped.',
    example: [7, 4, 5, 2, 9],
    complexity: [
      { name: 'Best Case', value: 'O(n)', note: 'Already sorted: each key needs one comparison and no shifts.' },
      { name: 'Average Case', value: 'O(n²)', note: 'Each key shifts past about half of the sorted portion.' },
      { name: 'Worst Case', value: 'O(n²)', note: 'Reverse order: every key shifts past the whole sorted portion.' },
      { name: 'Space Complexity', value: 'O(1)', note: 'Sorts in place; only key, i and j are stored.' },
    ],
    counting: 'Comparisons count arr[j] vs key checks (the j >= 0 check is not counted). Shifts count arr[j + 1] = arr[j] moves. Keys count the elements taken out and inserted.',
  },
  merge: {
    id: 'merge',
    label: 'Merge Sort',
    tagline: 'Divide, then merge sorted halves',
    description:
      'Merge Sort uses divide and conquer. It splits the array into halves again and again until each piece holds one element, then merges pairs of sorted pieces into larger sorted pieces by repeatedly taking the smaller front element (the larger, in descending order).',
    example: [38, 12, 27, 43, 9, 31, 18, 25],
    complexity: [
      { name: 'Best Case', value: 'O(n log n)', note: 'The array is always split into about log₂ n levels, and each level merges all n elements.' },
      { name: 'Average Case', value: 'O(n log n)', note: 'The amount of splitting and merging does not depend on the order of the input.' },
      { name: 'Worst Case', value: 'O(n log n)', note: 'Even the hardest input needs only about n log₂ n comparisons.' },
      { name: 'Space Complexity', value: 'O(n)', note: 'The temporary arrays L and R hold up to n elements (standard array-based version).' },
    ],
    counting: 'Comparisons count L[i] vs R[j] checks. Elements merged counts every arr[k] = … write. Merge Sort makes no swaps: it copies values instead.',
  },
  quick: {
    id: 'quick',
    label: 'Quick Sort',
    tagline: 'Partition around a pivot',
    description:
      'Quick Sort picks the last element of a range as the pivot (Lomuto partitioning) and partitions the range: values smaller than or equal to the pivot move to its left, larger values stay on its right (reversed in descending order). The pivot is then in its final position, and both sides are sorted recursively.',
    example: [10, 7, 8, 9, 1, 5],
    complexity: [
      { name: 'Best Case', value: 'O(n log n)', note: 'Every pivot splits its range into two halves of similar size.' },
      { name: 'Average Case', value: 'O(n log n)', note: 'Random input produces reasonably balanced partitions on average.' },
      { name: 'Worst Case', value: 'O(n²)', note: 'Already sorted or reversed input with a last-element pivot: each partition removes only the pivot.' },
      { name: 'Space Complexity', value: 'O(log n)', note: 'Average recursion stack depth; O(n) in the worst case, when the partitions are unbalanced.' },
    ],
    counting: 'Comparisons count arr[j] vs pivot checks. Swaps count every swap() the code runs, including Lomuto\'s swap of an element with itself when i = j and the final pivot swap.',
  },
  heap: {
    id: 'heap',
    label: 'Heap Sort',
    tagline: 'Build a heap, extract the root',
    description:
      'Heap Sort views the array as a binary tree. It first builds a max heap (a min heap for descending order), so the largest value is at the root. It then swaps the root with the last element of the heap, shrinks the heap by one, and heapifies the new root, until the heap is empty.',
    example: [45, 12, 78, 3, 29, 56],
    complexity: [
      { name: 'Best Case', value: 'O(n log n)', note: 'Each of the n extractions sifts a value down a tree of height about log₂ n.' },
      { name: 'Average Case', value: 'O(n log n)', note: 'Building the heap is O(n); the extractions are O(n log n).' },
      { name: 'Worst Case', value: 'O(n log n)', note: 'No input can make the tree taller than about log₂ n.' },
      { name: 'Space Complexity', value: 'O(1)', note: 'Sorts in place; the iterative heapify only stores i, left, right and largest.' },
    ],
    counting: 'Comparisons count child vs largest (or smallest) checks. Swaps include parent–child swaps and root extractions. Heapify operations count heapify calls (one per parent while building, one per extraction); one call may sift a value down several levels.',
  },
};

export const SORT_ORDER = ['bubble', 'selection', 'insertion', 'merge', 'quick', 'heap'];

export const SORT_NOTATIONS = [
  {
    symbol: 'O',
    name: 'Big O – asymptotic upper bound',
    text: 'For large n, the work grows at most this fast. Bubble Sort\'s worst case is O(n²): it never needs more than a constant times n² steps.',
  },
  {
    symbol: 'Ω',
    name: 'Big Omega – asymptotic lower bound',
    text: 'For large n, the work grows at least this fast. Any comparison-based sort needs Ω(n log n) comparisons in the worst case.',
  },
  {
    symbol: 'Θ',
    name: 'Big Theta – asymptotic tight bound',
    text: 'Used when the upper and lower bounds match. Merge Sort is Θ(n log n) in every case, and Selection Sort is Θ(n²) in every case.',
  },
];

/* Cell states used by each algorithm, in legend order. */
const CELL = {
  default: { label: 'Default', text: 'Not processed yet' },
  comparing: { label: 'Comparing', text: 'Being compared now' },
  selected: { label: 'Selected', text: '' },
  swapping: { label: 'Swapping', text: 'Being exchanged' },
  sorted: { label: 'Sorted', text: 'In its final position' },
  active: { label: 'Active', text: 'Inside the range being processed' },
  inactive: { label: 'Inactive', text: 'Outside the current range' },
  partial: { label: 'Sorted portion', text: 'Sorted so far, may still shift' },
  shifting: { label: 'Shifted', text: 'Just moved one place right' },
  gap: { label: 'Gap', text: 'Slot freed by the key' },
  written: { label: 'Merged', text: 'Already written by this merge' },
  writing: { label: 'Writing', text: 'Being written now' },
};
const SELECTED_TEXT = {
  selection: 'Current minimum',
  insertion: 'Key just inserted',
  quick: 'Pivot',
  heap: 'Current largest of parent and children',
};

const LEGEND_IDS = {
  bubble: ['default', 'active', 'comparing', 'swapping', 'sorted'],
  selection: ['active', 'selected', 'comparing', 'swapping', 'sorted'],
  insertion: ['default', 'partial', 'comparing', 'shifting', 'gap', 'selected', 'sorted'],
  merge: ['active', 'inactive', 'writing', 'written', 'sorted'],
  quick: ['active', 'selected', 'comparing', 'swapping', 'inactive', 'sorted'],
  heap: ['active', 'selected', 'comparing', 'swapping', 'sorted'],
};

export function legendFor(algorithm, order) {
  const asc = order !== 'desc';
  return LEGEND_IDS[algorithm].map((id) => {
    let text = CELL[id].text;
    if (id === 'selected') {
      text = SELECTED_TEXT[algorithm];
      if (algorithm === 'selection' && !asc) text = 'Current maximum';
      if (algorithm === 'heap' && !asc) text = 'Current smallest of parent and children';
    }
    return { id, label: CELL[id].label, text };
  });
}

/* Region bands shown under the array, per algorithm. */
export const BANDS = {
  bubble: [{ id: 'unsorted', label: 'Unsorted part' }, { id: 'sorted', label: 'Sorted part' }],
  selection: [{ id: 'sorted', label: 'Sorted part' }, { id: 'unsorted', label: 'Unsorted part' }],
  insertion: [{ id: 'partial', label: 'Sorted portion' }, { id: 'unsorted', label: 'Not inserted yet' }],
  merge: [],
  quick: [
    { id: 'left', label: '≤ pivot (left partition)' },
    { id: 'right', label: '> pivot (right partition)' },
    { id: 'unknown', label: 'Not scanned yet' },
    { id: 'pivot', label: 'Pivot' },
    { id: 'sorted', label: 'Final position' },
  ],
  heap: [{ id: 'heap', label: 'Active heap' }, { id: 'sorted', label: 'Sorted (removed from heap)' }],
};

export function bandsFor(algorithm, order) {
  if (algorithm !== 'quick' || order === 'asc') return BANDS[algorithm];
  return BANDS.quick.map((b) => ({
    ...b,
    label: b.id === 'left' ? '≥ pivot (left partition)' : b.id === 'right' ? '< pivot (right partition)' : b.label,
  }));
}
