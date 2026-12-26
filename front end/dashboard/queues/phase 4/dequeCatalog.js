/*
 * The five Deque operations for the shared workspace. Traversal, searching and sorting come from
 * queues/shared; the two insertions and the two deletions are specific to the deque.
 * The examples are chosen so that the end which moves crosses between the first and the last slot.
 */
import { row } from '../../linklist/shared/operations/catalog.js';
import { EXTRA, setupOf, sharedOperations } from '../shared/operations/sharedOperations.js';
import { DEQUE } from './deque.js';
import { deleteCode, deleteStates } from './operations/delete.js';
import { insertCode, insertStates } from './operations/insert.js';

export const FIELDS = ['capacity', 'removed'];
const CONSTANT = row('O(1)', 'O(1)', 'O(1)', 'O(1)');
export const END = { insertFront: 'front', insertRear: 'rear', deleteFront: 'front', deleteRear: 'rear' };
const values = [10, 20, 30, 40];

export const OPERATIONS = {
  ...sharedOperations(DEQUE, {
    title: 'Deque',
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
    title: 'Deque Insertion',
    intro: 'Add a value at either end: before FRONT or behind REAR.',
    pick: 'Choose the end',
    fields: ['value', ...FIELDS],
    variants: {
      insertFront: {
        label: 'Insert Front', tagline: 'add before FRONT',
        description: 'Check that a slot is free, move FRONT one slot backward with (front - 1 + capacity) % capacity and store the value there. From index 0, FRONT continues at the last slot.',
        example: { values, value: 5, capacity: 6, removed: 0 },
      },
      insertRear: {
        label: 'Insert Rear', tagline: 'add behind REAR',
        description: 'Check that a slot is free, move REAR one slot forward with (rear + 1) % capacity and store the value there. From the last slot, REAR continues at index 0.',
        example: { values, value: 50, capacity: 6, removed: 2 },
      },
    },
    states: (v, a, params) => insertStates(setupOf(a, params), params.value, END[v]),
    code: (lang, v, a, params) => insertCode(lang, setupOf(a, params), params.value, END[v]),
    complexity: (v) => ({
      rows: CONSTANT,
      why: [
        `${v === 'insertFront' ? 'Insert Front' : 'Insert Rear'} makes two checks, one modulo step and one write, however many elements there are: O(1) in every case.`,
        v === 'insertFront'
          ? 'In a plain array, a new first element would push all others one slot back, which is O(n). Here FRONT moves instead of the elements.'
          : 'It only overflows when all slots hold elements, because REAR continues at index 0 and reuses slots that became free at either end.',
        `Space is O(1): only a few variables. ${EXTRA.replace('queue', 'deque')}`,
      ],
    }),
  },

  deletion: {
    title: 'Deque Deletion',
    intro: 'Remove an element at either end. Its slot can be used again by both ends.',
    pick: 'Choose the end',
    fields: FIELDS,
    variants: {
      deleteFront: {
        label: 'Delete Front', tagline: 'remove at FRONT',
        description: 'Check that the deque is not empty, remember the FRONT value and move FRONT one slot forward with (front + 1) % capacity. Removing the last element resets FRONT and REAR to -1.',
        example: { values, capacity: 6, removed: 5 },
      },
      deleteRear: {
        label: 'Delete Rear', tagline: 'remove at REAR',
        description: 'Check that the deque is not empty, remember the REAR value and move REAR one slot backward with (rear - 1 + capacity) % capacity. Removing the last element resets FRONT and REAR to -1.',
        example: { values, capacity: 6, removed: 3 },
      },
    },
    states: (v, a, params) => deleteStates(setupOf(a, params), END[v]),
    code: (lang, v, a, params) => deleteCode(lang, setupOf(a, params), END[v]),
    complexity: (v) => ({
      rows: CONSTANT,
      why: [
        `${v === 'deleteFront' ? 'Delete Front' : 'Delete Rear'} makes two checks, reads one slot and moves one pointer, however many elements there are: O(1) in every case.`,
        v === 'deleteRear'
          ? 'The array makes this cheap: the element before REAR is one index step away. A singly linked list would have to walk from the front to find it, which is O(n).'
          : 'No element is shifted to close the gap. The freed slot is used again when either end reaches it.',
        `Space is O(1): only a few variables. ${EXTRA.replace('queue', 'deque')}`,
      ],
    }),
  },
};
