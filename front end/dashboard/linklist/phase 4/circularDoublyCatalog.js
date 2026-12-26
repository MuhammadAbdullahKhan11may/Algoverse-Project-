/*
 * Circular Doubly Linked List wording and complexities for the shared workspace. Searching is
 * the Circular Singly entry unchanged (the search only follows next); the rest is listed here.
 *
 * Every complexity was checked against the implementation (see the logic tests). The list
 * keeps head and tail and every node knows the node before it, so inserting and deleting at
 * either end is O(1); a middle position is still reached by walking from head.
 */
import { AUX, row } from '../shared/operations/catalog.js';
import { circularCatalog } from '../phase 3/circularCatalog.js';

export const circularDoublyCatalog = {
  traversal: {
    intro: 'Go round the ring once: forward from head along next, or backward from tail along prev. There is no null: the walk is over when it is back where it started.',
    variants: {
      forward: {
        label: 'Circular Forward Traversal', tagline: 'head → … → tail → head',
        description: 'Visit every node once, following next from head. The last node points to head, so the loop stops when cur is head again instead of at null.',
        example: { values: [10, 20, 30, 40, 50] },
      },
      backward: {
        label: 'Circular Backward Traversal', tagline: 'tail → … → head → tail',
        description: 'Visit every node once in reverse, following prev from tail. The first node points back to tail, so the loop stops when cur is tail again. A circular singly linked list cannot do this.',
        example: { values: [10, 20, 30, 40, 50] },
      },
    },
    complexity: (variant) => ({
      rows: row('O(n)', 'O(n)', 'O(n)', 'O(1)'),
      why: [
        variant === 'backward'
          ? 'Every node must be visited. The walk starts at tail, which the list keeps, and makes exactly n moves along prev: n - 1 to reach head and one more, along head.prev, back to tail. Every case is O(n).'
          : 'Every node must be visited. The walk makes exactly n moves along next: n - 1 to reach the last node and one more, along tail.next, back to head. Every case is O(n).',
        `Being circular changes only the stopping test: ${variant === 'backward' ? 'cur != tail' : 'cur != head'} instead of cur != null. Without it the walk would never end.`,
        `Space is O(1): one pointer, cur, whatever the length. ${AUX}`,
      ],
    }),
  },

  searching: circularCatalog.searching,

  sorting: {
    intro: 'Put the nodes in order by changing next and prev pointers, keeping the ring closed in both directions. Every algorithm here relinks the original nodes; no value is copied between nodes.',
    variants: {
      bubble: { description: 'Compare neighbouring nodes in passes; when a pair is out of order, swap the two NODES by rewriting six links (three next and three prev). The node before head is tail, so the first pair needs no special case; head / tail move when the pair is at an end.' },
      selection: { description: 'Scan the unsorted ring once for its smallest (or largest) node, link its two neighbours to each other, and splice the node in at the end of a sorted ring. Repeat until the unsorted ring is empty.' },
      insertion: { description: 'Take the nodes off the unsorted ring one at a time and splice each into its place in a growing sorted ring, setting next and prev on both sides. The sorted tail and head are checked first.' },
      merge: { description: 'Find the middle with slow / fast pointers, cut the ring into two rings closed in both directions, sort each recursively and merge them. A ring is given by its last node, so both of its ends are known at once.' },
    },
    complexity: (variant) => ({
      bubble: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'already sorted: one pass', worst: 'reverse order' }),
        why: [
          'Each pass walks the unsorted part comparing neighbours and places one more node, so up to n - 1 swapping passes of up to n - 1 comparisons: O(n²) on average and in the worst case. A pass with no swap ends the sort, so an already sorted list costs one pass: O(n).',
          'A swap rewrites six links (three next, three prev), plus head or tail when the pair is at that end. That is twice the writes of the circular singly list, but still O(1) per swap.',
          `Auxiliary space O(1): prev, cur, nxt, end and swapped. ${AUX}`,
        ],
      },
      selection: {
        rows: row('O(n²)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'every round scans all', worst: 'every round scans all' }),
        why: [
          'Every round goes once round the whole unsorted ring to be sure it has the extreme node: n - 1 + n - 2 + … + 1 = n(n - 1)/2 comparisons on every input, so all cases are O(n²).',
          'Moving the chosen node is O(1): its two neighbours are linked to each other, its own links are pointed at itself, and it is spliced in between sortedTail and sortedHead. (The scan remembers its predecessor, as in the circular singly version; prev names the same node.)',
          `Auxiliary space O(1): a handful of pointers (the extreme node, its predecessor, prev, cur, sortedHead, sortedTail). ${AUX}`,
        ],
      },
      insertion: {
        rows: row('O(n)', 'O(n²)', 'O(n²)', 'O(1)', { best: 'sorted or reverse-sorted input', worst: 'each node goes deep inside' }),
        why: [
          'Each node is first compared with the sorted tail and then the sorted head. If it belongs at either end it is spliced in at O(1), so already sorted and reverse-sorted lists take O(n). Otherwise a scan from sortedHead finds its place: O(n²) on average and in the worst case.',
          'Placing a node writes four links (its own next and prev and one link in each neighbour); nothing is shifted. The textbook version that always scans from one end is O(n) only for one of the two sorted orders; checking both ends covers both.',
          `Auxiliary space O(1): sortedHead, sortedTail, cur and pos. ${AUX}`,
        ],
      },
      merge: {
        rows: row('O(n log n)', 'O(n log n)', 'O(n log n)', 'O(log n)', { space: 'recursion stack only' }),
        why: [
          'The ring is halved until the pieces have one node: about log₂ n levels. On each level, finding the middles and merging touch every node a constant number of times, O(n) per level, so O(n log n) on every input.',
          'Splitting writes four links and joining the leftover ring four more, each O(1). Because a ring is given by its last node, the sorted list\'s tail and head (tail.next) are known at once; no final walk is needed.',
          `The only extra memory is the recursion stack, one frame per level: O(log n). ${AUX}`,
        ],
      },
    }[variant]),
  },

  insertion: {
    variants: {
      beginning: { description: 'Splice the new node in between tail and the old head by setting four links, then make it the head. The ring stays closed in both directions.' },
      end: { description: 'Splice the new node in between the old tail and head by setting four links, then move tail to it. No walk is needed.' },
      middle: { description: 'Walk to the node before the position, then set four links: the new node\'s next and prev, the successor\'s prev and the predecessor\'s next. head, tail and the two closing links do not change.' },
    },
    complexity: (variant) => ({
      beginning: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['Five pointer updates (newNode.next, newNode.prev, tail.next, the old head\'s prev, and head), or two for an empty list, and no walking: O(1) in every case. (With only head stored it would still be O(1) here, because head.prev is the last node.)', `Space O(1): the new node is the data being added, not extra working memory. ${AUX}`],
      },
      end: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['The last node is known without walking, so the same four links are set as for the beginning and tail moves instead of head: five pointer updates, or two for an empty list. O(1) in every case.', `Space O(1): no walking pointer at all. ${AUX}`],
      },
      middle: {
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'position 1', worst: 'position n - 1' }),
        why: ['prev needs position - 1 moves from head to reach the node before the position, then four pointers change. At position 1 prev is already head, so the best case is O(1); positions further along cost up to n - 2 moves, O(n) on average and in the worst case.', 'This implementation always walks forward from head. Walking backward from tail for positions in the second half would halve the moves, but the cost would still be O(n).', `Space O(1): prev and the loop counter. ${AUX}`],
      },
    }[variant]),
  },

  deletion: {
    variants: {
      beginning: { description: 'Move head to the second node, link it and the last node (tail) to each other in both directions, and free the old first node. A one-node list becomes empty.' },
      end: { description: 'Move tail back along prev, link it and head to each other in both directions, and free the old last node. No walk is needed. A one-node list becomes empty.' },
      middle: { description: 'Walk to the node before the position, link it and the node after the target to each other in both directions, and free the target. head, tail and the two closing links do not change.' },
    },
    complexity: (variant) => ({
      beginning: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['Three pointer updates (head = head.next, head.prev = tail and tail.next = head) and one free; a one-node list needs two (head and tail become null). No walking, whatever the length: O(1).', `Space O(1): one temporary pointer. ${AUX}`],
      },
      end: {
        rows: row('O(1)', 'O(1)', 'O(1)', 'O(1)'),
        why: ['tail gives the last node and its prev gives the new last node, so no walk is needed: tail = tail.prev, tail.next = head and head.prev = tail, then one free. O(1) in every case. The circular singly list needs an O(n) walk here, because its nodes have no prev.', `Space O(1): one temporary pointer, last. ${AUX}`],
      },
      middle: {
        rows: row('O(1)', 'O(n)', 'O(n)', 'O(1)', { best: 'position 1', worst: 'position n - 2' }),
        why: ['prev needs position - 1 moves from head to reach the node before the target, then two pointers change (prev.next and the next node\'s prev). At position 1 prev is already head, so the best case is O(1); deeper positions cost up to n - 3 moves, O(n) on average and in the worst case.', `Space O(1): prev, target and the loop counter. ${AUX}`],
      },
    }[variant]),
  },
};
