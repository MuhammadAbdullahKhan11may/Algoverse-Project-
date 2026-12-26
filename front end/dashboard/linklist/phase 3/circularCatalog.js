/*
 * Circular Singly Linked List wording and complexities for the shared workspace, merged over
 * ../shared/operations/catalog.js by operationSpec(type, operation). Only what differs is
 * listed: inputs, validation and generators are inherited.
 *
 * Every complexity here was checked against the implementation (see the logic tests). The
 * list keeps tail as well as head, so both ends are inserted at in O(1); deleting the last
 * node still walks, because a node has no pointer to the one before it.
 */
import { AUX, row } from '../shared/operations/catalog.js';

export const circularCatalog = {
  traversal: {
    intro: 'Start at head and follow the next pointers round the ring. There is no null: the walk is over when it is back at head.',
    variants: {
      forward: {
        label: 'Circular Forward Traversal', tagline: 'head → … → tail → head',
        description: 'Visit every node once, following next from head. The last node points back to head, so the loop stops when cur is head again instead of at null.',
        example: { values: [10, 20, 30, 40, 50] },
      },
    },
    complexity: () => ({
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)'),
      why: [
        'Every node must be visited, and a node is reached only through the next pointer of the node before it. The walk makes exactly n moves: n - 1 to reach the last node and one more, along the link that closes the ring, back to head. Every case is O(n).',
        'Being circular does not change the cost, only the stopping test: cur != head instead of cur != null. Without it the walk would never end.',
        `Space is O(1): one pointer, cur, whatever the length. ${AUX}`,
      ],
    }),
  },

  searching: {
    intro: 'Go round the ring from head comparing each node with the target. Stop at the first match, or when the walk is back at head.',
    variants: {
      sequential: {
        label: 'Sequential Circular Search', tagline: 'compare round the ring',
        description: 'Compare each node with the target, following next, and stop at the first match or after one full round. With duplicates the first (closest to head) is reported.',
        example: { values: [12, 7, 25, 7, 31], target: 7 },
      },
    },
    complexity: () => ({
      rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'target at head', worst: 'last node or absent' }),
      why: [
        'Best case O(1): the head already holds the target, so one comparison is enough. Average and worst case O(n): the target is further along or missing, and at most one full round (n comparisons) is made.',
        'The test "back at head" is what bounds a failed search. In a ring no next pointer is null, so without it a missing target would make the loop run for ever.',
        `Space is O(1): cur and position. ${AUX}`,
      ],
    }),
  },

  sorting: {
    intro: 'Put the nodes in order by changing next pointers, keeping the last node linked to head. Every algorithm here relinks the original nodes; no value is copied between nodes.',
    variants: {
      bubble: { description: 'Compare neighbouring nodes in passes; when a pair is out of order, swap the two NODES with three next pointers. The node before head is tail, so the first pair needs no special case; head / tail move when the pair is at an end.' },
      selection: { description: 'Scan the unsorted ring once for its smallest (or largest) node, take it off that ring and splice it in at the end of a sorted ring. Repeat until the unsorted ring is empty.' },
      insertion: { description: 'Take the nodes off the unsorted ring one at a time and splice each into its place in a growing sorted ring, checking the sorted tail and head first.' },
      merge: { description: 'Find the middle with slow / fast pointers, cut the ring into two rings, sort each recursively and merge them. A ring is given by its last node, so both of its ends are known at once.' },
    },
    complexity: (variant) => ({
      bubble: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'already sorted: one pass', worst: 'reverse order' }),
        why: [
          'Each pass walks the unsorted part comparing neighbours and places one more node, so up to n - 1 swapping passes of up to n - 1 comparisons: O(n²) on average and in the worst case. A pass with no swap ends the sort, so an already sorted list costs one pass: O(n).',
          'A swap is three next pointers, plus head or tail when the pair is at that end: O(1), whatever the values are. The ring is closed again after every swap.',
          `Auxiliary space O(1): prev, cur, nxt, end and swapped. ${AUX}`,
        ],
      },
      selection: {
        rows: row('O(n²)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'every round scans all', worst: 'every round scans all' }),
        why: [
          'Every round goes once round the whole unsorted ring to be sure it has the extreme node: n - 1 + n - 2 + … + 1 = n(n - 1)/2 comparisons on every input, so all cases are O(n²).',
          'Moving the chosen node is O(1): its predecessor (remembered during the scan) links past it, and it is spliced in between sortedTail and sortedHead.',
          `Auxiliary space O(1): a handful of pointers (the extreme node, its predecessor, prev, cur, sortedHead, sortedTail). ${AUX}`,
        ],
      },
      insertion: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'sorted or reverse-sorted input', worst: 'each node goes deep inside' }),
        why: [
          'Each node is first compared with the sorted tail and then the sorted head. If it belongs at either end it is spliced in at O(1), so already sorted and reverse-sorted lists take O(n). Otherwise a scan from sortedHead finds its place: O(n²) on average and in the worst case.',
          'The textbook version that always scans from the front is O(n²) even on sorted input; keeping sortedTail is what gives the O(n) best case here.',
          `Auxiliary space O(1): sortedHead, sortedTail, cur and pos. ${AUX}`,
        ],
      },
      merge: {
        rows: row('O(n log n)', 'O(n log n)', 'O(n log n)', 'O(log n)', { space: 'recursion stack only' }),
        why: [
          'The ring is halved until the pieces have one node: about log₂ n levels. On each level, finding the middles and merging touch every node a constant number of times, O(n) per level, so O(n log n) on every input.',
          'Splitting takes two pointer writes, and the leftover ring is spliced in with three more. Because a ring is given by its last node, the sorted list\'s tail and head (tail.next) are known at once; no final walk to find the tail is needed.',
          `The only extra memory is the recursion stack, one frame per level: O(log n). ${AUX}`,
        ],
      },
    }[variant]),
  },

  insertion: {
    variants: {
      beginning: { description: 'The new node points to the old head, the last node (tail) points to the new node, and it becomes the head. The ring stays closed.' },
      end: { description: 'Use the tail pointer: the new node points to head, the old last node points to it, and tail moves to it. No walk is needed.' },
      middle: { description: 'Walk to the node before the position, point the new node at its successor, then link the predecessor to the new node. head, tail and the closing link do not change.' },
    },
    complexity: (variant) => ({
      beginning: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['Three pointer updates (newNode.next, tail.next and head) and no walking, whatever the length: O(1) in every case.', 'This depends on keeping tail. A circular list that stores only head must walk to its last node to redirect the closing link, which makes the same insertion O(n).', `Space O(1): the new node is the data being added, not extra working memory. ${AUX}`],
      },
      end: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['The list keeps a tail pointer, so the last node is known without walking: newNode.next, tail.next and tail change, three pointer updates in every case. (With only head stored this would be an O(n) walk.)', `Space O(1): no walking pointer at all. ${AUX}`],
      },
      middle: {
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'position 1', worst: 'position n - 1' }),
        why: ['prev needs position - 1 moves from head to reach the node before the position, then two pointers change. At position 1 prev is already head, so the best case is O(1); positions further along cost up to n - 2 moves, O(n) on average and in the worst case.', `Space O(1): prev and the loop counter. ${AUX}`],
      },
    }[variant]),
  },

  deletion: {
    variants: {
      beginning: { description: 'Move head to the second node, point the last node (tail) at the new head and free the old first node. A one-node list becomes empty.' },
      end: { description: 'Walk to the node before tail, point it at head, make it the new tail and free the old last node. A one-node list becomes empty.' },
      middle: { description: 'Walk to the node before the position, link it straight to the node after, and free the node in between. head, tail and the closing link do not change.' },
    },
    complexity: (variant) => ({
      beginning: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['Two pointer updates (head = head.next and tail.next = head) and one free, whatever the length: O(1). tail makes this possible: with only head stored, the last node would have to be found by an O(n) walk.', `Space O(1): one temporary pointer. ${AUX}`],
      },
      end: {
        rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)', { best: 'still walks to the node before tail' }),
        why: ['tail gives the last node at once, but the new last node is the one before it, and a node has no pointer backwards. The walk from head takes n - 2 moves in every case, then two pointers change: O(n). Going round the ring from tail does not help: it takes even more moves.', `Space O(1): prev and last. ${AUX}`],
      },
      middle: {
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'position 1', worst: 'position n - 2' }),
        why: ['prev needs position - 1 moves from head to reach the node before the target, then one pointer changes. At position 1 prev is already head, so the best case is O(1); deeper positions cost up to n - 3 moves, O(n) on average and in the worst case.', `Space O(1): prev, target and the loop counter. ${AUX}`],
      },
    }[variant]),
  },
};
