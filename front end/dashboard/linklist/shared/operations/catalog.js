/*
 * What the generic linked-list workspace needs to know about each operation: its
 * variants (with examples), the extra inputs each variant takes, how to validate them,
 * how to generate execution states and code, and its complexity.
 *
 * Complexities describe the implementations in this folder (verified against them in
 * the logic tests), for a list that keeps only a head pointer. A list type whose
 * operations differ in wording or cost (the doubly list keeps a tail) supplies overrides
 * in its adapter's `catalog`; operationSpec(type, operation) merges them in.
 */
import { traversalCode, traversalStates } from './traversal.js';
import { searchCode, searchStates } from './searching.js';
import { insertionCode, insertionStates } from './insertion.js';
import { deletionCode, deletionStates } from './deletion.js';
import { SORTS } from './sorting/index.js';
import { circularTraversalCode, circularTraversalStates } from './circular/traversal.js';
import { circularSearchCode, circularSearchStates } from './circular/searching.js';
import { CIRCULAR_SORTS } from './circular/sorting/index.js';
import { EMPTY_LIST_DELETE, validatePosition, validateValue } from '../structures/validation.js';

/* A ring has no null to stop at, so its walks and sorts have their own loops (./circular). Insertion and deletion are shared by every type. */
const ring = (type) => Boolean(type.shape?.circular);
const sortsOf = (type) => (ring(type) ? CIRCULAR_SORTS : SORTS);

export const row = (best, average, worst, space, notes = {}) => [
  { name: 'Best Case', value: best, note: notes.best },
  { name: 'Average Case', value: average, note: notes.average },
  { name: 'Worst Case', value: worst, note: notes.worst },
  { name: 'Space Complexity', value: space, note: notes.space },
];

/* Big O / Omega / Theta texts generated from the actual rows of the operation. */
export function notationsFor(rows, label) {
  const [best, , worst] = rows.map((r) => r.value.replace(/^O/, ''));
  return [
    { symbol: 'O', name: 'Big O – upper bound', text: `${label} never needs more than O${worst} time: that is its worst case.` },
    { symbol: 'Ω', name: 'Big Omega – lower bound', text: `It always needs at least Ω${best} time, even on its luckiest input.` },
    {
      symbol: 'Θ',
      name: 'Big Theta – tight bound',
      text: best === worst
        ? `The lower and upper bounds match, so ${label} is Θ${best} on every input.`
        : `The bounds differ, so no single Θ covers every input: the best case is Θ${best} and the worst case is Θ${worst}.`,
    },
  ];
}

export const AUX = 'Auxiliary space counts only the extra memory the algorithm uses. The n nodes of the list are the data itself (O(n) storage) and are not counted.';

export const OPERATIONS = {
  traversal: {
    title: 'Traversal',
    intro: 'Start at head and follow the next pointers node by node until the pointer becomes null.',
    pick: 'Choose a traversal',
    variants: {
      forward: {
        label: 'Forward Traversal', tagline: 'head → … → null',
        description: 'Visit every node from head to the last node, following next. A singly linked list can only be walked in this one direction.',
        example: { values: [10, 20, 30, 40, 50] },
      },
    },
    variantIds: (type) => type.traversals,
    fields: () => [],
    states: (type, variant, values) => (ring(type) ? circularTraversalStates(type, values, variant) : traversalStates(type, values, variant)),
    code: (type, lang, variant, values) => (ring(type) ? circularTraversalCode(type, lang, values, variant) : traversalCode(type, lang, values, variant)),
    complexity: () => ({
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)'),
      why: [
        'Traversal must reach every node, and the only way to reach a node is to follow the next pointer of the node before it. n nodes always mean n moves, so every case is O(n).',
        `Space is O(1): one pointer, cur, whatever the length. ${AUX}`,
      ],
    }),
  },

  searching: {
    title: 'Searching',
    intro: 'Walk from head comparing each node with the target and stop at the first match.',
    pick: 'Choose a search',
    variants: {
      sequential: {
        label: 'Sequential Search', tagline: 'compare node by node',
        description: 'Compare each node with the target, following next, and stop at the first match or at null. With duplicates the first (closest to head) is reported.',
        example: { values: [12, 7, 25, 7, 31], target: 7 },
      },
    },
    variantIds: () => ['sequential'],
    fields: () => ['target'],
    states: (type, variant, values, params) => (ring(type) ? circularSearchStates : searchStates)(type, values, params),
    code: (type, lang, variant, values, params) => (ring(type) ? circularSearchCode : searchCode)(type, lang, values, params),
    complexity: () => ({
      rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'target at head', worst: 'last node or absent' }),
      why: [
        'Best case O(1): the head already holds the target, so one comparison is enough. Average and worst case O(n): the target is further along or missing, and every node before it has to be reached through next pointers.',
        'Binary search does not help here: jumping to the middle of a linked list already costs O(n) pointer moves, so a sorted list is still searched sequentially.',
        `Space is O(1): cur and position. ${AUX}`,
      ],
    }),
  },

  sorting: {
    title: 'Sorting',
    intro: 'Put the nodes in order by changing next pointers. Every algorithm here relinks the original nodes; no value is copied between nodes.',
    pick: 'Choose a sorting algorithm',
    hasOrder: true,
    variants: {
      bubble: {
        label: 'Bubble Sort', tagline: 'swap neighbouring nodes',
        description: 'Compare neighbouring nodes in passes; when a pair is out of order, swap the two NODES with three pointer changes. Stops after a pass with no swap.',
        example: { values: [29, 10, 14, 37, 13] },
      },
      selection: {
        label: 'Selection Sort', tagline: 'move the extreme node',
        description: 'Find the smallest (or largest) unsorted node, unlink it and append it to the end of a sorted list. Repeat until the unsorted list is empty.',
        example: { values: [64, 25, 12, 22, 11] },
      },
      insertion: {
        label: 'Insertion Sort', tagline: 'link into a sorted list',
        description: 'Take the unsorted nodes one at a time and link each into its place in a growing sorted list, checking the sorted tail and head first.',
        example: { values: [12, 11, 13, 5, 6] },
      },
      merge: {
        label: 'Merge Sort', tagline: 'split, sort, merge',
        description: 'Find the middle with slow / fast pointers, cut the list in two, sort each half recursively and merge them by relinking nodes.',
        example: { values: [38, 27, 43, 3, 9, 82, 10] },
      },
    },
    variantIds: () => ['bubble', 'selection', 'insertion', 'merge'],
    fields: () => [],
    states: (type, variant, values, params, order) => sortsOf(type)[variant].states(type, values, order),
    code: (type, lang, variant, values, params, order) => sortsOf(type)[variant].code(type, lang, values, order),
    complexity: (variant) => ({
      bubble: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'already sorted: one pass', worst: 'reverse order' }),
        why: [
          'Each pass walks the unsorted part comparing neighbours, and each pass places one more node, so up to n - 1 passes of up to n - 1 comparisons: O(n²) on average and in the worst case. If a pass makes no swap the list is sorted and the loop stops, so an already sorted list costs one pass: O(n).',
          'A swap is three pointer updates (cur.next, nxt.next and prev.next or head), whatever the values are. The nodes themselves never move or change.',
          `Auxiliary space O(1): prev, cur, nxt, end and swapped. ${AUX}`,
        ],
      },
      selection: {
        rows: row('O(n²)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'every round scans all', worst: 'every round scans all' }),
        why: [
          'Every round scans the whole unsorted list to be sure it has the extreme node: n - 1 + n - 2 + … + 1 = n(n - 1)/2 comparisons on every input, so all cases are O(n²).',
          'Moving the chosen node costs O(1): unlink it with its predecessor (remembered during the scan) and append it after sortedTail. That is the linked-list advantage over shifting array elements.',
          `Auxiliary space O(1): a handful of pointers (the extreme node, its predecessor, prev, cur, sortedHead, sortedTail). ${AUX}`,
        ],
      },
      insertion: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'sorted or reverse-sorted input', worst: 'each node goes deep inside' }),
        why: [
          'Each node is first compared with the sorted tail and then the sorted head. If it belongs at either end it is linked in O(1), so already sorted and reverse-sorted lists take O(n). Otherwise a scan from sortedHead finds its place, up to the length of the sorted list: O(n²) on average and in the worst case.',
          'Placing a node changes two pointers; nothing is shifted, unlike insertion sort on an array.',
          `Auxiliary space O(1): sortedHead, sortedTail, cur, nextNode and pos. ${AUX}`,
        ],
      },
      merge: {
        rows: row('O(n log n)', 'O(n log n)', 'O(n log n)', 'O(log n)', { space: 'recursion stack only' }),
        why: [
          'The list is halved until the pieces have one node: about log₂ n levels. On each level, finding the middles and merging touch every node a constant number of times, O(n) per level, so O(n log n) on every input.',
          'Merging two lists relinks nodes, so unlike array merge sort it needs no O(n) temporary array. The only extra memory is the recursion stack, one frame per level: O(log n).',
          AUX,
        ],
      },
    }[variant]),
  },

  insertion: {
    title: 'Insertion',
    intro: 'Create a node and link it in. Positions are zero-based: 0 is the beginning, n is the end, 1 to n - 1 are in the middle.',
    pick: 'Choose where to insert',
    variants: {
      beginning: {
        label: 'Insert at Beginning', tagline: 'position 0',
        description: 'The new node points to the old head and becomes the head. Nothing else changes.',
        example: { values: [20, 30, 40], value: 10 },
      },
      end: {
        label: 'Insert at End', tagline: 'position n',
        description: 'Walk to the last node (the one whose next is null) and link the new node after it.',
        example: { values: [10, 20, 30], value: 40 },
      },
      middle: {
        label: 'Insert at Middle', tagline: 'position 1 to n - 1',
        description: 'Walk to the node before the position, point the new node at its successor, then link the predecessor to the new node.',
        example: { values: [10, 20, 40, 50], value: 30, position: 2 },
      },
    },
    variantIds: () => ['beginning', 'end', 'middle'],
    fields: (variant) => (variant === 'middle' ? ['value', 'position'] : ['value']),
    positionRule: (n) => ({
      n, min: 1, max: n - 1,
      rule: 'Insert at Middle uses positions 1 to n - 1; position 0 is Insert at Beginning and position n is Insert at End.',
      tooShort: `Insert at Middle needs at least 2 nodes, so that the new node has a node on each side. This list has ${n}. Use Insert at Beginning or Insert at End instead.`,
    }),
    states: (type, variant, values, params) => insertionStates(type, values, { variant, ...params }),
    code: (type, lang, variant, values, params) => insertionCode(type, lang, values, { variant, ...params }),
    complexity: (variant) => ({
      beginning: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['Two pointer updates (newNode.next and head) and no walking, whatever the length: O(1) in every case. On an array the same insertion is O(n), because every element has to shift right.', `Space O(1): the new node is the data being added, not extra working memory. ${AUX}`],
      },
      end: {
        rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { best: 'still walks to the end' }),
        why: ['The list only knows its head, so reaching the last node takes n - 1 pointer moves in every case, then one pointer update: O(n). (Keeping a tail pointer would make this O(1).)', `Space O(1): one walking pointer, cur. ${AUX}`],
      },
      middle: {
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'position 1', worst: 'position n - 1' }),
        why: ['prev needs position - 1 moves to reach the node before the position, then two pointers change. At position 1 prev is already head, so the best case is O(1); positions further along cost up to n - 2 moves, O(n) on average and in the worst case.', `Space O(1): prev and the loop counter. ${AUX}`],
      },
    }[variant]),
  },

  deletion: {
    title: 'Deletion',
    intro: 'Unlink a node and free it. Positions are zero-based: 0 is the first node, n - 1 the last, 1 to n - 2 are internal.',
    pick: 'Choose what to delete',
    variants: {
      beginning: {
        label: 'Delete at Beginning', tagline: 'position 0',
        description: 'Move head to the second node and free the old first node.',
        example: { values: [10, 20, 30, 40] },
      },
      end: {
        label: 'Delete at End', tagline: 'position n - 1',
        description: 'Walk to the second-last node, set its next to null and free the old last node.',
        example: { values: [10, 20, 30, 40] },
      },
      middle: {
        label: 'Delete at Middle', tagline: 'position 1 to n - 2',
        description: 'Walk to the node before the position, link it straight to the node after, and free the node in between.',
        example: { values: [10, 20, 30, 40, 50], position: 2 },
      },
    },
    variantIds: () => ['beginning', 'end', 'middle'],
    fields: (variant) => (variant === 'middle' ? ['position'] : []),
    emptyError: EMPTY_LIST_DELETE,
    positionRule: (n) => ({
      n, min: 1, max: n - 2,
      rule: 'Delete at Middle uses internal positions 1 to n - 2 (a node with a node on each side); position 0 is Delete at Beginning and n - 1 is Delete at End.',
      tooShort: `Delete at Middle needs at least 3 nodes, so that the deleted node has a node on each side. This list has ${n}. Use Delete at Beginning or Delete at End instead.`,
    }),
    states: (type, variant, values, params) => deletionStates(type, values, { variant, ...params }),
    code: (type, lang, variant, values, params) => deletionCode(type, lang, values, { variant, ...params }),
    complexity: (variant) => ({
      beginning: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['One pointer update (head = head.next) and one free, whatever the length: O(1). On an array, deleting the first element is O(n) because the rest shift left.', `Space O(1): one temporary pointer. ${AUX}`],
      },
      end: {
        rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { best: 'still walks to the end' }),
        why: ['The second-last node has to be found, and a singly linked list cannot step backwards from the last node, so the walk from head takes n - 2 moves in every case: O(n). Even a tail pointer would not help, because the new tail is the node before it.', `Space O(1): prev and last. ${AUX}`],
      },
      middle: {
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'position 1', worst: 'position n - 2' }),
        why: ['prev needs position - 1 moves to reach the node before the target, then one pointer changes. At position 1 prev is already head, so the best case is O(1); deeper positions cost up to n - 3 moves, O(n) on average and in the worst case.', `Space O(1): prev, target and the loop counter. ${AUX}`],
      },
    }[variant]),
  },
};

/*
 * The operation as the workspace shows it for one list type: the shared entry above with
 * the type's overrides (type.catalog[operation]: intro, variant texts, complexity) merged
 * in. Variant ids, inputs, validation and the generators always come from the shared entry.
 */
export function operationSpec(type, operation) {
  const base = OPERATIONS[operation];
  const own = type?.catalog?.[operation];
  if (!own) return base;
  const variants = { ...base.variants };
  Object.entries(own.variants ?? {}).forEach(([id, v]) => { variants[id] = { ...base.variants[id], ...v }; });
  return {
    ...base,
    ...(own.intro ? { intro: own.intro } : {}),
    variants,
    complexity: (variant) => own.complexity?.(variant) ?? base.complexity(variant),
  };
}

/*
 * Validates the extra inputs of a variant. Returns { params, errors, invalid }.
 * `n` is the list length, or null when the list itself is invalid.
 */
export function validateFields(operation, variant, texts, n) {
  const spec = OPERATIONS[operation];
  const params = {};
  const errors = [];
  const invalid = {};
  spec.fields(variant).forEach((field) => {
    let res;
    if (field === 'target') res = validateValue(texts.target, 'the value to search for');
    else if (field === 'value') res = validateValue(texts.value, 'the value to insert');
    else res = validatePosition(texts.position, { ...spec.positionRule(n ?? 0), n });
    if (res.error) { errors.push(res.error); invalid[field] = true; } else params[field] = res.value;
  });
  return { params, errors, invalid };
}

/* Why the generated input cannot run this variant (e.g. after switching variant), or null. */
export function activeIssue(operation, variant, active) {
  const n = active.values.length;
  if (operation === 'deletion' && n === 0) return OPERATIONS.deletion.emptyError;
  if (!OPERATIONS[operation].fields(variant).includes('position')) return null;
  const { min, max, tooShort } = OPERATIONS[operation].positionRule(n);
  if (max < min) return tooShort;
  const p = active.params.position;
  if (!Number.isInteger(p) || p < min || p > max) return `Position ${p ?? '(none)'} is not valid here: use a position from ${min} to ${max}.`;
  return null;
}
