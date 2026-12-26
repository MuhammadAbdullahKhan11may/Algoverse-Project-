/*
 * The five Circular Queue operations for the shared workspace. Traversal, searching and
 * sorting come from queues/shared; ENQUEUE and DEQUEUE are specific to the circular queue.
 * Most examples start with elements that already left, so the queue wraps around at once.
 */
import { row } from '../../linklist/shared/operations/catalog.js';
import { EXTRA, setupOf, sharedOperations } from '../shared/operations/sharedOperations.js';
import { CIRCULAR } from './circularQueue.js';
import { dequeueCode, dequeueStates } from './operations/dequeue.js';
import { enqueueCode, enqueueStates } from './operations/enqueue.js';

const FIELDS = ['capacity', 'removed'];
const CONSTANT = row('O(1)', 'O(1)', 'O(1)', 'O(1)');

export const OPERATIONS = {
  ...sharedOperations(CIRCULAR, {
    title: 'Circular Queue',
    fields: FIELDS,
    examples: {
      traversal: { values: [10, 20, 30, 40, 50], capacity: 7, removed: 4 },
      searching: { values: [12, 7, 25, 7, 31], target: 25, capacity: 7, removed: 5 },
      bubble: { values: [29, 10, 14, 37, 13], capacity: 7, removed: 4 },
      selection: { values: [64, 25, 12, 22, 11], capacity: 7, removed: 4 },
      insertion: { values: [12, 11, 13, 5, 6], capacity: 7, removed: 4 },
    },
  }),

  insertion: {
    title: 'Circular Queue Insertion (ENQUEUE)',
    intro: 'Add a value behind REAR. After the last slot comes index 0.',
    pick: 'The insertion operation',
    fields: ['value', ...FIELDS],
    variants: {
      enqueue: {
        label: 'ENQUEUE', tagline: 'add at REAR',
        description: 'Check that the slot after REAR is not FRONT, move REAR there with (rear + 1) % capacity and store the value. Slots that elements have left are used again.',
        example: { values: [10, 20, 30, 40], value: 50, capacity: 6, removed: 2 },
      },
    },
    states: (v, values, params) => enqueueStates(setupOf(values, params), params.value),
    code: (lang, v, values, params) => enqueueCode(lang, setupOf(values, params), params.value),
    complexity: () => ({
      rows: CONSTANT,
      why: [
        'ENQUEUE makes two checks, one modulo step and one write, however many elements are waiting: O(1) in every case. No element is shifted.',
        'Unlike a linear queue, it only overflows when all slots hold elements, because REAR continues at index 0 and reuses freed slots.',
        `Space is O(1): only a few variables. ${EXTRA}`,
      ],
    }),
  },

  deletion: {
    title: 'Circular Queue Deletion (DEQUEUE)',
    intro: 'Remove the element at FRONT. Its slot can be used again.',
    pick: 'The deletion operation',
    fields: FIELDS,
    variants: {
      dequeue: {
        label: 'DEQUEUE', tagline: 'remove at FRONT',
        description: 'Check that the queue is not empty, remember the FRONT value and move FRONT with (front + 1) % capacity. Removing the last element resets both FRONT and REAR to -1.',
        example: { values: [10, 20, 30, 40], capacity: 6, removed: 5 },
      },
    },
    states: (v, values, params) => dequeueStates(setupOf(values, params)),
    code: (lang, v, values, params) => dequeueCode(lang, setupOf(values, params)),
    complexity: () => ({
      rows: CONSTANT,
      why: [
        'DEQUEUE makes two checks, reads one slot and moves FRONT one modulo step, however many elements are waiting: O(1) in every case.',
        'The freed slot costs nothing to recover: REAR simply reaches it again. No element has to be shifted to make room.',
        `Space is O(1): only a few variables. ${EXTRA}`,
      ],
    }),
  },
};
