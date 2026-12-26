/* Descriptions, examples, complexity values and legend entries of the three insertion operations. */
import { CAPACITY } from '../algorithms/insertion.js';

export const INSERT_ORDER = ['beginning', 'end', 'index'];

export const INSERT_OPERATIONS = {
  beginning: {
    id: 'beginning',
    label: 'Insert at Beginning',
    tagline: 'New first element · every element shifts',
    description:
      'The new value becomes the element at index 0. Index 0 is already taken, so every existing element first moves one position to the right, starting with the last one. The array grows by one.',
    example: { values: [10, 20, 30, 40], value: 5, index: 0 },
    complexity: [
      { name: 'Best Case', value: 'O(n)', note: 'all n elements shift' },
      { name: 'Average Case', value: 'O(n)', note: 'all n elements shift' },
      { name: 'Worst Case', value: 'O(n)', note: 'all n elements shift' },
      { name: 'Space Complexity (auxiliary)', value: 'O(1)', note: 'only the loop variable i' },
    ],
  },
  end: {
    id: 'end',
    label: 'Insert at End',
    tagline: 'After the last element · nothing shifts',
    description:
      'The new value goes into the first free position, index n, right after the last element. No existing element has to move, so the work is the same however long the array is. The array grows by one.',
    example: { values: [10, 20, 30, 40], value: 50, index: 4 },
    complexity: [
      { name: 'Best Case', value: 'O(1)', note: 'no shifting' },
      { name: 'Average Case', value: 'O(1)', note: 'no shifting' },
      { name: 'Worst Case', value: 'O(1)', note: 'no shifting' },
      { name: 'Space Complexity (auxiliary)', value: 'O(1)', note: 'no extra storage' },
    ],
  },
  index: {
    id: 'index',
    label: 'Insert at Index',
    tagline: 'Any position 0 to n · later elements shift',
    description:
      'The new value goes to the index you choose (zero-based, 0 to n). The elements from that index onward move one position to the right, starting with the last one; the elements before it stay where they are. Index n means "at the end".',
    example: { values: [10, 20, 30, 40], value: 25, index: 2 },
    complexity: [
      { name: 'Best Case', value: 'O(1)', note: 'index = n (at the end): nothing shifts' },
      { name: 'Average Case', value: 'O(n)', note: 'about n / 2 shifts' },
      { name: 'Worst Case', value: 'O(n)', note: 'index = 0: all n elements shift' },
      { name: 'Space Complexity (auxiliary)', value: 'O(1)', note: 'only the loop variable i' },
    ],
  },
};

export const INSERT_NOTATIONS = [
  {
    symbol: 'O',
    name: 'Big O – upper bound',
    text: 'The most work an operation can need as n grows. Insert at Beginning is O(n): it never needs more than n shifts.',
  },
  {
    symbol: 'Ω',
    name: 'Big Omega – lower bound',
    text: 'The least work it can need. Insert at Index is Ω(1): in its luckiest case (index = n) nothing shifts. Insert at Beginning is Ω(n): it always shifts all n elements.',
  },
  {
    symbol: 'Θ',
    name: 'Big Theta – tight bound',
    text: 'Used when the upper and lower bounds match. Insert at Beginning is Θ(n) and Insert at End is Θ(1) in every case. Insert at Index has no single Θ for all inputs, because its cost depends on the index.',
  },
];

export const CAPACITY_NOTE =
  `These values assume a fixed-capacity array that still has a free position (capacity ${CAPACITY} here) and count the insertion itself. ` +
  'Growing a full array, by copying it into a larger block of memory as std::vector or a Python list does when it runs out of room, is not modelled here.';

/* Legend entries per operation, in the order they appear during execution. */
const LEGEND = {
  stay: { label: 'Stays', text: 'keeps its index' },
  waiting: { label: 'Waiting', text: 'will shift right' },
  shifting: { label: 'Shifting', text: 'moved by this step' },
  shifted: { label: 'Shifted', text: 'now one index higher' },
  capacity: { label: 'Free capacity', text: 'unused slot at index n' },
  gap: { label: 'Empty', text: 'free to be overwritten' },
  target: { label: 'Target', text: 'where the new value goes' },
  inserted: { label: 'New element', text: 'the inserted value' },
  done: { label: 'Complete', text: 'final position' },
};
const LEGEND_ORDER = {
  beginning: ['waiting', 'shifting', 'shifted', 'capacity', 'gap', 'target', 'inserted', 'done'],
  end: ['stay', 'capacity', 'target', 'inserted', 'done'],
  index: ['stay', 'waiting', 'shifting', 'shifted', 'capacity', 'gap', 'target', 'inserted', 'done'],
};
export const legendFor = (operation) => LEGEND_ORDER[operation].map((id) => ({ id, ...LEGEND[id] }));

/* Screen-reader words for every cell status (SortArray's aria-label). */
export const STATUS_WORDS = {
  stay: 'stays at its index',
  waiting: 'waiting to shift right',
  shifting: 'just shifted right',
  shifted: 'already shifted right',
  capacity: 'free capacity',
  gap: 'empty position',
  target: 'empty target position',
  inserted: 'newly inserted',
  done: 'in its final position',
};
