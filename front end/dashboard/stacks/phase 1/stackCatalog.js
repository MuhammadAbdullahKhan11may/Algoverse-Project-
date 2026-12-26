/*
 * What the workspace needs to know about each stack operation: its variants and examples,
 * the inputs it takes, its state and code generators, and its complexity. The complexities
 * describe the implementations in operations/, not the array algorithms of the same name.
 */
import { notationsFor, row } from '../../linklist/shared/operations/catalog.js';
import { traversalCode, traversalStates } from './operations/traversal.js';
import { searchCode, searchStates } from './operations/searching.js';
import { SORT_STATES, sortCode } from './operations/sorting.js';
import { pushCode, pushStates } from './operations/push.js';
import { popCode, popStates } from './operations/pop.js';

export { notationsFor };

const AUX_STACK = 'Auxiliary space counts only the extra memory the algorithm uses, not the stack itself.';
const CONSTANT = `Space is O(1): only a few variables. ${AUX_STACK}`;

export const OPERATIONS = {
  traversal: {
    title: 'Stack Traversal',
    intro: 'Read every element from the top down to the bottom without removing any.',
    pick: 'Choose a traversal',
    fields: ['capacity'],
    variants: {
      topDown: {
        label: 'Top to Bottom', tagline: 'top → … → index 0',
        description: 'Start at top and move one index down at a time. The last element pushed is read first, which is the LIFO order.',
        example: { values: [10, 20, 30, 40, 50], capacity: 8 },
      },
    },
    states: (v, values, params) => traversalStates(values, params),
    code: (lang, v, values, params) => traversalCode(lang, values, params),
    complexity: () => ({
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { space: 'not counting the output' }),
      why: [
        'Every one of the n elements is read once, whatever the values are, so all cases are O(n). Empty slots above top are never visited, so the capacity does not matter.',
        'traverse is a member of the stack, so it may read the stack\'s own array with an index. Code outside the stack can only use peek, push and pop, and would have to pop the elements.',
        `Space is O(1): one index, i. ${AUX_STACK}`,
      ],
    }),
  },

  searching: {
    title: 'Stack Searching',
    intro: 'Find a value when only the top can be read, then put the stack back exactly as it was.',
    pick: 'Choose a search',
    fields: ['target', 'capacity'],
    variants: {
      linear: {
        label: 'Linear Search', tagline: 'with an auxiliary stack',
        description: 'Compare the top with the target. If it differs, move it to an auxiliary stack to uncover the next one. At the end, push everything back.',
        example: { values: [12, 7, 25, 7, 31], target: 25, capacity: 8 },
      },
    },
    states: (v, values, params) => searchStates(values, params),
    code: (lang, v, values, params) => searchCode(lang, values, params),
    complexity: () => ({
      rows: row('O(1)', 'O(n)', 'O(n)', 'O(n)', { best: 'target on top', worst: 'at the bottom or absent', space: 'auxiliary stack' }),
      why: [
        'Best case O(1): the target is on top, so one comparison is enough and nothing has to be moved. Otherwise each element above the target is moved twice (out and back) and compared once: O(n) on average and in the worst case.',
        'There is no direct access to the middle of a stack, so binary search is not possible even if the values are sorted.',
        `Space is O(n): up to n elements wait on the auxiliary stack. ${AUX_STACK}`,
      ],
    }),
  },

  sorting: {
    title: 'Stack Sorting',
    intro: 'Sort a stack using only push, pop and peek, with one auxiliary stack as working space.',
    pick: 'Choose a sorting algorithm',
    hasOrder: true,
    fields: ['capacity'],
    variants: {
      bubble: {
        label: 'Bubble Sort', tagline: 'swap neighbours',
        description: 'Pop two neighbours, swap them if needed, send the upper one to aux and the lower one back. Each pass sinks one element to its final place. Stops after a pass with no swap.',
        example: { values: [29, 10, 14, 37, 13], capacity: 8 },
      },
      selection: {
        label: 'Selection Sort', tagline: 'pick the extreme',
        description: 'Pop all unsorted elements onto aux while remembering the smallest (or largest). Push that one onto the sorted part, then return the rest.',
        example: { values: [64, 25, 12, 22, 11], capacity: 8 },
      },
      insertion: {
        label: 'Insertion Sort', tagline: 'insert into sorted aux',
        description: 'Pop one element at a time and insert it into an auxiliary stack that is always sorted. Emptying aux at the end gives the sorted stack.',
        example: { values: [12, 11, 13, 5, 6], capacity: 8 },
      },
    },
    states: (v, values, params, order) => SORT_STATES[v](values, params, order),
    code: (lang, v, values, params, order) => sortCode(v, lang, values, params, order),
    complexity: (variant) => ({
      bubble: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(n)', { best: 'already in order: one pass', worst: 'reverse order', space: 'auxiliary stack' }),
        why: [
          'A pass over m elements makes m - 1 comparisons and moves each of them a constant number of times (to aux and back). Up to n - 1 passes give n(n - 1)/2 comparisons: O(n²). If the first pass makes no swap the sort stops: O(n).',
          'The moves to and from aux do not change the growth rate, but they make every pass several times more expensive than in array bubble sort, where neighbours are compared in place.',
          `Space is O(n), not O(1) as on an array: up to n - 1 elements wait on aux, because lower elements can only be reached by removing the ones above. ${AUX_STACK}`,
        ],
      },
      selection: {
        rows: row('O(n²)', 'O(n²)', 'O(n²)', 'O(n)', { best: 'every round pops everything', worst: 'every round pops everything', space: 'auxiliary stack' }),
        why: [
          'Every round pops all unsorted elements to be sure it has the smallest (or largest), then pushes the others back: n(n - 1)/2 comparisons for every input, so all cases are O(n²).',
          'An array version makes only one swap per round. Here each round moves all unsorted elements out and back, still O(n) per round.',
          `Space is O(n): up to n - 1 elements wait on aux. ${AUX_STACK}`,
        ],
      },
      insertion: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(n)', { best: 'already in order', worst: 'reverse order', space: 'auxiliary stack' }),
        why: [
          'If the stack is already in the chosen order, every popped element goes straight on top of aux after one comparison, and the final transfer is n moves: O(n).',
          'In reverse order every element must go to the bottom of aux, so all sorted elements step aside and return each time: n(n - 1)/2 comparisons, O(n²). The average case has about half as many.',
          `Space is O(n): aux ends up holding all n elements. ${AUX_STACK}`,
        ],
      },
    }[variant]),
  },

  insertion: {
    title: 'Stack Insertion (PUSH)',
    intro: 'Add a value to a stack. The only possible place is the top.',
    pick: 'The insertion operation',
    fields: ['value', 'capacity'],
    variants: {
      push: {
        label: 'PUSH', tagline: 'add on top',
        description: 'Check that the stack is not full, move top up by one and store the value there. A full stack gives an overflow.',
        example: { values: [10, 20, 30], value: 40, capacity: 6 },
      },
    },
    states: (v, values, params) => pushStates(values, params),
    code: (lang, v, values, params) => pushCode(lang, values, params),
    complexity: () => ({
      rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
      why: [
        'PUSH makes one check, one change of top and one array write, however many elements are below. Nothing is shifted, unlike inserting at the front or middle of an array, which is O(n).',
        'This array has a fixed capacity, so a full stack overflows. A stack that grows its array would copy all elements now and then, making a single PUSH O(n) in the worst case.',
        CONSTANT,
      ],
    }),
  },

  deletion: {
    title: 'Stack Deletion (POP)',
    intro: 'Remove an element from a stack. It is always the top one.',
    pick: 'The deletion operation',
    fields: ['capacity'],
    variants: {
      pop: {
        label: 'POP', tagline: 'remove the top',
        description: 'Check that the stack is not empty, remember the top value and move top down by one. An empty stack gives an underflow.',
        example: { values: [10, 20, 30, 40], capacity: 6 },
      },
    },
    states: (v, values, params) => popStates(values, params),
    code: (lang, v, values, params) => popCode(lang, values, params),
    complexity: () => ({
      rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
      why: [
        'POP makes one check, one array read and one change of top, however many elements are below. Nothing is shifted to close a gap, because the gap is above the new top.',
        'Removing an element from deeper in the stack is not a POP: everything above it would have to be popped first.',
        CONSTANT,
      ],
    }),
  },
};
