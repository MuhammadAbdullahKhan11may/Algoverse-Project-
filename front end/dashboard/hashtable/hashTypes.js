/*
 * The three collision-resolution techniques and the five operations, for the picker, the
 * technique selector, the sidebar and the routes. Plain data, loaded with the dashboard;
 * the module itself loads on first visit.
 */
export const HASH_TYPES = [
  { id: 'chaining', label: 'Separate Chaining', ready: true, tagline: 'a linked list per bucket', description: 'Every bucket holds a linked list. Keys with the same index share the list.' },
  { id: 'linear', label: 'Linear Probing', ready: true, tagline: 'h, h + 1, h + 2, …', description: 'One entry per slot. After a collision, try the next slot, then the one after it.' },
  { id: 'quadratic', label: 'Quadratic Probing', ready: true, tagline: 'h, h + 1, h + 4, h + 9, …', description: 'One entry per slot. After a collision, jump ahead by 1, 4, 9, … slots.' },
];

export const HASH_OPERATIONS = [
  { id: 'traversal', label: 'Traversal', ready: true, hint: 'Visit the table by index' },
  { id: 'searching', label: 'Searching', ready: true, hint: 'Find a key by its hash' },
  { id: 'sorting', label: 'Sorting', ready: true, hint: 'Sort a copy of the entries' },
  { id: 'insertion', label: 'Insertion', ready: true, hint: 'Add a key and its value' },
  { id: 'deletion', label: 'Deletion', ready: true, hint: 'Remove a key' },
];

export const hashTypeById = (id) => HASH_TYPES.find((t) => t.id === id);
export const hashPath = (operation = 'traversal', type = 'chaining') => `/app/hash-table/${type}/${operation}`;
