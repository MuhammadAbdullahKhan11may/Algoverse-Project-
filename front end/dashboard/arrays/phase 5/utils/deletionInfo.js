/* Descriptions, examples, complexity values and legend entries of the four deletion operations. */
import { CAPACITY } from '../algorithms/deletion.js';

export const DELETE_ORDER = ['beginning', 'end', 'index', 'value'];

export const DELETE_OPERATIONS = {
  beginning: {
    id: 'beginning',
    label: 'Delete at Beginning',
    tagline: 'Remove index 0 · every later element shifts',
    description:
      'The element at index 0 is removed. Every later element then moves one position to the left, starting with index 1, to close the gap, and the array shrinks by one.',
    example: { values: [10, 20, 30, 40, 50], index: 0, target: 10 },
    complexity: [
      { name: 'Best Case', value: 'O(n)', note: 'all n − 1 later elements shift' },
      { name: 'Average Case', value: 'O(n)', note: 'all n − 1 later elements shift' },
      { name: 'Worst Case', value: 'O(n)', note: 'all n − 1 later elements shift' },
      { name: 'Space Complexity (auxiliary)', value: 'O(1)', note: 'only deleted and the loop variable i' },
    ],
  },
  end: {
    id: 'end',
    label: 'Delete at End',
    tagline: 'Remove the last element · nothing shifts',
    description:
      'The last element, at index n − 1, is removed by shrinking the array by one. Nothing comes after it, so no element has to move, however long the array is.',
    example: { values: [10, 20, 30, 40, 50], index: 4, target: 50 },
    complexity: [
      { name: 'Best Case', value: 'O(1)', note: 'no shifting' },
      { name: 'Average Case', value: 'O(1)', note: 'no shifting' },
      { name: 'Worst Case', value: 'O(1)', note: 'no shifting' },
      { name: 'Space Complexity (auxiliary)', value: 'O(1)', note: 'only the variable deleted' },
    ],
  },
  index: {
    id: 'index',
    label: 'Delete at Index',
    tagline: 'Any index 0 to n − 1 · later elements shift',
    description:
      'The element at the index you choose (zero-based, 0 to n − 1) is removed. The elements after it move one position to the left; the elements before it stay where they are. Index 0 works like Delete at Beginning, index n − 1 like Delete at End.',
    example: { values: [10, 20, 30, 40, 50], index: 2, target: 30 },
    complexity: [
      { name: 'Best Case', value: 'O(1)', note: 'index = n − 1 (the last element): nothing shifts' },
      { name: 'Average Case', value: 'O(n)', note: 'about n / 2 shifts' },
      { name: 'Worst Case', value: 'O(n)', note: 'index = 0: n − 1 elements shift' },
      { name: 'Space Complexity (auxiliary)', value: 'O(1)', note: 'only deleted and the loop variable i' },
    ],
  },
  value: {
    id: 'value',
    label: 'Delete by Value',
    tagline: 'Search for the first match · then shift',
    description:
      'The array is searched from left to right for the value. The first element that matches is removed and the elements after it shift one position left. If the value appears more than once, only the first occurrence is deleted.',
    example: { values: [10, 20, 30, 20, 50], index: 1, target: 20 },
    complexity: [
      { name: 'Best Case', value: 'O(n)', note: 'first element matches: 1 comparison, but n − 1 shifts' },
      { name: 'Average Case', value: 'O(n)', note: 'comparisons + shifts = n' },
      { name: 'Worst Case', value: 'O(n)', note: 'last element matches (n comparisons) or not found' },
      { name: 'Space Complexity (auxiliary)', value: 'O(1)', note: 'only pos and the loop variable i' },
    ],
  },
};

export const DELETE_NOTATIONS = [
  {
    symbol: 'O',
    name: 'Big O – upper bound',
    text: 'The most work an operation can need as n grows. Delete at Beginning is O(n): it never needs more than n − 1 shifts.',
  },
  {
    symbol: 'Ω',
    name: 'Big Omega – lower bound',
    text: 'The least work it can need. Delete at Index is Ω(1): deleting the last element moves nothing. Delete at Beginning is Ω(n): it always shifts every later element.',
  },
  {
    symbol: 'Θ',
    name: 'Big Theta – tight bound',
    text: 'Used when the upper and lower bounds match. Delete at Beginning and Delete by Value are Θ(n), Delete at End is Θ(1). Delete at Index has no single Θ for all inputs, because its cost depends on the index.',
  },
];

export const CAPACITY_NOTE =
  `These values assume a fixed-capacity array (capacity ${CAPACITY} here): deleting never needs new memory, the freed last position simply stays unused. ` +
  'Shrinking the underlying memory block, as some dynamic arrays do after many deletions, is not modelled here.';

/* Legend entries per operation, in the order they appear during execution. */
const LEGEND = {
  idle: { label: 'Not checked', text: 'not compared yet' },
  checking: { label: 'Checking', text: 'compared with the target' },
  checked: { label: 'Checked', text: 'not a match, keeps its index' },
  stay: { label: 'Stays', text: 'keeps its index' },
  deleting: { label: 'To delete', text: 'the element being removed' },
  waiting: { label: 'Waiting', text: 'will shift left' },
  shifting: { label: 'Shifting', text: 'moved by this step' },
  shifted: { label: 'Shifted', text: 'now one index lower' },
  gap: { label: 'Free', text: 'already copied, free to overwrite' },
  capacity: { label: 'Free capacity', text: 'no longer part of the array' },
  done: { label: 'Complete', text: 'final position' },
};
const LEGEND_ORDER = {
  beginning: ['deleting', 'waiting', 'shifting', 'shifted', 'gap', 'capacity', 'done'],
  end: ['stay', 'deleting', 'capacity', 'done'],
  index: ['stay', 'deleting', 'waiting', 'shifting', 'shifted', 'gap', 'capacity', 'done'],
  value: ['idle', 'checking', 'checked', 'deleting', 'waiting', 'shifting', 'shifted', 'gap', 'capacity', 'done'],
};
export const legendFor = (operation) => LEGEND_ORDER[operation].map((id) => ({ id, ...LEGEND[id] }));

/* Screen-reader words for every cell status (SortArray's aria-label). */
export const STATUS_WORDS = {
  idle: 'not compared yet',
  checking: 'being compared with the target',
  checked: 'compared, not a match',
  stay: 'stays at its index',
  deleting: 'selected for deletion',
  waiting: 'waiting to shift left',
  shifting: 'just shifted left',
  shifted: 'already shifted left',
  gap: 'free position',
  capacity: 'free capacity, outside the array',
  done: 'in its final position',
};
