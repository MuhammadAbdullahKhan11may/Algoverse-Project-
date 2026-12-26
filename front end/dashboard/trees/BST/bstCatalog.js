/*
 * What the workspace needs to know about each operation: techniques, inputs, samples, state and
 * code generators, and complexity.
 */
import { row } from '../../linklist/shared/operations/catalog.js';
import { TREES } from './operations/inputs.js';
import { traversalCode, traversalStates } from './operations/traversal.js';
import { searchCode, searchStates } from './operations/searching.js';
import { sortCode, sortStates } from './operations/sorting.js';
import { insertCode, insertStates } from './operations/insertion.js';
import { deleteCode, deleteStates } from './operations/deletion.js';

const SHAPES = [
  ['Balanced', TREES.balanced], ['Left-skewed', TREES.left], ['Right-skewed', TREES.right], ['Mixed', TREES.mixed], ['Small', TREES.small],
];
const shapes = (rest) => SHAPES.map(([label, values]) => [label, { values, ...rest?.[label] }]);
const EMPTY = ['Empty tree', { values: [] }];

const HEIGHT = 'h is the height of the tree. If keys arrive in random order, h is O(log n) on average. An ordinary BST does not balance itself: keys that arrive in sorted order form a chain, and then h = n.';
const byHeight = (best, space = 'O(1)', notes = {}) => row('O(1)', 'O(log n)', 'O(n)', space, { best, average: 'height O(log n)', worst: 'tree is a chain', ...notes });
const STACK = 'The recursion needs O(h) space, because there is one open call for every level: O(log n) for a balanced-looking tree, O(n) for a chain.';
const everyNode = (space, note) => row('O(n)', 'O(n)', 'O(n)', space, { space: note });

const recursive = (label, tagline, description) => ({
  label, tagline, description,
  complexity: {
    rows: everyNode('O(h)', 'call stack, without the output'),
    why: ['Every one of the n nodes is visited once, and every null pointer is checked once. The shape of the tree does not matter, so all cases are O(n).', `${STACK} The list with the output is not counted.`],
  },
});

const replacement = {
  title: 'Choose the replacement',
  label: 'Replacement node',
  options: [
    { id: 'successor', label: 'Inorder successor', hint: 'smallest on the right' },
    { id: 'predecessor', label: 'Inorder predecessor', hint: 'largest on the left' },
  ],
};
const find = (what) => `The path from the root to ${what} is at most h nodes long. ${HEIGHT}`;

export const OPERATIONS = {
  traversal: {
    title: 'BST Traversal',
    intro: 'Visit every node once. The techniques differ only in when a node is visited.',
    pick: 'Choose a traversal',
    fields: [],
    samples: [...shapes(), EMPTY],
    variants: {
      inorder: recursive('Inorder', 'Left → Node → Right', 'Read the left subtree, then the node, then the right subtree. In a binary search tree this gives the keys in ascending order.'),
      preorder: recursive('Preorder', 'Node → Left → Right', 'Read the node before its subtrees. The root comes first. Inserting the keys in this order gives the same tree again.'),
      postorder: recursive('Postorder', 'Left → Right → Node', 'Read both subtrees before the node. The root comes last. This is the order in which a tree can be freed.'),
      levelOrder: {
        label: 'Level Order', tagline: 'level by level, with a queue',
        description: 'Breadth-first search: take the front node from a queue, visit it, and enqueue its children. This reads the tree level by level, from left to right.',
        complexity: {
          rows: everyNode('O(w)', 'queue; w = largest width'),
          why: [
            'Every node enters the queue once and leaves it once, and both take O(1). That makes O(n) for every shape of the tree.',
            'The queue never holds more than two neighbouring levels, so it needs O(w) space, where w is the largest number of nodes on one level. In a chain w is 1; in a full tree the last level holds about n / 2 nodes.',
          ],
        },
      },
    },
    states: (variant, keys) => traversalStates(variant, keys),
    code: (lang, variant, keys) => traversalCode(lang, variant, keys),
  },

  searching: {
    title: 'BST Searching',
    intro: 'Follow one path down from the root instead of looking at every node.',
    pick: 'Choose a search',
    fields: ['target'],
    variants: {
      search: {
        label: 'BST Search', tagline: 'smaller: left, larger: right',
        description: 'Compare the target with the current node. If it is smaller go left, if it is larger go right. Stop when it is found or when there is no node any more.',
        samples: [
          ['Leaf', { values: TREES.balanced, target: 60 }], ['Root', { values: TREES.balanced, target: 50 }], ['Not in the tree', { values: TREES.balanced, target: 65 }],
          ['Left-skewed', { values: TREES.left, target: 20 }], ['Right-skewed', { values: TREES.right, target: 60 }], ['Mixed', { values: TREES.mixed, target: 35 }], ['Small', { values: TREES.small, target: 30 }],
          ['Empty tree', { values: [], target: 60 }],
        ],
        complexity: {
          rows: byHeight('the target is the root'),
          why: ['Every comparison rules out one subtree and goes one level down, so there are at most h comparisons.', HEIGHT, 'Space is O(1): one pointer.'],
        },
      },
      ...Object.fromEntries([['minimum', 'Search Minimum', 'left', 'smaller'], ['maximum', 'Search Maximum', 'right', 'larger']].map(([id, label, side, what]) => [id, {
        label, tagline: `always go ${side}`, fields: [],
        description: `Start at the root and follow the ${side} pointers. The last node has no ${side} child, so no key is ${what}. No keys are compared.`,
        samples: [...shapes({}).map(([name, s]) => [name, { ...s, target: 60 }]), ['Empty tree', { values: [], target: 60 }]],
        complexity: {
          rows: byHeight(`root has no ${side} child`),
          why: [`Every step goes one level down along the ${side} pointers, so at most h nodes are visited.`, HEIGHT, 'Space is O(1): one pointer.'],
        },
      }])),
    },
    states: (variant, keys, { target }) => searchStates(variant, keys, target),
    code: (lang, variant, keys, { target }) => searchCode(lang, variant, keys, target),
  },

  sorting: {
    title: 'BST Sorting',
    intro: 'Get sorted output from the order of the tree. No node is moved: the output is a separate list.',
    pick: 'Choose a technique',
    fields: [],
    variants: {
      bstSort: {
        label: 'BST Sort', tagline: 'build a tree, then read it',
        description: 'Insert all values into a new binary search tree, then read it inorder. The comparisons happen while the tree is built; reading it needs none.',
        samples: [
          ['Random order', { values: [45, 20, 70, 10, 30, 60] }], ['Already sorted', { values: TREES.right }], ['Reverse order', { values: TREES.left }],
          ['Negative values', { values: [0, -8, 15, -20, 4] }], ['Single value', { values: [42] }], ['No values', { values: [] }],
        ],
        complexity: {
          rows: row('O(n log n)', 'O(n log n)', 'O(n²)', 'O(n)', { best: 'tree stays low', average: 'values in random order', worst: 'values already sorted', space: 'one node per value' }),
          why: [
            'Building the tree takes n insertions of O(h) each: O(n log n) if the tree stays low. Reading it inorder adds only O(n).',
            'Worst case O(n²): sorted or reversed input makes a chain. The k-th value is then compared with all k - 1 values before it, n(n - 1) / 2 comparisons in total.',
            'Space is O(n), because the tree needs a node for every value.',
          ],
        },
      },
      ...Object.fromEntries([['ascending', 'Ascending via Inorder', 'Left → Node → Right', 'smaller'], ['descending', 'Descending via Reverse Inorder', 'Right → Node → Left', 'larger']].map(([id, label, tagline, first]) => [id, {
        label, tagline,
        description: `Read the existing tree in the order ${tagline}. At every node, all ${first} keys are written first, so the output is ${id}.`,
        samples: [...shapes(), EMPTY],
        complexity: {
          rows: everyNode('O(n)', `output O(n), call stack O(h)`),
          why: [
            'The tree is already ordered, so it only has to be read: every node once, O(n), without comparing any keys. The work of ordering was done when the keys were inserted.',
            `Space is O(n) for the sorted list. ${STACK}`,
          ],
        },
      }])),
    },
    states: (variant, keys) => sortStates(variant, keys),
    code: (lang, variant, keys) => sortCode(lang, variant, keys),
  },

  insertion: {
    title: 'BST Insertion',
    intro: 'Add a key where the order of the tree allows it. A key that is already there is rejected.',
    pick: 'Choose an insertion',
    fields: ['key', 'parent'],
    variants: {
      root: {
        label: 'Insert Root', tagline: 'insert, then rotate up', fields: ['key'],
        description: 'The key becomes the new root. It is linked as a leaf at its place and then rotated over its parents, one level at a time, so the order is kept and no subtree is lost.',
        samples: [
          ['Balanced', { values: TREES.balanced, key: 45, parent: 40 }], ['Left-skewed', { values: TREES.left, key: 10, parent: 20 }], ['Right-skewed', { values: TREES.right, key: 35, parent: 40 }],
          ['Small', { values: TREES.small, key: 15, parent: 10 }], ['Duplicate key', { values: TREES.balanced, key: 40, parent: 40 }], ['Empty tree', { values: [], key: 50, parent: 50 }],
        ],
        complexity: {
          rows: byHeight('the leaf is near the root', 'O(h)', { space: 'the path' }),
          why: [`Walking down takes at most h comparisons, and every rotation goes one level up and changes three pointers. Together O(h). ${HEIGHT}`, 'Space is O(h) for the path from the root to the new node.'],
        },
      },
      ...Object.fromEntries([
        ['left', 'Insert Left Child', 'smaller', [
          ['Valid place', { values: TREES.balanced, parent: 40, key: 35 }], ['Breaks an ancestor', { values: TREES.balanced, parent: 60, key: 45 }], ['Larger than the parent', { values: TREES.balanced, parent: 40, key: 45 }],
          ['Place is taken', { values: TREES.balanced, parent: 50, key: 25 }], ['Duplicate key', { values: TREES.balanced, parent: 40, key: 30 }], ['Left-skewed', { values: TREES.left, parent: 20, key: 10 }], ['Mixed', { values: TREES.mixed, parent: 25, key: 22 }],
        ]],
        ['right', 'Insert Right Child', 'larger', [
          ['Valid place', { values: TREES.balanced, parent: 60, key: 65 }], ['Breaks an ancestor', { values: TREES.balanced, parent: 40, key: 55 }], ['Smaller than the parent', { values: TREES.balanced, parent: 60, key: 55 }],
          ['Place is taken', { values: TREES.balanced, parent: 50, key: 75 }], ['Duplicate key', { values: TREES.balanced, parent: 60, key: 70 }], ['Right-skewed', { values: TREES.right, parent: 60, key: 70 }], ['Mixed', { values: TREES.mixed, parent: 35, key: 40 }],
        ]],
      ].map(([id, label, what, samples]) => [id, {
        label, tagline: `${what} than its parent`, fields: ['parent', 'key'], samples,
        description: `Choose a parent and a ${what} key. The key must also respect every ancestor of the parent. So the key is searched from the root: only if the search ends at the chosen place is the node linked there.`,
        complexity: {
          rows: byHeight('the parent is the root'),
          why: [`Finding the place takes at most h comparisons; linking the node changes one pointer. ${HEIGHT}`, 'Checking only the parent would be faster but wrong: a key can fit its parent and still be on the wrong side of an ancestor.', 'Space is O(1): two pointers and the new node.'],
        },
      }])),
      empty: {
        label: 'Insert into Empty Tree', tagline: 'the first node', fields: ['key'],
        description: 'The root pointer is null, so the new node becomes the root. If the tree already has a root, the insertion is rejected.',
        samples: [['Empty tree', { values: [], key: 50, parent: 50 }], ['Tree is not empty', { values: TREES.small, key: 50, parent: 30 }]],
        complexity: {
          rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
          why: ['There is nothing to compare with. One check, one new node and one pointer: O(1), always.', 'Space is O(1): the new node.'],
        },
      },
    },
    states: (variant, keys, params) => insertStates(variant, keys, params),
    code: (lang, variant, keys, params) => insertCode(lang, variant, keys, params),
  },

  deletion: {
    title: 'BST Deletion',
    intro: 'Remove a node and keep every subtree. What has to happen depends on the number of children.',
    pick: 'Choose a deletion',
    fields: ['key'],
    defaultChoice: 'successor',
    variants: {
      leaf: {
        label: 'Delete Leaf Node', tagline: 'no children',
        description: 'Find the node and set the pointer to it, in its parent or the root, to null.',
        samples: [
          ['Leaf', { values: TREES.balanced, key: 40 }], ['Minimum', { values: TREES.balanced, key: 20 }], ['Left-skewed', { values: TREES.left, key: 20 }], ['Only node', { values: [50], key: 50 }],
          ['Not a leaf', { values: TREES.balanced, key: 30 }], ['Not in the tree', { values: TREES.balanced, key: 65 }], ['Empty tree', { values: [], key: 50 }],
        ],
        complexity: {
          rows: byHeight('the root is the only node'),
          why: [find('the leaf'), 'Unlinking a leaf changes one pointer, O(1). Space is O(1): two pointers.'],
        },
      },
      one: {
        label: 'Delete Node with One Child', tagline: 'the child moves up',
        description: 'Find the node and let the pointer to it point to its only child. The child keeps its own subtrees, so nothing is lost.',
        samples: [
          ['Left child', { values: [50, 30, 70, 20, 80, 10, 25], key: 30 }], ['Right child', { values: [50, 30, 70, 20, 80, 75, 90], key: 70 }], ['Root', { values: TREES.right, key: 20 }],
          ['Left-skewed', { values: TREES.left, key: 40 }], ['Mixed', { values: TREES.mixed, key: 70 }], ['Two children', { values: TREES.balanced, key: 30 }], ['Not in the tree', { values: TREES.right, key: 35 }],
        ],
        complexity: {
          rows: byHeight('the node is the root'),
          why: [find('the node'), 'Reconnecting the child changes one pointer, O(1), however large its subtree is. Space is O(1): three pointers.'],
        },
      },
      two: {
        label: 'Delete Node with Two Children', tagline: 'replaced by its neighbour', choice: replacement,
        description: 'The node stays and gets the key of its inorder neighbour: the smallest key on its right (successor) or the largest on its left (predecessor). That neighbour has at most one child and is unlinked instead.',
        samples: [
          ['Neighbour is a child', { values: TREES.balanced, key: 30 }], ['Neighbour is deeper', { values: [50, 25, 75, 10, 40, 60, 90, 30, 45, 55, 65], key: 50 }],
          ['Neighbour has a child', { values: [50, 20, 80, 10, 30, 60, 90, 40, 70], key: 50 }], ['Mixed', { values: TREES.mixed, key: 20 }],
          ['One child', { values: TREES.right, key: 40 }], ['Not in the tree', { values: TREES.balanced, key: 35 }],
        ],
        complexity: {
          rows: byHeight('neighbour next to the root'),
          why: ['Finding the node and then its successor or predecessor is one path down the tree, together at most h nodes. The best case is a root whose child is the neighbour.', HEIGHT, 'Copying one key and changing one pointer is O(1). Space is O(1): a few pointers.'],
        },
      },
      root: {
        label: 'Delete Root', tagline: 'all cases at the top', choice: replacement, fields: [],
        description: 'The root has no parent, so with no child or one child the root pointer itself changes. With two children the root gets the key of its successor or predecessor.',
        samples: [
          ['Two children', { values: TREES.balanced, key: 50 }], ['Only a left child', { values: TREES.left, key: 60 }], ['Only a right child', { values: TREES.right, key: 20 }],
          ['Only node', { values: [50], key: 50 }], ['Mixed', { values: TREES.mixed, key: 45 }], ['Empty tree', { values: [], key: 50 }],
        ],
        complexity: {
          rows: byHeight('at most one child'),
          why: ['The root needs no search. With at most one child, one pointer changes: O(1). With two children, the path to the replacement can be as long as the height.', HEIGHT, 'Space is O(1): a few pointers.'],
        },
      },
    },
    states: (variant, keys, params, kind) => deleteStates(variant, keys, params, kind),
    code: (lang, variant, keys, params, kind) => deleteCode(lang, variant, keys, params, kind),
  },
};

Object.values(OPERATIONS).forEach((spec) => {
  spec.complexity = (variant) => spec.variants[variant].complexity;
  // The first sample is what a technique starts with.
  Object.values(spec.variants).forEach((v) => { [[, v.example]] = v.samples ?? spec.samples; });
});
