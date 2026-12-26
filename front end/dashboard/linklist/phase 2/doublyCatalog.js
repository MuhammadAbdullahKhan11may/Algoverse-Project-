/*
 * Doubly Linked List wording and complexities for the shared workspace. The shared
 * catalog (../shared/operations/catalog.js) describes a list that keeps only head;
 * operationSpec(type, operation) merges these overrides over it for this type. Only what
 * differs is listed: searching, inputs, validation and examples are inherited.
 *
 * Every complexity here was checked against the implementation (see the logic tests):
 * insert / delete at the end use the tail pointer and never walk; the middle variants
 * walk from head exactly like the singly list, so their best case (position 1) is O(1).
 */
import { AUX, row } from '../shared/operations/catalog.js';

export const doublyCatalog = {
  traversal: {
    intro: 'Walk forward from head following next, or backward from tail following prev, until the pointer becomes null.',
    variants: {
      forward: {
        label: 'Forward Traversal', tagline: 'head → … → null',
        description: 'Visit every node from head to tail, following each node\'s next pointer until it is null.',
        example: { values: [10, 20, 30, 40, 50] },
      },
      backward: {
        label: 'Backward Traversal', tagline: 'tail → … → null',
        description: 'Visit every node from tail back to head, following each node\'s prev pointer until it is null. A singly linked list cannot do this.',
        example: { values: [10, 20, 30, 40, 50] },
      },
    },
    complexity: (variant) => ({
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)'),
      why: [
        variant === 'backward'
          ? 'Backward traversal starts at tail, which the list keeps, and follows prev pointers. Each of the n nodes is reached from the node after it, so n moves are always needed: O(n) in every case.'
          : 'Forward traversal must reach every node, and a node is reached by following the next pointer of the node before it. n nodes always mean n moves, so every case is O(n).',
        `Space is O(1): one pointer, cur, whatever the length. ${AUX}`,
      ],
    }),
  },

  sorting: {
    intro: 'Put the nodes in order by changing next and prev pointers. Every algorithm here relinks the original nodes; no value is copied between nodes.',
    variants: {
      bubble: { description: 'Compare neighbouring nodes in passes; when a pair is out of order, swap the two NODES by rewriting six pointers (next and prev on both sides, or head / tail at an end). Stops after a pass with no swap.' },
      selection: { description: 'Find the smallest (or largest) unsorted node, unlink it (its neighbours are linked to each other in both directions) and append it to the end of a sorted list.' },
      insertion: { description: 'Take the unsorted nodes one at a time and link each into its place in a growing sorted list, setting both next and prev. The sorted tail and head are checked first.' },
      merge: { description: 'Find the middle with slow / fast pointers, cut the list in two, sort each half recursively and merge them by relinking nodes in both directions. Finally walk once to the new tail.' },
    },
    complexity: (variant) => ({
      bubble: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'already sorted: one pass', worst: 'reverse order' }),
        why: [
          'Each pass walks the unsorted part comparing neighbours, and each pass places one more node, so up to n - 1 passes of up to n - 1 comparisons: O(n²) on average and in the worst case. A pass with no swap ends the sort, so an already sorted list costs one pass: O(n).',
          'A swap is six pointer updates in a doubly linked list (cur.next, the next node\'s prev or tail, nxt.prev, nxt.next, cur.prev, and prev.next or head): still O(1) per swap, whatever the values are.',
          `Auxiliary space O(1): prev, cur, nxt, end and swapped. ${AUX}`,
        ],
      },
      selection: {
        rows: row('O(n²)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'every round scans all', worst: 'every round scans all' }),
        why: [
          'Every round scans the whole unsorted list to be sure it has the extreme node: n - 1 + n - 2 + … + 1 = n(n - 1)/2 comparisons on every input, so all cases are O(n²).',
          'Moving the chosen node is O(1): link its neighbours to each other in both directions, clear its own two links, then link it after sortedTail in both directions.',
          `Auxiliary space O(1): a handful of pointers (the extreme node, its predecessor, prev, cur, sortedHead, sortedTail). ${AUX}`,
        ],
      },
      insertion: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'sorted or reverse-sorted input', worst: 'each node goes deep inside' }),
        why: [
          'Each node is first compared with the sorted tail and then the sorted head. If it belongs at either end it is linked in O(1), so already sorted and reverse-sorted lists take O(n). Otherwise a scan from sortedHead finds its place, up to the length of the sorted list: O(n²) on average and in the worst case.',
          'Taking a node off the unsorted list clears at most two pointers (the next node\'s prev and its own next), and placing it changes at most four (its next and prev and one pointer in each neighbour), so both lists stay valid doubly linked lists at every step: O(1) per node, nothing is shifted.',
          `Auxiliary space O(1): sortedHead, sortedTail, cur, nextNode and pos. ${AUX}`,
        ],
      },
      merge: {
        rows: row('O(n log n)', 'O(n log n)', 'O(n log n)', 'O(log n)', { space: 'recursion stack only' }),
        why: [
          'The list is halved until the pieces have one node: about log₂ n levels. On each level, finding the middles and merging touch every node a constant number of times, O(n) per level, so O(n log n) on every input.',
          'Taking a node off a or b clears the new front\'s prev and the node\'s own next, and appending it writes its prev and the tail\'s next, so a, b and the merged list are valid doubly linked lists at every step. After the sort one walk finds the new tail: O(n) once, which does not change O(n log n).',
          `The only extra memory is the recursion stack, one frame per level: O(log n). ${AUX}`,
        ],
      },
    }[variant]),
  },

  insertion: {
    variants: {
      beginning: { description: 'The new node points to the old head, the old head points back to it, and it becomes the head (and also the tail if the list was empty).' },
      end: { description: 'Use the tail pointer: link the new node after tail in both directions and move tail to it. No walk is needed.' },
      middle: { description: 'Walk to the node before the position, then set four links: the new node\'s next and prev, the successor\'s prev and the predecessor\'s next.' },
    },
    complexity: (variant) => ({
      beginning: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['Three pointer updates (newNode.next, the old head\'s prev or tail, and head) and no walking, whatever the length: O(1) in every case.', `Space O(1): the new node is the data being added, not extra working memory. ${AUX}`],
      },
      end: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['The list keeps a tail pointer, so the last node is known without walking: tail.next and newNode.prev are linked and tail moves, three pointer updates in every case. (A singly linked list that keeps only head needs an O(n) walk here.)', `Space O(1): no walking pointer at all. ${AUX}`],
      },
      middle: {
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'position 1', worst: 'position n - 1' }),
        why: ['prev needs position - 1 moves from head to reach the node before the position, then four pointers change. At position 1 prev is already head, so the best case is O(1); positions further along cost up to n - 2 moves, O(n) on average and in the worst case.', `Space O(1): prev and the loop counter. ${AUX}`],
      },
    }[variant]),
  },

  deletion: {
    variants: {
      beginning: { description: 'Move head to the second node, clear its prev (or clear tail if the list becomes empty) and free the old first node.' },
      end: { description: 'Use the tail pointer: move tail back with tail.prev, set its next to null and free the old last node. No walk is needed.' },
      middle: { description: 'Walk to the node before the position, link it and the node after the target to each other in both directions, and free the target.' },
    },
    complexity: (variant) => ({
      beginning: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['Two pointer updates (head = head.next, then the new head\'s prev or tail) and one free, whatever the length: O(1).', `Space O(1): one temporary pointer. ${AUX}`],
      },
      end: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['The tail pointer gives the last node, and its prev pointer gives the new last node, so no walk is needed: tail = tail.prev and tail.next = null, then one free. O(1) in every case, unlike the singly list\'s O(n) walk to the second-last node.', `Space O(1): one temporary pointer, last. ${AUX}`],
      },
      middle: {
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'position 1', worst: 'position n - 2' }),
        why: ['prev needs position - 1 moves from head to reach the node before the target, then two pointers change (prev.next and the next node\'s prev). At position 1 prev is already head, so the best case is O(1); deeper positions cost up to n - 3 moves, O(n) on average and in the worst case.', `Space O(1): prev, target and the loop counter. ${AUX}`],
      },
    }[variant]),
  },
};
