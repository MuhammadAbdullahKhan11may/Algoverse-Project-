/*
 * The two stack types and the five operations, for the picker, the sidebar and the
 * routes. Plain data, loaded with the dashboard; the module itself loads on first visit.
 */
export const STACK_TYPES = [
  {
    id: 'array',
    phase: 1,
    label: 'Stack Based on Array',
    short: 'Array',
    ready: true,
    description: 'Elements sit in a fixed-size array. An index called top marks the last one pushed.',
  },
  {
    id: 'linked-list',
    phase: 2,
    label: 'Stack Based on Linked List',
    short: 'Linked List',
    ready: true,
    description: 'Every element is a node. Push and pop work at the head of the list.',
  },
];

export const STACK_OPERATIONS = [
  { id: 'traversal', label: 'Traversal', ready: true, hint: 'Read from top to bottom' },
  { id: 'searching', label: 'Searching', ready: true, hint: 'Find a value' },
  { id: 'sorting', label: 'Sorting', ready: true, hint: 'Put the elements in order' },
  { id: 'insertion', label: 'Insertion', ready: true, hint: 'PUSH onto the top' },
  { id: 'deletion', label: 'Deletion', ready: true, hint: 'POP from the top' },
];

export const stackPath = (operation = 'traversal', type = 'array') => `/app/stack/${type}/${operation}`;
