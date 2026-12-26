/*
 * The five Priority Queue operations for the shared workspace. Traversal and searching come
 * from queues/shared. Sorting, ENQUEUE and DEQUEUE follow the priority and live in this folder.
 */
import { row } from '../../linklist/shared/operations/catalog.js';
import { EXTRA, setupOf, sharedOperations } from '../shared/operations/sharedOperations.js';
import { PRIORITY, RULE } from './priorityQueue.js';
import { dequeueCode, dequeueStates } from './operations/dequeue.js';
import { enqueueCode, enqueueStates } from './operations/enqueue.js';
import { sortCode, sortStates } from './operations/sorting.js';

const FIELDS = ['priorities', 'capacity'];
const SORT_EXAMPLE = { values: [10, 20, 30, 40, 50], priorities: [3, 1, 2, 1, 3], capacity: 7 };

const { traversal, searching } = sharedOperations(PRIORITY, {
  title: 'Priority Queue',
  fields: FIELDS,
  examples: {
    traversal: { values: [10, 20, 30, 40], priorities: [3, 1, 2, 1], capacity: 6 },
    searching: { values: [7, 25, 7, 12, 31], priorities: [5, 2, 3, 1, 3], target: 7, capacity: 7 },
  },
});
const describe = (operation, variant, texts, description) => ({
  ...operation, ...texts, variants: { [variant]: { ...operation.variants[variant], description } },
});

export const OPERATIONS = {
  traversal: {
    ...describe(traversal, 'frontToRear', { intro: 'Read every element in processing order without removing any.' },
      `Start at FRONT, the highest priority, and move towards REAR. ${RULE}`),
    complexity: () => ({
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { space: 'not counting the output' }),
      why: [
        'Each of the n elements is read once, so every case is O(n). Unused slots behind REAR are never visited, so the capacity does not matter.',
        'The array is kept in processing order by ENQUEUE. That is why a plain walk from index 0 meets the highest priority first, and no search for the next priority is needed.',
        `Space is O(1): one index, i. ${EXTRA}`,
      ],
    }),
  },

  searching: {
    ...describe(searching, 'linear', {},
      'Compare the value of each element with the target, in processing order, and stop at the first match. With duplicate values, that is the one that would be served first.'),
    complexity: () => ({
      rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'target at FRONT', worst: 'at REAR or absent' }),
      why: [
        'Best case O(1): the target is at FRONT. On average about half of the elements are compared, and all n when the target is at REAR or absent: O(n).',
        'The array is ordered by priority, not by value. A value can be anywhere, so the search cannot stop early and binary search is not possible.',
        `Space is O(1): only the index i. ${EXTRA}`,
      ],
    }),
  },

  sorting: {
    title: 'Priority Queue Sorting',
    intro: 'Put elements that are still in arrival order into order by priority. The value is not compared.',
    pick: 'Choose a sorting algorithm',
    hasOrder: true,
    fields: FIELDS,
    variants: {
      bubble: {
        label: 'Bubble Sort', tagline: 'swap neighbours',
        description: 'Compare the priorities of neighbours and swap them if they are in the wrong order. Equal priorities are never swapped. Stops after a pass with no swap.',
        example: SORT_EXAMPLE,
      },
      selection: {
        label: 'Selection Sort', tagline: 'pick the extreme',
        description: 'Each pass finds the best remaining priority. Its element is moved to the front of the unsorted part by shifting the others, so equal priorities keep their insertion order.',
        example: SORT_EXAMPLE,
      },
      insertion: {
        label: 'Insertion Sort', tagline: 'grow a sorted part',
        description: 'Take one element at a time and shift lower priorities back until its place is open. This is what ENQUEUE does for a single element.',
        example: SORT_EXAMPLE,
      },
    },
    states: (v, values, params, order) => sortStates(v, setupOf(values, params), order),
    code: (lang, v, values, params, order) => sortCode(v, lang, setupOf(values, params), order),
    complexity: (variant) => ({
      bubble: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'already in order: one pass', worst: 'reverse order' }),
        why: [
          'A pass over m elements makes m - 1 comparisons. Up to n - 1 passes give n(n - 1)/2 comparisons: O(n²). If the first pass makes no swap, the sort stops: O(n).',
          'It is stable because only a strictly wrong pair is swapped. Two equal priorities can never pass each other.',
          `Space is O(1): the array is sorted in place. The linear and circular queues need O(n) here, because they are sorted with queue operations only. ${EXTRA}`,
        ],
      },
      selection: {
        rows: row('O(n²)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'every pass reads everything', worst: 'every pass reads everything' }),
        why: [
          'Every pass looks at all unsorted elements: n(n - 1)/2 comparisons for every input, so all cases are O(n²).',
          'Shifting costs up to n - 1 moves per pass instead of one swap, together at most n(n - 1)/2. That is still O(n²), and it is the price for a stable result.',
          `Space is O(1): one element waits in chosen. ${EXTRA}`,
        ],
      },
      insertion: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'already in order', worst: 'reverse order' }),
        why: [
          'If the elements are already in order, each one needs a single comparison: n - 1 in total, O(n).',
          'In reverse order every element is shifted past all sorted ones: n(n - 1)/2 comparisons and shifts, O(n²). The average case needs about half of that, still O(n²).',
          `Space is O(1): one element waits in key. ${EXTRA}`,
        ],
      },
    }[variant]),
  },

  insertion: {
    title: 'Priority Queue Insertion (ENQUEUE)',
    intro: 'Add an element at the place its priority gives it.',
    pick: 'The insertion operation',
    fields: ['value', 'priority', ...FIELDS],
    variants: {
      enqueue: {
        label: 'ENQUEUE', tagline: 'by priority',
        description: 'Open a slot at REAR and shift every element with a larger priority number one slot back. The new element goes behind all elements with the same priority.',
        example: { values: [10, 20, 30, 40], priorities: [3, 1, 2, 4], value: 50, priority: 2, capacity: 6 },
      },
    },
    states: (v, values, params) => enqueueStates(setupOf(values, params), params.value, params.priority),
    code: (lang, v, values, params) => enqueueCode(lang, setupOf(values, params), params.value, params.priority),
    complexity: () => ({
      rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'lowest or equal to the lowest priority', worst: 'highest priority' }),
      why: [
        'The walk starts at REAR and stops at the first element that may stay in front. A new lowest priority stops after one comparison and moves nothing: O(1).',
        'A new highest priority passes all n elements and shifts each one: O(n). On average about half of them move, which is O(n) too.',
        `Space is O(1): only a few variables. ${EXTRA}`,
      ],
    }),
  },

  deletion: {
    title: 'Priority Queue Deletion (DEQUEUE)',
    intro: 'Remove the element with the highest priority.',
    pick: 'The deletion operation',
    fields: FIELDS,
    variants: {
      dequeue: {
        label: 'DEQUEUE', tagline: 'highest priority',
        description: 'Take the element at index 0. It has the smallest priority number, and among equal ones it was inserted first. The others then move one slot forward.',
        example: { values: [10, 20, 30, 40], priorities: [2, 1, 2, 1], capacity: 6 },
      },
    },
    states: (v, values, params) => dequeueStates(setupOf(values, params)),
    code: (lang, v, values, params) => dequeueCode(lang, setupOf(values, params)),
    complexity: () => ({
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { best: 'always n - 1 shifts', worst: 'always n - 1 shifts' }),
      why: [
        'Finding the element is O(1), because the highest priority is always at index 0. The cost comes from closing the gap: the other n - 1 elements all move one slot.',
        'The number of shifts does not depend on the priorities, so best, average and worst case are the same: O(n). A heap would do this in O(log n), but it needs the insertion order as a second key to be stable.',
        `Space is O(1): only a few variables. ${EXTRA}`,
      ],
    }),
  },
};
