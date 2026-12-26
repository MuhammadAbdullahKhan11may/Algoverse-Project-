/*
 * The five queue types and the five operations, for the picker, the sidebar and the
 * routes. Plain data, loaded with the dashboard; each type's module loads on first visit.
 * A phase enables its type here with `ready: true`. `hints` replaces sidebar texts that do not fit it.
 */
export const QUEUE_TYPES = [
  { id: 'linear', phase: 1, label: 'Linear Queue', ready: true, description: 'Enter at REAR, leave at FRONT. Both only move forward, so freed slots are not reused.' },
  { id: 'circular', phase: 2, label: 'Circular Queue', ready: true, description: 'After the last slot, REAR continues at index 0 and reuses freed slots.' },
  {
    id: 'priority', phase: 3, label: 'Priority Queue', ready: true, description: 'The element with the highest priority leaves first, whenever it arrived.',
    hints: { traversal: 'Read in processing order', sorting: 'Sort by priority', insertion: 'ENQUEUE by priority', deletion: 'DEQUEUE the highest priority' },
  },
  {
    id: 'deque', phase: 4, label: 'Deque', ready: true, description: 'A double-ended queue: elements enter and leave at both ends.',
    hints: { insertion: 'Insert at FRONT or REAR', deletion: 'Delete at FRONT or REAR' },
  },
  {
    id: 'circular-deque', phase: 5, label: 'Circular Deque', ready: true, description: 'A deque whose two ends wrap around a circular array.',
    hints: { insertion: 'Insert at FRONT or REAR', deletion: 'Delete at FRONT or REAR' },
  },
];

export const QUEUE_OPERATIONS = [
  { id: 'traversal', label: 'Traversal', ready: true, hint: 'Read from FRONT to REAR' },
  { id: 'searching', label: 'Searching', ready: true, hint: 'Find a value' },
  { id: 'sorting', label: 'Sorting', ready: true, hint: 'Put the elements in order' },
  { id: 'insertion', label: 'Insertion', ready: true, hint: 'ENQUEUE at the rear' },
  { id: 'deletion', label: 'Deletion', ready: true, hint: 'DEQUEUE from the front' },
];

export const queueTypeById = (id) => QUEUE_TYPES.find((t) => t.id === id);
export const queuePath = (operation = 'traversal', type = 'linear') => `/app/queue/${type}/${operation}`;
