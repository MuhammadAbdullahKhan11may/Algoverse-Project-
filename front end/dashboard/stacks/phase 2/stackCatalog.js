/*
 * What the workspace needs to know about each operation of the linked stack: variants and
 * examples, inputs, state and code generators, and complexity. The complexities describe
 * the implementations in operations/.
 */
import { row } from '../../linklist/shared/operations/catalog.js';
import { traversalCode, traversalStates } from './operations/traversal.js';
import { searchCode, searchStates } from './operations/searching.js';
import { SORT_STATES, sortCode } from './operations/sorting.js';
import { pushCode, pushStates } from './operations/push.js';
import { popCode, popStates } from './operations/pop.js';

const ONLY_EXTRA = 'Auxiliary space counts only the extra memory the algorithm uses, not the stack itself.';
const AUX_NODES = 'Each pop frees a node before the next push creates one, so the total number of nodes never exceeds n.';

export const OPERATIONS = {
  traversal: {
    title: 'Linked Stack Traversal',
    intro: 'Read every node from the top down to the bottom by following the next pointers.',
    pick: 'Choose a traversal',
    fields: [],
    variants: {
      topDown: {
        label: 'Top to Bottom', tagline: 'top → … → null',
        description: 'Start at the node top points to and follow next until it is null. The last value pushed is read first, which is the LIFO order.',
        example: { values: [10, 20, 30, 40, 50] },
      },
    },
    states: (v, values) => traversalStates(values),
    code: (lang, v, values) => traversalCode(lang, values),
    complexity: () => ({
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { space: 'not counting the output' }),
      why: [
        'Each of the n nodes is visited once and each link is followed once, whatever the values are, so all cases are O(n).',
        `Space is O(1): one pointer, current. ${ONLY_EXTRA}`,
      ],
    }),
  },

  searching: {
    title: 'Linked Stack Searching',
    intro: 'Find a value when only the top node can be read, then put the stack back exactly as it was.',
    pick: 'Choose a search',
    fields: ['target'],
    variants: {
      linear: {
        label: 'Linear Search', tagline: 'with an auxiliary stack',
        description: 'Compare the top value with the target. If it differs, move it to an auxiliary stack to uncover the next one. At the end, push everything back.',
        example: { values: [12, 7, 25, 7, 31], target: 25 },
      },
    },
    states: (v, values, params) => searchStates(values, params),
    code: (lang, v, values, params) => searchCode(lang, values, params),
    complexity: () => ({
      rows: row('O(1)', 'O(n)', 'O(n)', 'O(n)', { best: 'target on top', worst: 'at the bottom or absent', space: 'auxiliary stack' }),
      why: [
        'Best case O(1): the target is on top, so one comparison is enough and nothing is moved. Otherwise each value above the target is compared once and moved twice (out and back): O(n) on average and in the worst case.',
        'Walking down the next pointers would avoid the moves, but it reads nodes below the top, which a stack does not allow.',
        `Space is O(n): up to n values wait on the auxiliary stack. ${AUX_NODES}`,
      ],
    }),
  },

  sorting: {
    title: 'Linked Stack Sorting',
    intro: 'Sort a linked stack: with an auxiliary stack, or by relinking its nodes.',
    pick: 'Choose a sorting algorithm',
    hasOrder: true,
    fields: [],
    variants: {
      bubble: {
        label: 'Bubble Sort', tagline: 'carry one value down',
        description: 'Carry a value down the stack and compare it with the one below. One of the two goes to aux, the other is carried on and ends in its final place. Stops after a pass with no swap.',
        example: { values: [29, 10, 14, 37, 13] },
      },
      insertion: {
        label: 'Insertion Sort', tagline: 'insert into sorted aux',
        description: 'Pop one value at a time and insert it into an auxiliary stack that is always sorted. Emptying aux at the end gives the sorted stack.',
        example: { values: [12, 11, 13, 5, 6] },
      },
      merge: {
        label: 'Merge Sort', tagline: 'split and relink nodes',
        description: 'Cut the list in two until each part has one node, then merge the sorted parts by changing next pointers. The nodes stay the same; only their links change.',
        example: { values: [38, 27, 43, 3, 9, 82] },
      },
    },
    states: (v, values, params, order) => SORT_STATES[v](values, params, order),
    code: (lang, v, values, params, order) => sortCode(v, lang, values, params, order),
    complexity: (variant) => ({
      bubble: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(n)', { best: 'already in order: one pass', worst: 'reverse order', space: 'auxiliary stack' }),
        why: [
          'A pass over m values makes m - 1 comparisons and moves each value a constant number of times. Up to n - 1 passes give n(n - 1)/2 comparisons: O(n²). If the first pass makes no swap the sort stops: O(n).',
          'Counting the nodes at the start is one extra walk, O(n), and does not change the total.',
          `Space is O(n): up to n - 1 values wait on aux during a pass. ${AUX_NODES}`,
        ],
      },
      insertion: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(n)', { best: 'already in order', worst: 'reverse order', space: 'auxiliary stack' }),
        why: [
          'If the stack is already in the chosen order, every popped value goes straight on top of aux after one comparison, and the final transfer is n moves: O(n).',
          'In reverse order every value must go to the bottom of aux, so all sorted values step aside and return each time: n(n - 1)/2 comparisons, O(n²). The average case has about half as many.',
          `Space is O(n): aux ends up holding all n values. ${AUX_NODES}`,
        ],
      },
      merge: {
        rows: row('O(n log n)', 'O(n log n)', 'O(n log n)', 'O(log n)', { best: 'always splits fully', worst: 'always splits fully', space: 'recursion only' }),
        why: [
          'The list is halved about log₂ n times. On each of those levels, finding the middles and merging handle every node a constant number of times, O(n) per level: O(n log n) in every case. Sorted input saves some comparisons but not the splitting.',
          'Space is O(log n), less than the O(n) of merge sort on an array: nodes are relinked instead of copied, so no second array or stack is needed. What remains is one function call per level of halving, each with a few pointers.',
          'It works on the list inside the stack, so it follows links below the top. That is why it is a member of the stack and not a function that uses only push and pop.',
        ],
      },
    }[variant]),
  },

  insertion: {
    title: 'Linked Stack Insertion (PUSH)',
    intro: 'Add a value to a linked stack. The only possible place is the top, the head of the list.',
    pick: 'The insertion operation',
    fields: ['value'],
    variants: {
      push: {
        label: 'PUSH', tagline: 'insert at the head',
        description: 'Allocate a node, store the value, point its next to the current top, then move top to the new node.',
        example: { values: [10, 20, 30], value: 40 },
      },
    },
    states: (v, values, params) => pushStates(values, params),
    code: (lang, v, values, params) => pushCode(lang, values, params),
    complexity: () => ({
      rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)', { space: 'one node' }),
      why: [
        'PUSH allocates one node and writes its value and two pointers, however many nodes are below. No node is visited or moved.',
        'There is no capacity and no overflow check, and never a slow PUSH that copies everything into a bigger array. The price is one extra pointer per value and one allocation per PUSH. Only running out of memory can make it fail.',
        'Space is O(1): the one new node.',
      ],
    }),
  },

  deletion: {
    title: 'Linked Stack Deletion (POP)',
    intro: 'Remove a node from a linked stack. It is always the top one, the head of the list.',
    pick: 'The deletion operation',
    fields: [],
    variants: {
      pop: {
        label: 'POP', tagline: 'remove the head',
        description: 'Check that the stack is not empty, remember the top node and its value, move top to the node below, then free the removed node.',
        example: { values: [10, 20, 30, 40] },
      },
    },
    states: (v, values) => popStates(values),
    code: (lang, v, values) => popCode(lang, values),
    complexity: () => ({
      rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
      why: [
        'POP reads one node, moves one pointer and frees one node, however many nodes are below. The new top is found through the next pointer of the old one, without a search.',
        'Removing a node from deeper in the stack is not a POP: everything above it would have to be popped first.',
        `Space is O(1): one pointer and one value. ${ONLY_EXTRA}`,
      ],
    }),
  },
};
