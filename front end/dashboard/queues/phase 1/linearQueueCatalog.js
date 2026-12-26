/*
 * The five Linear Queue operations for the shared workspace. Traversal, searching and
 * sorting come from queues/shared; ENQUEUE and DEQUEUE are specific to the linear queue.
 */
import { row } from '../../linklist/shared/operations/catalog.js';
import { EXTRA, setupOf, sharedOperations } from '../shared/operations/sharedOperations.js';
import { LINEAR } from './linearQueue.js';
import { dequeueCode, dequeueStates } from './operations/dequeue.js';
import { enqueueCode, enqueueStates } from './operations/enqueue.js';

const FIELDS = ['capacity', 'removed'];
const CONSTANT = row('O(1)', 'O(1)', 'O(1)', 'O(1)');

export const OPERATIONS = {
  ...sharedOperations(LINEAR, {
    title: 'Linear Queue',
    fields: FIELDS,
    examples: {
      traversal: { values: [10, 20, 30, 40, 50], capacity: 8, removed: 2 },
      searching: { values: [12, 7, 25, 7, 31], target: 25, capacity: 8, removed: 0 },
      bubble: { values: [29, 10, 14, 37, 13], capacity: 8, removed: 0 },
      selection: { values: [64, 25, 12, 22, 11], capacity: 8, removed: 0 },
      insertion: { values: [12, 11, 13, 5, 6], capacity: 8, removed: 0 },
    },
  }),

  insertion: {
    title: 'Linear Queue Insertion (ENQUEUE)',
    intro: 'Add a value to a queue. The only possible place is REAR.',
    pick: 'The insertion operation',
    fields: ['value', ...FIELDS],
    variants: {
      enqueue: {
        label: 'ENQUEUE', tagline: 'add at REAR',
        description: 'Check that REAR is not in the last slot, move REAR one slot forward and store the value there. The first element of an empty queue sets both FRONT and REAR to 0.',
        example: { values: [10, 20, 30], value: 40, capacity: 6, removed: 1 },
      },
    },
    states: (v, values, params) => enqueueStates(setupOf(values, params), params.value),
    code: (lang, v, values, params) => enqueueCode(lang, setupOf(values, params), params.value),
    complexity: () => ({
      rows: CONSTANT,
      why: [
        'ENQUEUE makes two checks, moves REAR and writes one slot, however many elements are waiting: O(1) in every case. No element is shifted.',
        'The price of a linear queue is space, not time: slots before FRONT are lost until the queue becomes empty, so it can overflow while slots are free.',
        `Space is O(1): only a few variables. ${EXTRA}`,
      ],
    }),
  },

  deletion: {
    title: 'Linear Queue Deletion (DEQUEUE)',
    intro: 'Remove an element from a queue. It is always the one at FRONT.',
    pick: 'The deletion operation',
    fields: FIELDS,
    variants: {
      dequeue: {
        label: 'DEQUEUE', tagline: 'remove at FRONT',
        description: 'Check that the queue is not empty, remember the FRONT value and move FRONT one slot forward. Removing the last element resets both FRONT and REAR to -1.',
        example: { values: [10, 20, 30, 40], capacity: 6, removed: 0 },
      },
    },
    states: (v, values, params) => dequeueStates(setupOf(values, params)),
    code: (lang, v, values, params) => dequeueCode(lang, setupOf(values, params)),
    complexity: () => ({
      rows: CONSTANT,
      why: [
        'DEQUEUE makes two checks, reads one slot and moves FRONT, however many elements are waiting: O(1) in every case.',
        'A version that keeps FRONT at index 0 would have to shift all remaining elements after each DEQUEUE, which is O(n). Moving FRONT avoids that.',
        `Space is O(1): only a few variables. ${EXTRA}`,
      ],
    }),
  },
};
