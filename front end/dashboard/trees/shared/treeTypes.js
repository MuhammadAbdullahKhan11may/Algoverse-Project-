/*
 * The three tree types and the five operations, for the picker, the sidebar and the routes. Plain
 * data, loaded with the dashboard; the module of a type loads on first visit. A phase enables its
 * type here with `ready: true`.
 */
export const TREE_TYPES = [
  { id: 'bst', phase: 1, label: 'Binary Search Tree (BST)', short: 'Binary Search Tree', ready: true, description: 'Smaller keys on the left, larger keys on the right of every node.' },
  { id: 'avl', phase: 2, label: 'AVL Tree', short: 'AVL Tree', ready: true, description: 'A search tree that keeps itself balanced.' },
  { id: 'heap', phase: 3, label: 'Heap Tree', short: 'Heap Tree', ready: true, description: 'A complete tree with the largest or smallest key on top.' },
];

export const TREE_OPERATIONS = [
  { id: 'traversal', label: 'Traversal', ready: true, hint: 'Visit every node' },
  { id: 'searching', label: 'Searching', ready: true, hint: 'Find a key, min or max' },
  { id: 'sorting', label: 'Sorting', ready: true, hint: 'Get the keys in order' },
  { id: 'insertion', label: 'Insertion', ready: true, hint: 'Add a node' },
  { id: 'deletion', label: 'Deletion', ready: true, hint: 'Remove a node' },
];

export const treeTypeById = (id) => TREE_TYPES.find((t) => t.id === id);
export const treePath = (operation = 'traversal', type = 'bst') => `/app/trees/${type}/${operation}`;
