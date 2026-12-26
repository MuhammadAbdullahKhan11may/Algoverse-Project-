/*
 * The five Circular Deque operations for the shared workspace. Traversal, searching and sorting
 * come from queues/shared, the insertions and deletions from the deque of Phase 4. This file gives
 * them the circular deque, its own examples (most rings are full or wrapped) and its own texts.
 */
import { setupOf, sharedOperations } from '../shared/operations/sharedOperations.js';
import { END, FIELDS, OPERATIONS as DEQUE_OPERATIONS } from '../phase 4/dequeCatalog.js';
import { deleteCode, deleteStates } from '../phase 4/operations/delete.js';
import { insertCode, insertStates } from '../phase 4/operations/insert.js';
import { CIRCULAR_DEQUE } from './circularDeque.js';

const FOUR = [10, 20, 30, 40];
const FIVE = [10, 20, 30, 40, 50];
const TWO_ORDERS = 'The logical order changes only at this end. The physical slots of all other elements stay the same, because only a pointer goes around the ring.';

/* An end operation of Phase 4 with other texts and examples per variant. */
const endOperation = ({ complexity, ...operation }, title, variants, rest) => ({
  ...operation,
  title,
  variants: Object.fromEntries(Object.entries(operation.variants).map(([id, variant]) => [id, { ...variant, ...variants[id] }])),
  complexity: (v) => { const { rows, why } = complexity(v); return { rows, why: [why[0], TWO_ORDERS, why[2]] }; },
  ...rest,
});

export const OPERATIONS = {
  ...sharedOperations(CIRCULAR_DEQUE, {
    title: 'Circular Deque',
    fields: FIELDS,
    examples: {
      traversal: { values: FIVE, capacity: 5, removed: 3 },
      searching: { values: [12, 7, 25, 7, 31], target: 7, capacity: 6, removed: 5 },
      bubble: { values: [29, 10, 14, 37, 13], capacity: 5, removed: 3 },
      selection: { values: [64, 25, 12, 22, 11], capacity: 6, removed: 4 },
      insertion: { values: [12, 11, 13, 5, 6], capacity: 5, removed: 2 },
    },
  }),

  insertion: endOperation(DEQUE_OPERATIONS.insertion, 'Circular Deque Insertion', {
    insertFront: {
      description: 'FRONT moves one slot backward around the ring: front = (front - 1 + capacity) % capacity. Before index 0 comes the last slot. The new element gets place 0 and every other place grows by one, but no element moves.',
      example: { values: FOUR, value: 5, capacity: 5, removed: 0 },
    },
    insertRear: {
      description: 'REAR moves one slot forward around the ring: rear = (rear + 1) % capacity. After the last slot comes index 0. The new element gets the last place, count - 1.',
      example: { values: FOUR, value: 50, capacity: 5, removed: 1 },
    },
  }, {
    states: (v, a, params) => insertStates(setupOf(a, params), params.value, END[v], CIRCULAR_DEQUE),
    code: (lang, v, a, params) => insertCode(lang, setupOf(a, params), params.value, END[v], CIRCULAR_DEQUE),
  }),

  deletion: endOperation(DEQUE_OPERATIONS.deletion, 'Circular Deque Deletion', {
    deleteFront: {
      description: 'Return the element at place 0 and move FRONT one slot forward around the ring: front = (front + 1) % capacity. Every other place drops by one, but no element moves. The last element resets FRONT and REAR to -1.',
      example: { values: FIVE, capacity: 5, removed: 4 },
    },
    deleteRear: {
      description: 'Return the element at the last place and move REAR one slot backward around the ring: rear = (rear - 1 + capacity) % capacity. The last element resets FRONT and REAR to -1.',
      example: { values: FIVE, capacity: 5, removed: 1 },
    },
  }, {
    states: (v, a, params) => deleteStates(setupOf(a, params), END[v], CIRCULAR_DEQUE),
    code: (lang, v, a, params) => deleteCode(lang, setupOf(a, params), END[v], CIRCULAR_DEQUE),
  }),
};
