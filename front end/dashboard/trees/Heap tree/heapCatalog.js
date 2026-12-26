/*
 * What the workspace needs to know about each operation: techniques, inputs, samples, state and
 * code generators, and complexity. The heap type is the `choice` of a technique. Techniques that
 * belong to one type (Heap Sort, Max/Min Heap Insertion) have no choice.
 */
import { row } from '../../linklist/shared/operations/catalog.js';
import { HEAPS } from './operations/inputs.js';
import { deleteCode, deleteStates } from './operations/deletion.js';
import { insertCode, insertStates } from './operations/insertion.js';
import { searchCode, searchStates } from './operations/searching.js';
import { sortCode, sortStates } from './operations/sorting.js';
import { traversalCode, traversalStates } from './operations/traversal.js';

const choice = {
  title: 'Choose the heap type',
  label: 'Heap type',
  options: [
    { id: 'max', label: 'Max Heap', hint: 'parent ≥ children' },
    { id: 'min', label: 'Min Heap', hint: 'parent ≤ children' },
  ],
};
const SHAPES = [
  ['Mixed', HEAPS.mixed], ['Ascending input', HEAPS.ascending], ['Descending input', HEAPS.descending], ['Equal values', HEAPS.equal],
  ['Negative values', HEAPS.negative], ['Full array', HEAPS.full], ['Single value', [42]], ['Empty', []],
];
const shapes = (rest) => SHAPES.map(([label, values]) => [label, { values, ...rest }]);

const PREPARED = 'The input is made a heap first, with Build Heap in O(n). The times here are for the operation itself.';
const LEVELS = 'A complete tree with n elements has floor(log2 n) + 1 levels, so a path from the root to a leaf is never longer than O(log n).';
const NO_ORDER = 'A heap only orders parents and children. It has no rule for left and right, so it is not a binary search tree, and no comparison rules out a subtree.';

const recursive = (label, tagline, description, why) => ({
  label, tagline, description, choice,
  complexity: () => ({
    rows: row('O(n)', 'O(n)', 'O(n)', 'O(log n)', { space: 'call stack, without the output' }),
    why: ['Every one of the n elements is visited once, and the indices of its children are computed in O(1).', `The recursion needs one open call per level. ${LEVELS}`, why, PREPARED],
  }),
});

/* One extreme is at the root, the other one is not: that depends on the heap type. */
const extreme = (label, word, atRoot) => ({
  label, tagline: `O(1) in a ${atRoot} heap, O(n) in a ${atRoot === 'max' ? 'min' : 'max'} heap`, fields: [], choice,
  description: `In a ${atRoot} heap the ${word} is always the root. In a ${atRoot === 'max' ? 'min' : 'max'} heap it is somewhere among the leaves, so every element has to be compared.`,
  samples: shapes({ target: 60 }),
  complexity: (kind) => (kind === atRoot
    ? {
      rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)', { worst: `always the root of a ${kind} heap` }),
      why: [`This is a ${kind} heap, so the ${word} is at index 0. No element has to be compared.`, `In a ${kind === 'max' ? 'min' : 'max'} heap the same search takes O(n). Switch the heap type to compare both.`, PREPARED],
    }
    : {
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { worst: `not at the root of a ${kind} heap` }),
      why: [`This is a ${kind} heap: its root is the ${kind === 'max' ? 'maximum' : 'minimum'}, not the ${word}. The ${word} is compared with all other elements, n - 1 comparisons.`, `It is always a leaf, so looking only at the leaves would also work. That is still half of the elements, and so O(n).`, `In a ${atRoot} heap the same search takes O(1). Switch the heap type to compare both.`, PREPARED],
    }),
});

const heapSort = (id, label, kind, most) => [id, {
  label, tagline: `with a ${kind} heap`,
  description: `Build a ${kind} heap from the values. Swap its root, the ${most} value, with the last element of the heap, make the heap one element smaller, and restore it with Heapify Down. Repeat until the heap is empty.`,
  complexity: () => ({
    rows: row('O(n)', 'O(n log n)', 'O(n log n)', 'O(1)', { best: 'only if all values are equal', worst: 'also for sorted input', space: 'sorts inside the array' }),
    why: [
      'Build Heap takes O(n). Then the root is extracted n times, and each Heapify Down takes at most O(log n). Together that is O(n log n).',
      `${LEVELS} So no input can make Heap Sort slower than O(n log n), and with different values it is not faster either.`,
      `The sorted section grows in the same array in which the heap shrinks, so no second array is needed. A ${kind} heap is used because its root, the ${most} value, belongs at the end.`,
    ],
  }),
}];

const INSERT_TIME = (what) => ({
  rows: row('O(1)', 'O(1)', 'O(log n)', 'O(1)', { best: 'no swap', average: 'random values, only a few comparisons', worst: 'up to the root' }),
  why: [`Writing the value to the next free index takes O(1). ${what} compares it with one parent per level and stops as soon as no swap is needed.`, `${LEVELS} In the worst case the value goes all the way to the root, so an insertion is guaranteed to take O(log n) at most.`, `Space is O(1): Heapify Up is a loop with two indices. ${PREPARED}`],
});
const INSERTS = [
  ['No swap', { values: [80, 20, 90, 50, 10, 40, 60, 30, 70], value: 55 }], ['One swap', { values: [80, 20, 90, 50, 10, 40, 60, 30, 70], value: 25 }],
];
const EDGE_INSERTS = [
  ['Equal value', { values: HEAPS.equal, value: 80 }], ['Empty heap', { values: [], value: 42 }], ['Heap is full', { values: HEAPS.full, value: 99 }],
];

export const OPERATIONS = {
  traversal: {
    title: 'Heap Traversal',
    intro: 'Visit every element of the complete tree once. No traversal of a heap sorts it.',
    pick: 'Choose a traversal',
    fields: [],
    defaultChoice: 'max',
    samples: shapes(),
    variants: {
      levelOrder: {
        label: 'Level Order', tagline: 'index 0, 1, 2, …', choice,
        description: 'Read the tree level by level, from left to right. The array stores a heap in exactly this order, so one loop over the indices is enough. No queue is needed.',
        complexity: () => ({
          rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { space: 'without the output' }),
          why: ['The loop reads each of the n cells of the heap once.', 'A tree with pointers would need a queue of up to O(n) nodes for this. Here the array already has the order, so one index is enough.', PREPARED],
        }),
      },
      preorder: recursive('Preorder', 'Root → Left → Right', 'Read an element before its subtrees. The root comes first.', 'Along every path the values are in heap order, but the output as a whole is not sorted.'),
      inorder: recursive('Inorder', 'Left → Root → Right', 'Read the left subtree, then the element, then the right subtree. In a binary search tree this gives sorted output. In a heap it does not.', NO_ORDER),
      postorder: recursive('Postorder', 'Left → Right → Root', 'Read both subtrees before the element. The root comes last.', 'Every element comes after its children. Build Heap works bottom-up for the same reason: the subtrees must be finished first.'),
    },
    states: (variant, values, params, kind) => traversalStates(variant, values, kind),
    code: (lang, variant, values, params, kind) => traversalCode(lang, variant, values, kind),
  },

  searching: {
    title: 'Heap Searching',
    intro: 'The root is known at once. Everything else needs a linear search.',
    pick: 'Choose a search',
    fields: ['target'],
    defaultChoice: 'max',
    variants: {
      search: {
        label: 'Search Value', tagline: 'linear search', choice,
        description: 'Compare the elements one by one, from index 0 on. Stop at the first equal value or at the end of the heap.',
        samples: [
          ['In the middle', { values: HEAPS.mixed, target: 60 }], ['Not in the heap', { values: HEAPS.mixed, target: 65 }], ['Equal values', { values: HEAPS.equal, target: 50 }],
          ['Negative values', { values: HEAPS.negative, target: -8 }], ['Single value', { values: [42], target: 42 }], ['Empty heap', { values: [], target: 60 }],
        ],
        complexity: () => ({
          rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'the root', worst: 'last, or not in the heap' }),
          why: ['In the worst case all n elements are compared.', NO_ORDER, `The search is one loop, so space is O(1). ${PREPARED}`],
        }),
      },
      maximum: extreme('Find Maximum', 'maximum', 'max'),
      minimum: extreme('Find Minimum', 'minimum', 'min'),
    },
    states: (variant, values, { target }, kind) => searchStates(variant, values, target, kind),
    code: (lang, variant, values, { target }, kind) => searchCode(lang, variant, values, target, kind),
  },

  sorting: {
    title: 'Heap Sort',
    intro: 'Build a heap, then move its root behind the heap until nothing is left.',
    pick: 'Choose the order',
    fields: [],
    samples: [
      ['Mixed', { values: [40, 10, 60, 30, 20, 50] }], ['Already sorted', { values: HEAPS.ascending }], ['Reverse order', { values: HEAPS.descending }], ['Equal values', { values: HEAPS.equal }],
      ['Negative values', { values: HEAPS.negative }], ['Full array', { values: HEAPS.full }], ['Single value', { values: [42] }], ['No values', { values: [] }],
    ],
    variants: Object.fromEntries([heapSort('ascending', 'Heap Sort Ascending', 'max', 'largest'), heapSort('descending', 'Heap Sort Descending', 'min', 'smallest')]),
    states: (variant, values) => sortStates(variant, values),
    code: (lang, variant, values) => sortCode(lang, variant, values),
  },

  insertion: {
    title: 'Heap Insertion',
    intro: 'A new value always goes to the next free index. Heapify Up then moves it to its place.',
    pick: 'Choose a technique',
    fields: ['value'],
    defaultChoice: 'max',
    variants: {
      node: {
        label: 'Insert Node', tagline: 'either heap type', choice,
        description: 'Write the value to the next free index, so that the tree stays complete. Then compare it with its parent and swap both, until the heap property holds again.',
        samples: [...INSERTS, ['New maximum', { values: HEAPS.mixed, value: 95 }], ['New minimum', { values: HEAPS.mixed, value: 5 }], ...EDGE_INSERTS],
        complexity: () => INSERT_TIME('Heapify Up'),
      },
      maxHeap: {
        label: 'Max Heap Insertion', tagline: 'larger values go up',
        description: 'Insert at the next free index. While the new value is larger than its parent, both change places.',
        samples: [['Up to the root', { values: HEAPS.mixed, value: 95 }], ...INSERTS, ...EDGE_INSERTS],
        complexity: () => INSERT_TIME('Heapify Up of the max heap'),
      },
      minHeap: {
        label: 'Min Heap Insertion', tagline: 'smaller values go up',
        description: 'Insert at the next free index. While the new value is smaller than its parent, both change places.',
        samples: [['Up to the root', { values: HEAPS.mixed, value: 5 }], ...INSERTS, ...EDGE_INSERTS],
        complexity: () => INSERT_TIME('Heapify Up of the min heap'),
      },
      build: {
        label: 'Build Heap', tagline: 'all values at once, bottom-up', fields: [], choice,
        description: 'Turn an unordered array into a heap. Start at the last element that has a child, index floor(n / 2) - 1, and run Heapify Down at every index back to 0. The values are not inserted one by one.',
        samples: SHAPES.map(([label, values]) => [label, { values, value: 55 }]),
        complexity: () => ({
          rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { space: 'inside the array' }),
          why: [
            'One Heapify Down can take O(log n), but most of them are much shorter. About n / 2 elements are leaves and need nothing, n / 4 can go down one level, n / 8 two levels, and so on. Only the root can go down all levels.',
            'Added up, n / 4 · 1 + n / 8 · 2 + n / 16 · 3 + … is less than n. So all swaps together are O(n).',
            'Inserting the values one by one goes the other way: half of the elements are at the bottom and may have to go up all levels. That is O(n log n) in the worst case.',
          ],
        }),
      },
    },
    states: (variant, values, params, kind) => insertStates(variant, values, params, kind),
    code: (lang, variant, values, params, kind) => insertCode(lang, variant, values, params, kind),
  },

  deletion: {
    title: 'Heap Deletion',
    intro: 'The last element fills the gap, so the tree stays complete. Then the heap property is restored.',
    pick: 'Choose a deletion',
    fields: ['value'],
    defaultChoice: 'max',
    variants: {
      root: {
        label: 'Extract Root', tagline: 'the maximum or minimum', fields: [], choice,
        description: 'Take out the root, which is the maximum of a max heap or the minimum of a min heap. The last element moves to the root and goes down with Heapify Down.',
        samples: shapes({ value: 60 }),
        complexity: () => ({
          rows: row('O(1)', 'O(log n)', 'O(log n)', 'O(1)', { best: 'the replacement stays at the root', worst: 'down to a leaf' }),
          why: ['Reading the root and moving the last element take O(1). Heapify Down makes at most two comparisons and one swap per level.', `${LEVELS} The replacement comes from the lowest level, so it usually goes down most of the way again.`, `Space is O(1): Heapify Down is a loop. ${PREPARED}`],
        }),
      },
      specific: {
        label: 'Delete Specific Node', tagline: 'search, then repair', choice,
        description: 'Find the value with a linear search. The last element takes its place. If it beats its new parent it goes up with Heapify Up, otherwise it goes down with Heapify Down. Of equal values, only the first one is deleted.',
        samples: [
          ['Heapify Down', { values: [60, 70, 20, 30, 50, 40, 90, 10, 80], value: 60 }], ['Heapify Up (max heap)', { values: [100, 40, 90, 10, 20, 80, 70], value: 10 }], ['Heapify Up (min heap)', { values: [10, 60, 20, 90, 70, 30, 40], value: 90 }],
          ['Last element', { values: [40, 60, 80, 20, 10, 30, 90, 70, 50], value: 50 }], ['Equal values', { values: HEAPS.equal, value: 50 }], ['Not in the heap', { values: HEAPS.mixed, value: 65 }],
          ['Only element', { values: [42], value: 42 }], ['Empty heap', { values: [], value: 42 }],
        ],
        complexity: () => ({
          rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'found at once, and nothing to repair', worst: 'search O(n), repair O(log n)' }),
          why: ['Finding the value needs a linear search, O(n). Restoring the heap property afterwards takes only O(log n), one path up or down. The search decides, so together it is O(n).', NO_ORDER, 'The replacement can come from another branch. Then it may beat its new parent, and Heapify Down alone would leave the heap broken.', PREPARED],
        }),
      },
      last: {
        label: 'Delete Last Node', tagline: 'no heapify needed', fields: [], choice,
        description: 'Remove the element at the highest index by making the size one smaller. All other elements keep their index, so no comparison is needed.',
        samples: shapes({ value: 60 }),
        complexity: () => ({
          rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
          why: ['The last element is at index size - 1. It is a leaf, so removing it changes no other parent or child.', 'The deleted value is whatever happens to be last. It is neither the minimum nor the maximum in general.', PREPARED],
        }),
      },
    },
    states: (variant, values, params, kind) => deleteStates(variant, values, params, kind),
    code: (lang, variant, values, params, kind) => deleteCode(lang, variant, values, params, kind),
  },
};

Object.values(OPERATIONS).forEach((spec) => {
  spec.complexity = (variant, kind) => spec.variants[variant].complexity(kind);
  // The first sample is what a technique starts with.
  Object.values(spec.variants).forEach((v) => { [[, v.example]] = v.samples ?? spec.samples; });
});
