/*
 * The four linked-list types and the five operations, as shown in the selection
 * overlay, the sidebar and the routes. No algorithm code lives here.
 *
 * `ready` controls whether a type can be opened. All four types are implemented: Singly
 * (Phase 1), Doubly (Phase 2), Circular Singly (Phase 3) and Circular Doubly (Phase 4). Each
 * registers its adapter in ../../index.js. Plain data only (icons are added by the UI), so the logic tests can
 * import it outside the browser.
 */
export const LIST_TYPES = [
  {
    id: 'singly',
    phase: 1,
    label: 'Singly Linked List',
    ready: true,
    description: 'Each node points to the next node. The last node points to null.',
    shape: { prev: false, circular: false },
  },
  {
    id: 'doubly',
    phase: 2,
    label: 'Doubly Linked List',
    ready: true,
    description: 'Each node points to both the next and the previous node.',
    shape: { prev: true, circular: false },
  },
  {
    id: 'circular-singly',
    phase: 3,
    label: 'Circular Singly Linked List',
    ready: true,
    description: 'The last node points back to the head instead of null.',
    shape: { prev: false, circular: true },
  },
  {
    id: 'circular-doubly',
    phase: 4,
    label: 'Circular Doubly Linked List',
    ready: true,
    description: 'Next and previous links, with both ends joined into a ring.',
    shape: { prev: true, circular: true },
  },
];

export const listTypeById = (id) => LIST_TYPES.find((t) => t.id === id) ?? null;

export const LIST_OPERATIONS = [
  { id: 'traversal', label: 'Traversal', ready: true, hint: 'Visit every node' },
  { id: 'searching', label: 'Searching', ready: true, hint: 'Find a value' },
  { id: 'sorting', label: 'Sorting', ready: true, hint: 'Relink nodes in order' },
  { id: 'insertion', label: 'Insertion', ready: true, hint: 'Link in a new node' },
  { id: 'deletion', label: 'Deletion', ready: true, hint: 'Unlink a node' },
];

export const LIST_OPERATION_IDS = LIST_OPERATIONS.map((op) => op.id);

export const listPath = (typeId, operation = 'traversal') => `/app/linked-list/${typeId}/${operation}`;
