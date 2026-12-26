/*
 * What the workspace needs to know about each operation: techniques, inputs, samples, state and
 * code generators, and complexity.
 */
import { row } from '../../linklist/shared/operations/catalog.js';
import { searchCode, searchStates } from '../BST/operations/searching.js';
import { traversalCode, traversalStates } from '../BST/operations/traversal.js';
import { AvlRun } from './execution/AvlRun.js';
import { buildProgram } from './execution/program.js';
import { deleteCode, deleteStates } from './operations/deletion.js';
import { TREES } from './operations/inputs.js';
import { insertCode, insertStates } from './operations/insertion.js';
import { sortCode, sortStates } from './operations/sorting.js';

const SHAPES = [['Balanced', TREES.balanced], ['Sorted input', TREES.ascending], ['Reverse input', TREES.descending], ['Mixed', TREES.mixed], ['Sparse', TREES.sparse], ['Small', TREES.small]];
const EMPTY = ['Empty tree', { values: [] }];
const shapes = (rest) => [...SHAPES.map(([label, values]) => [label, { values, ...rest }]), [EMPTY[0], { values: [], ...rest }]];

const HEIGHT = 'The height h of an AVL tree is less than 1.45 · log2(n + 2), whatever the order of the insertions. That is what the balance factors guarantee. An ordinary BST gives no such guarantee: sorted input makes it a chain with h = n, and its worst case is O(n).';
const logarithmic = (best, space, notes) => row(best, 'O(log n)', 'O(log n)', space, { worst: 'height is always O(log n)', ...notes });
const STACK = 'The recursion needs one open call per level. The tree is balanced, so this is O(log n).';
const everyNode = (space, note) => row('O(n)', 'O(n)', 'O(n)', space, { space: note });

const recursive = (label, tagline, description) => ({
  label, tagline, description,
  complexity: {
    rows: everyNode('O(log n)', 'call stack, without the output'),
    why: ['Every one of the n nodes is visited once, so all cases are O(n). Reading the tree never causes a rotation.', `${STACK} In an ordinary BST it can be O(n). The list with the output is not counted.`],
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
const CHECK = 'On the way back up every ancestor gets a new height and balance factor, O(1) each. A rotation changes three pointers, also O(1).';
const PATH_SPACE = { space: 'the path' };

const CASES = [
  ['LL', { values: [30, 20], key: 10 }], ['RR', { values: [10, 20], key: 30 }], ['LR', { values: [30, 10], key: 20 }], ['RL', { values: [10, 30], key: 20 }],
];

export const OPERATIONS = {
  traversal: {
    title: 'AVL Traversal',
    intro: 'Visit every node once. The techniques differ only in when a node is visited.',
    pick: 'Choose a traversal',
    fields: [],
    samples: shapes(),
    variants: {
      inorder: recursive('Inorder', 'Left → Node → Right', 'Read the left subtree, then the node, then the right subtree. An AVL tree is a binary search tree, so this gives the keys in ascending order.'),
      preorder: recursive('Preorder', 'Node → Left → Right', 'Read the node before its subtrees. The root comes first.'),
      postorder: recursive('Postorder', 'Left → Right → Node', 'Read both subtrees before the node. The root comes last. This is the order in which a tree can be freed, and in which heights can be computed.'),
      levelOrder: {
        label: 'Level Order', tagline: 'level by level, with a queue',
        description: 'Breadth-first search: take the front node from a queue, visit it, and enqueue its children. This reads the tree level by level, from left to right.',
        complexity: {
          rows: everyNode('O(n)', 'queue'),
          why: ['Every node enters the queue once and leaves it once, and both take O(1). That makes O(n).', 'The queue holds at most two neighbouring levels. A balanced tree is wide: its largest level can hold about n / 2 nodes, so the queue needs O(n) space.'],
        },
      },
    },
    states: (variant, keys) => traversalStates(variant, keys, AvlRun),
    code: (lang, variant, keys) => traversalCode(lang, variant, keys, buildProgram),
  },

  searching: {
    title: 'AVL Searching',
    intro: 'Follow one path down from the root. The path is always short, because the tree is balanced.',
    pick: 'Choose a search',
    fields: ['target'],
    variants: {
      search: {
        label: 'Search Value', tagline: 'smaller: left, larger: right',
        description: 'Compare the target with the current node. If it is smaller go left, if it is larger go right. Stop when it is found or when there is no node any more.',
        samples: [
          ['Leaf', { values: TREES.balanced, target: 60 }], ['Root', { values: TREES.balanced, target: 50 }], ['Not in the tree', { values: TREES.balanced, target: 65 }],
          ['Sorted input', { values: TREES.ascending, target: 70 }], ['Sparse', { values: TREES.sparse, target: 65 }], ['Small', { values: TREES.small, target: 30 }], ['Empty tree', { values: [], target: 60 }],
        ],
        complexity: {
          rows: logarithmic('O(1)', 'O(1)', { best: 'the target is the root' }),
          why: ['Every comparison rules out one subtree and goes one level down, so there are at most h comparisons.', HEIGHT, 'Space is O(1): one pointer.'],
        },
      },
      ...Object.fromEntries([['minimum', 'Find Minimum', 'left', 'smaller'], ['maximum', 'Find Maximum', 'right', 'larger']].map(([id, label, side, what]) => [id, {
        label, tagline: `always go ${side}`, fields: [],
        description: `Start at the root and follow the ${side} pointers. The last node has no ${side} child, so no key is ${what}. No keys are compared.`,
        samples: shapes({ target: 60 }),
        complexity: {
          rows: logarithmic('O(log n)', 'O(1)', { best: 'also O(log n)' }),
          why: [`Every step goes one level down along the ${side} pointers. In an AVL tree this path always has at least half as many levels as the tree, so even the best case grows with log n.`, HEIGHT, 'Space is O(1): one pointer.'],
        },
      }])),
    },
    states: (variant, keys, { target }) => searchStates(variant, keys, target, AvlRun, { search: 'Search value', minimum: 'Find minimum', maximum: 'Find maximum' }[variant]),
    code: (lang, variant, keys, { target }) => searchCode(lang, variant, keys, target, buildProgram),
  },

  sorting: {
    title: 'AVL Sorting',
    intro: 'Get sorted output from the order of the tree. The output is a separate list.',
    pick: 'Choose a technique',
    fields: [],
    variants: {
      avlSort: {
        label: 'AVL Tree Sort', tagline: 'build a balanced tree, then read it',
        description: 'Insert all values into a new AVL tree, then read it inorder. The tree stays balanced while it grows, so already sorted input is no problem.',
        samples: [
          ['Random order', { values: [45, 20, 70, 10, 30, 60] }], ['Already sorted', { values: TREES.ascending }], ['Reverse order', { values: TREES.descending }],
          ['Negative values', { values: [0, -8, 15, -20, 4] }], ['Single value', { values: [42] }], ['No values', { values: [] }],
        ],
        complexity: {
          rows: row('O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', { worst: 'also for sorted input', space: 'one node per value' }),
          why: ['Building the tree takes n insertions of O(log n) each. Reading it inorder adds O(n).', 'With an ordinary BST the worst case is O(n²), because sorted input makes a chain. Here the rotations prevent that.', 'Space is O(n), because the tree needs a node for every value.'],
        },
      },
      ...Object.fromEntries([['ascending', 'Ascending Order', 'Left → Node → Right', 'smaller'], ['descending', 'Descending Order', 'Right → Node → Left', 'larger']].map(([id, label, tagline, first]) => [id, {
        label, tagline,
        description: `Read the existing tree in the order ${tagline}${id === 'ascending' ? ' (inorder)' : ' (reverse inorder)'}. At every node, all ${first} keys are written first, so the output is ${id}.`,
        samples: shapes(),
        complexity: {
          rows: everyNode('O(n)', 'output O(n), call stack O(log n)'),
          why: ['The tree is already ordered, so it only has to be read: every node once, O(n), without comparing any keys.', `Space is O(n) for the sorted list. ${STACK}`],
        },
      }])),
    },
    states: (variant, keys) => sortStates(variant, keys),
    code: (lang, variant, keys) => sortCode(lang, variant, keys),
  },

  insertion: {
    title: 'AVL Insertion',
    intro: 'Add a key and keep the tree balanced. A key that is already there is rejected.',
    pick: 'Choose an insertion',
    fields: ['key'],
    variants: {
      root: {
        label: 'Insert Root', tagline: 'split, then join',
        description: 'The key becomes the new root if a balanced tree allows it. The tree is split into all smaller and all larger keys, and the new node joins both parts. If one part is more than one level taller, the key is joined further down and the tree rotates.',
        samples: [
          ['Balanced', { values: TREES.balanced, key: 45 }], ['Mixed', { values: TREES.mixed, key: 40 }], ['Parts too different', { values: TREES.balanced, key: 10 }], ['With a rotation', { values: [85, 5, 90, 80, 35, 60, 45, 55, 25], key: 37 }],
          ['Small', { values: TREES.small, key: 15 }], ['Duplicate key', { values: TREES.balanced, key: 40 }], ['Empty tree', { values: [], key: 50 }],
        ],
        complexity: {
          rows: logarithmic('O(log n)', 'O(log n)', { ...PATH_SPACE, best: 'the path to a leaf' }),
          why: ['Walking down takes O(log n). Every node of the path is then joined once. The time of a join is the difference of the two heights, and these differences add up to O(log n) for the whole path.', HEIGHT, 'Rotating the new node all the way up, as Insert Root of the BST does, would not be enough here: it can leave subtrees unbalanced.'],
        },
      },
      node: {
        label: 'Insert Node', tagline: 'insert, update, rotate',
        description: 'Link the key as a leaf at its place, as in a BST. Then go back up to the root: update height and balance factor of every ancestor, and rotate at the first one whose balance factor is not -1, 0 or +1.',
        samples: [
          ...CASES, ['LL higher up', { values: [50, 30, 70, 20, 40], key: 10 }], ['LR with subtrees', { values: [50, 30, 70, 20, 40], key: 45 }], ['RL with subtrees', { values: [50, 30, 80, 65, 90], key: 60 }],
          ['No rotation', { values: TREES.balanced, key: 65 }], ['Duplicate key', { values: TREES.balanced, key: 40 }], ['Empty tree', { values: [], key: 50 }],
        ],
        complexity: {
          rows: logarithmic('O(log n)', 'O(log n)', { ...PATH_SPACE, best: 'the path to a leaf' }),
          why: [`Walking down and up again is one path each, O(log n). ${CHECK} An insertion needs one rotation or double rotation at most, because after it the subtree is as tall as before.`, HEIGHT, 'Space is O(log n) for the path. A recursive version needs the same space for its calls.'],
        },
      },
      auto: {
        label: 'Automatic Rebalancing', tagline: 'a whole sequence of insertions', fields: [],
        description: 'Insert all keys of the list into an empty tree, one after the other, and watch every imbalance being found and repaired: LL, RR, LR and RL.',
        samples: [
          ['LL: 30, 20, 10', { values: [30, 20, 10], key: 10 }], ['RR: 10, 20, 30', { values: [10, 20, 30], key: 30 }], ['LR: 30, 10, 20', { values: [30, 10, 20], key: 20 }], ['RL: 10, 30, 20', { values: [10, 30, 20], key: 20 }],
          ['All four cases', { values: [80, 25, 15, 45, 75, 35, 85, 30], key: 20 }], ['Sorted input', { values: TREES.ascending, key: 80 }], ['Reverse input', { values: TREES.descending, key: 5 }], ['No keys', { values: [], key: 50 }],
        ],
        complexity: {
          rows: row('O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', { best: 'n insertions', space: 'the nodes' }),
          why: [`These are n insertions, and each one takes O(log n). ${CHECK}`, HEIGHT],
        },
      },
    },
    states: (variant, keys, params) => insertStates(variant, keys, params),
    code: (lang, variant, keys, params) => insertCode(lang, variant, keys, params),
  },

  deletion: {
    title: 'AVL Deletion',
    intro: 'Remove a node, keep every subtree, and restore the balance all the way up to the root.',
    pick: 'Choose a deletion',
    fields: ['key'],
    defaultChoice: 'successor',
    variants: Object.fromEntries([
      ['leaf', {
        label: 'Delete Leaf Node', tagline: 'no children',
        description: 'Find the node and set the pointer to it to null. Then check all ancestors.',
        samples: [
          ['Leaf', { values: TREES.balanced, key: 40 }], ['With a rotation', { values: [20, 10, 40, 30, 50], key: 10 }], ['Only node', { values: [50], key: 50 }],
          ['Not a leaf', { values: TREES.balanced, key: 30 }], ['Not in the tree', { values: TREES.balanced, key: 65 }], ['Empty tree', { values: [], key: 50 }],
        ],
      }],
      ['one', {
        label: 'Delete Node with One Child', tagline: 'the child moves up',
        description: 'Let the pointer to the node point to its only child. In an AVL tree this child is always a leaf. Then check all ancestors.',
        samples: [
          ['One child', { values: [50, 30, 70, 20, 60, 80], key: 30 }], ['With a rotation', { values: [50, 30, 70, 20, 60, 80, 90], key: 30 }], ['Root', { values: [20, 10], key: 20 }],
          ['Two children', { values: TREES.balanced, key: 30 }], ['Not in the tree', { values: TREES.balanced, key: 35 }],
        ],
      }],
      ['two', {
        label: 'Delete Node with Two Children', tagline: 'replaced by its neighbour', choice: replacement,
        description: 'The node stays and gets the key of its inorder successor or predecessor. That neighbour is unlinked instead, and the check starts at its parent.',
        samples: [
          ['Neighbour is a child', { values: TREES.balanced, key: 30 }], ['Neighbour is deeper', { values: [50, 25, 75, 10, 40, 60, 90, 30, 45, 55, 65], key: 50 }],
          ['With a rotation', { values: [25, 30, 45, 85, 20, 50, 65], key: 30 }], ['Mixed', { values: TREES.mixed, key: 20 }],
          ['One child', { values: [20, 10], key: 20 }], ['Not in the tree', { values: TREES.balanced, key: 35 }],
        ],
      }],
      ['root', {
        label: 'Delete Root', tagline: 'all cases at the top', choice: replacement, fields: [],
        description: 'With no child or one child the root pointer itself changes. With two children the root gets the key of its successor or predecessor, and the path to that node is checked.',
        samples: [
          ['Two children', { values: TREES.balanced, key: 50 }], ['One child', { values: [20, 10], key: 20 }], ['Only node', { values: [50], key: 50 }],
          ['With a rotation', { values: [30, 20, 40, 10], key: 30 }], ['Sparse', { values: TREES.sparse, key: 50 }], ['Empty tree', { values: [], key: 50 }],
        ],
      }],
      ['auto', {
        label: 'Automatic Rebalancing', tagline: 'any node, all rotations', choice: replacement,
        description: 'Delete any node, whatever case it is, and follow the check up to the root. The lower subtree loses a level, so more than one ancestor may have to rotate.',
        samples: [
          ['LL', { values: [30, 20, 40, 10], key: 40 }], ['RR', { values: [20, 10, 30, 40], key: 10 }], ['LR', { values: [30, 10, 40, 20], key: 40 }], ['RL', { values: [20, 10, 40, 30], key: 10 }],
          ['Child with BF 0', { values: [30, 20, 40, 10, 25], key: 40 }], ['Two ancestors', { values: TREES.sparse, key: 40 }], ['No rotation', { values: TREES.balanced, key: 20 }], ['Not in the tree', { values: TREES.balanced, key: 65 }],
        ],
      }],
    ].map(([id, v]) => [id, {
      ...v,
      complexity: id === 'root'
        ? { rows: logarithmic('O(1)', 'O(log n)', { ...PATH_SPACE, best: 'at most one child' }), why: [`The root needs no search. With two children, the path to the replacement is O(log n), and it is checked on the way back. ${CHECK}`, HEIGHT, 'Space is O(log n) for the path.'] }
        : { rows: logarithmic(id === 'two' ? 'O(log n)' : 'O(1)', 'O(log n)', { ...PATH_SPACE, best: id === 'two' ? 'the path to the neighbour' : id === 'auto' ? 'the root, with at most one child' : id === 'leaf' ? 'the root is the only node' : 'the node is the root' }),
          why: [`Finding the node${id === 'leaf' || id === 'one' ? '' : ' and its neighbour'} is one path down, and the check is the same path up, O(log n) together. ${CHECK}`, 'A deletion can need a rotation at every level, not only one as an insertion: a rotated subtree can be one level lower than before, and then the next ancestor may be unbalanced. That is still O(log n).', HEIGHT, 'Space is O(log n) for the path.'] },
    }])),
    states: (variant, keys, params, kind) => deleteStates(variant, keys, params, kind),
    code: (lang, variant, keys, params, kind) => deleteCode(lang, variant, keys, params, kind),
  },
};

Object.values(OPERATIONS).forEach((spec) => {
  spec.complexity = (variant) => spec.variants[variant].complexity;
  // The first sample is what a technique starts with.
  Object.values(spec.variants).forEach((v) => { [[, v.example]] = v.samples ?? spec.samples; });
});
