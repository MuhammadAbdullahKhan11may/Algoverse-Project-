/*
 * Traversal, searching and sorting as catalog entries for one queue type: titles, variants,
 * inputs, state and code generators, and complexity. A phase calls this with its adapter and
 * adds its own insertion and deletion, which is where the queue types really differ.
 */
import { row } from '../../../linklist/shared/operations/catalog.js';
import { traversalCode, traversalStates } from './traversal.js';
import { searchCode, searchStates } from './searching.js';
import { sortCode, sortStates } from './sorting.js';
import { sayAll } from '../execution/wording.js';

export const EXTRA = 'Auxiliary space counts only the extra memory the algorithm uses, not the queue itself.';
export const setupOf = (values, { capacity, removed, priorities }) => ({ values, capacity, removed, ...(priorities && { priorities }) });

/* The catalog texts in the words of a type that names its operations differently (`say` on its adapter). */
const inWordsOf = ({ say }, operations) => (say
  ? Object.fromEntries(Object.entries(operations).map(([id, op]) => [id, { ...sayAll(op, say), complexity: (v) => sayAll(op.complexity(v), say) }]))
  : operations);

/*
 * options  title     used in the headings, for example "Linear Queue"
 *          fields    set-up inputs of every operation, for example ['capacity', 'removed']
 *          examples  { traversal, searching, bubble, selection, insertion }
 */
export function sharedOperations(adapter, { title, fields, examples }) {
  return inWordsOf(adapter, {
    traversal: {
      title: `${title} Traversal`,
      intro: 'Read every element from FRONT to REAR without removing any.',
      pick: 'Choose a traversal',
      fields,
      variants: {
        frontToRear: {
          label: 'Front to Rear', tagline: 'FRONT → … → REAR',
          description: 'Start at FRONT and move one element at a time towards REAR. The element that arrived first is read first, which is the FIFO order.',
          example: examples.traversal,
        },
      },
      states: (v, values, params) => traversalStates(adapter, setupOf(values, params)),
      code: (lang, v, values, params) => traversalCode(adapter, lang, setupOf(values, params)),
      complexity: () => ({
        rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { space: 'not counting the output' }),
        why: [
          'Each of the n elements is read once, whatever the values are, so every case is O(n). Slots outside FRONT..REAR are never visited, so the capacity does not matter.',
          'traverse is a member of the queue, so it may read the array with an index. Code outside the queue would have to dequeue the elements to see them.',
          `Space is O(1): ${adapter.walk.counter ? 'the index i and the counter visited' : 'one index, i'}. ${EXTRA}`,
        ],
      }),
    },
    searching: {
      title: `${title} Searching`,
      intro: 'Find a value without removing or reordering any element.',
      pick: 'Choose a search',
      fields: ['target', ...fields],
      variants: {
        linear: {
          label: 'Linear Search', tagline: 'from FRONT to REAR',
          description: 'Compare each element with the target, starting at FRONT, and stop at the first match. The slots are read by index, so the queue does not change.',
          example: examples.searching,
        },
      },
      states: (v, values, params) => searchStates(adapter, setupOf(values, params), params.target),
      code: (lang, v, values, params) => searchCode(adapter, lang, setupOf(values, params), params.target),
      complexity: () => ({
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'target at FRONT', worst: 'at REAR or absent' }),
        why: [
          'Best case O(1): the target is at FRONT, so one comparison is enough. On average about half of the elements are compared, and all n when the target is at REAR or absent: O(n).',
          'This search is a member of the queue and reads its array directly. With only enqueue and dequeue, all elements would have to leave and enter again, which is O(n) in every case.',
          `Space is O(1): only the index i${adapter.walk.counter ? ' and the counter visited' : ''}. ${EXTRA}`,
        ],
      }),
    },
    sorting: {
      title: `${title} Sorting`,
      intro: 'Sort a queue using only queue operations, with auxiliary queues as working space.',
      pick: 'Choose a sorting algorithm',
      hasOrder: true,
      fields,
      variants: {
        bubble: {
          label: 'Bubble Sort', tagline: 'compare neighbours',
          description: 'Dequeue neighbours, compare them and let the one that belongs first enter aux first. Each pass brings one element to its final place at the rear. Stops after a pass with no swap.',
          example: examples.bubble,
        },
        selection: {
          label: 'Selection Sort', tagline: 'pick the extreme',
          description: 'Each pass finds the largest unsorted element (the smallest when descending) and lets it enter aux behind the other unsorted ones, in front of the sorted part.',
          example: examples.selection,
        },
        insertion: {
          label: 'Insertion Sort', tagline: 'grow a sorted queue',
          description: 'Insert one element at a time into a queue that is always sorted. An element that belongs at its rear is simply enqueued; otherwise the sorted queue is rebuilt around it.',
          example: examples.insertion,
        },
      },
      states: (v, values, params, order) => sortStates(adapter, v, setupOf(values, params), order),
      code: (lang, v, values, params, order) => sortCode(adapter, v, lang, setupOf(values, params), order),
      complexity: (variant) => ({
        bubble: {
          rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(n)', { best: 'already in order: one pass', worst: 'smallest at REAR (ascending)', space: 'auxiliary queue' }),
          why: [
            'A pass over m unsorted elements makes m - 1 comparisons. Up to n - 1 passes give n(n - 1)/2 comparisons: O(n²). If the first pass makes no swap, the sort stops: O(n).',
            'Every pass also moves all n elements to aux and back, 2n dequeues and 2n enqueues. That adds O(n) per pass, so the growth rate stays the same, but a pass costs more than on an array.',
            `Space is O(n), not O(1) as on an array: all n elements wait in aux during a pass, because elements behind FRONT can only be reached by dequeuing those before them. ${EXTRA}`,
          ],
        },
        selection: {
          rows: row('O(n²)', 'O(n²)', 'O(n²)', 'O(n)', { best: 'every pass reads everything', worst: 'every pass reads everything', space: 'auxiliary queue' }),
          why: [
            'Every pass looks at all unsorted elements to be sure of the largest (or smallest): n(n - 1)/2 comparisons for every input, so all cases are O(n²).',
            'The final elements collect at the rear, because a queue can only be extended there. For ascending order the largest element is therefore chosen first, not the smallest.',
            `Space is O(n): all n elements pass through aux. ${EXTRA}`,
          ],
        },
        insertion: {
          rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(n)', { best: 'already in order', worst: 'reverse order', space: 'two auxiliary queues' }),
          why: [
            'If the queue is already in the chosen order, every element passes one comparison with the rear of ordered and is enqueued: n - 1 comparisons and 2n moves, O(n).',
            'Otherwise ordered, with k elements, goes to temp and back, which costs about 2k moves. In reverse order this happens for every element: O(n²) moves, although only two comparisons are needed each time. The average case is O(n²) too.',
            `Space is O(n): two auxiliary queues that together never hold more than n elements. ${EXTRA}`,
          ],
        },
      }[variant]),
    },
  });
}
