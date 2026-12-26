/*
 * Circular Doubly Linked List adapter (Linked List Phase 4).
 *
 * The nodes are the doubly list's nodes (data, prev and next), joined into a ring in both
 * directions: tail.next is head and head.prev is tail, so neither field is ever null. The
 * list keeps head, tail and length. A new node points to itself with both links: on its own
 * it is already a ring of one.
 *
 * Every link procedure is the Circular Singly procedure (phase 3/circularSingly.js) with the
 * matching prev writes added: `extend` puts them right after the next write they belong to.
 * The next writes, their order, their comments and their explanations are therefore defined
 * once. Only two things are new here:
 *
 *   unlinkBack   deletes the last node in O(1), because tail.prev is the new last node
 *   traversals   forward and backward (backward follows prev from tail until it is back at tail)
 *
 * The walks, the search and the four sorts are the ring versions in
 * ../shared/operations/circular; insertion and deletion are shared by all four list types.
 *
 * Invariants kept by every procedure once its last write has run (checked by the tests at
 * every settled execution state): A.next === B exactly when B.prev === A; following next from
 * head, or prev from tail, visits every node once and comes back to where it started;
 * tail.next is head and head.prev is tail; length counts the ring. Every other list a step
 * draws (the sorted ring, merge sort's sub-rings) is such a ring too.
 */
import { listTypeById } from '../shared/config/listTypes.js';
import { branchOnSame, write } from '../shared/execution/links.js';
import circularSingly from '../phase 3/circularSingly.js';
import { circularDoublyCatalog } from './circularDoublyCatalog.js';

const data = (node) => (node ? node.data : 'null');
const ring = circularSingly.links;

/* Adds writes after the writes with the given roles, also inside branches. */
const extend = (writes, after) => writes.flatMap((w) => (w.branch
  ? [{ ...w, ifNull: extend(w.ifNull, after), otherwise: extend(w.otherwise, after) }]
  : [w, ...(after[w.role] ?? [])]));

/* A node joins a ring between tail and head: node.prev = tail goes with node.next = head, head.prev = node with tail.next = node. */
const splicePrev = (node, head, tail) => ({
  newNext: [write('newPrev', `${node}.prev`, tail, {
    comment: 'and back to the last node',
    text: (v) => ({ title: `Point ${node} back at ${tail}`, explanation: `${node}.prev = ${tail}: ${data(v[node])} now points back to ${data(v[tail])}, the last node. Both links of ${data(v[node])} are set, but no node of the ring points to it yet.` }),
  })],
  tailNext: [write('headPrev', `${head}.prev`, node, {
    comment: 'and the first node points back to it',
    text: (v, b, old) => ({ title: `Point ${head} back at ${node}`, explanation: `${head}.prev = ${node}: ${data(v[head])} now points back to ${data(v[node])} instead of ${data(old)}. The ring passes through ${data(v[node])} in both directions.` }),
  })],
});

const links = {
  /* node.next = head; node.prev = tail; tail.next = node; head.prev = node; head = node (empty list: head = tail = node) */
  linkFront: ({ node, head, tail = 'tail', ...rest }) => extend(ring.linkFront({ node, head, tail, ...rest }), splicePrev(node, head, tail)),

  /* The same splice, then tail = node: the same place in the ring, but the node is the last one. */
  linkBack: ({ node, head = 'head', tail = 'tail' }) => extend(ring.linkBack({ node, head, tail }), splicePrev(node, head, tail)),

  /* node.next = prev.next; node.prev = prev; node.next.prev = node; prev.next = node */
  linkAfter: ({ prev, node }) => extend(ring.linkAfter({ prev, node }), {
    newNext: [
      write('newPrev', `${node}.prev`, prev, {
        comment: 'the new node points back to prev',
        text: (v) => ({ title: `Point ${node} back to ${prev}`, explanation: `${node}.prev = ${prev}: ${data(v[node])} now points back to ${data(v[prev])}. Both of its links are set, but no node of the ring points to it yet.` }),
      }),
      write('nextPrev', `${prev}.next.prev`, node, {
        comment: 'the old successor points back to the new node',
        text: (v) => ({ title: `Point the successor back to ${node}`, explanation: `${prev}.next.prev = ${node}: ${data(v[prev].next)} (still ${prev}.next) now points back to ${data(v[node])} instead of ${data(v[prev])}. A backward walk already passes through ${data(v[node])}.` }),
      }),
    ],
  }),

  /* head = head.next; head.prev = tail; tail.next = head (a one-node ring becomes empty) */
  unlinkFront: ({ head, tail = 'tail' }) => extend(ring.unlinkFront({ head, tail }), {
    head: [write('headPrev', `${head}.prev`, tail, {
      comment: 'the new first node points back to the last node',
      text: (v, b, old) => ({ title: 'Point the new head back at tail', explanation: `${head}.prev = ${tail}: ${data(v[head])} now points back to ${data(v[tail])}, the last node, instead of ${data(old)}. A backward walk already skips the old first node.` }),
    })],
  }),

  /* prev.next = target.next; target.next.prev = prev; then head / tail move if target was at an end */
  unlinkAfter: ({ prev, target, ...rest }) => extend(ring.unlinkAfter({ prev, target, ...rest }), {
    prevNext: [write('succPrev', `${target}.next.prev`, prev, {
      comment: 'the node after it points back past it',
      text: (v) => ({ title: 'Link back around the node', explanation: `${target}.next.prev = ${prev}: ${data(v[target].next)} now points back to ${data(v[prev])}. Neither a forward nor a backward walk passes through ${data(v[target])} any more.` }),
    })],
  }),

  /* Remove the last node without a walk: tail = tail.prev; tail.next = head; head.prev = tail. */
  unlinkBack: ({ head = 'head', tail = 'tail' }) => [branchOnSame(head, tail, ring.unlinkFront({ head, tail })[0].ifNull, [
    write('tailBack', tail, `${tail}.prev`, {
      comment: 'the node before the last becomes the tail',
      text: (v, b) => ({ title: 'Move tail back', explanation: `${tail} = ${tail}.prev: ${data(v[tail])} is the last node now. Following prev from the old last node (${data(b[tail])}) took one step, so no walk from head was needed.` }),
    }),
    write('closeNext', `${tail}.next`, head, {
      comment: 'the new last node points to the first node',
      text: (v, b, old) => ({ title: 'Close the ring forwards', explanation: `${tail}.next = ${head}: ${data(v[tail])} now points to ${data(v[head])} instead of ${data(old)}, so a forward walk skips the old last node.` }),
    }),
    write('closePrev', `${head}.prev`, tail, {
      comment: 'the first node points back to the new last node',
      text: (v, b, old) => ({ title: 'Close the ring backwards', explanation: `${head}.prev = ${tail}: ${data(v[head])} now points back to ${data(v[tail])} instead of ${data(old)}. The ring is closed in both directions without the old last node.` }),
    }),
  ], 'single')],

  /* node.prev = node; node.next = node: a node taken off a ring becomes a ring of one. */
  isolate: ({ node }) => [write('isolatePrev', `${node}.prev`, node, {
    comment: 'cut both links back into the ring',
    text: (v, b, old) => ({ title: `Clear ${data(v[node])}'s link back`, explanation: `${node}.prev = ${node}: ${old && old !== v[node] ? `${data(v[node])} no longer points back to ${data(old)}` : `${data(v[node])} points back to itself`}. Its next is set the same way in the next step.` }),
  }), ...ring.isolate({ node })],

  /*
   * prev <-> cur <-> nxt <-> rest   becomes   prev <-> nxt <-> cur <-> rest: six writes. nxt.prev
   * is written before rest.prev, which makes the two-node ring (prev and rest are both nxt)
   * come out right without a special case.
   */
  swapAdjacent: ({ prev, cur, nxt, head = 'head', tail = 'tail' }) => extend(ring.swapAdjacent({ prev, cur, nxt, head, tail }), {
    swapPrev: [write('nxtPrev', `${nxt}.prev`, prev, {
      comment: 'nxt points back to the node before the pair',
      text: (v) => ({ title: `Point ${nxt} back to ${prev}`, explanation: v[prev] === v[nxt]
        ? `${nxt}.prev = ${prev}: with two nodes, ${prev} is ${nxt} itself, so for a moment ${data(v[nxt])} also points back to itself.`
        : `${nxt}.prev = ${prev}: ${data(v[nxt])} now points back to ${data(v[prev])}, skipping ${data(v[cur])}.` }),
    })],
    swapCur: [write('restPrev', `${cur}.next.prev`, cur, {
      comment: 'the node after the pair points back to cur',
      text: (v) => ({ title: `Point the next node back to ${cur}`, explanation: `${cur}.next.prev = ${cur}: ${data(v[cur].next)} now points back to ${data(v[cur])}, which comes just before it after the swap.` }),
    })],
    swapNxt: [write('curPrev', `${cur}.prev`, nxt, {
      comment: 'cur points back to nxt',
      text: (v) => ({ title: `Point ${cur} back to ${nxt}`, explanation: `${cur}.prev = ${nxt}: ${data(v[cur])} now points back to ${data(v[nxt])}. The pair is linked both ways in its new order.` }),
    })],
  }),

  /* Merge sort: cut a ring given by its last node into two rings after slow. */
  splitRing: ({ slow, last, head }) => extend(ring.splitRing({ slow, last, head }), {
    splitRight: [write('splitRightPrev', `${slow}.next.prev`, last, {
      comment: 'and its first node points back to its last',
      text: (v) => ({ title: 'Close the second half backwards', explanation: `${slow}.next.prev = ${last}: ${data(v[slow].next)}, the first node of the second half, now points back to ${data(v[last])}. The second half is a ring in both directions.` }),
    })],
    splitLeft: [write('splitLeftPrev', `${head}.prev`, slow, {
      comment: 'and its first node points back to slow',
      text: (v) => ({ title: 'Close the first half backwards', explanation: `${head}.prev = ${slow}: ${data(v[head])} now points back to ${data(v[slow])} instead of ${data(v[last])}. Both halves are complete rings.` }),
    })],
  }),

  /* Merge sort: take the front node off a ring given by its last node. */
  takeFront: ({ front, last }) => extend(ring.takeFront({ front, last }), {
    takeSkip: [write('takeSkipPrev', `${front}.next.prev`, last, {
      comment: 'and the new front node points back to the last',
      text: (v) => ({ title: `${data(v[front].next)} is the new front node`, explanation: `${front}.next.prev = ${last}: ${data(v[front].next)} now points back to ${data(v[last])}, so the ring is closed without ${data(v[front])} in both directions.` }),
    })],
  }),

  /* Merge sort: append node after the last node of a ring given by last (null: empty ring), then last = node. */
  appendLast: ({ node, last }) => extend(ring.appendLast({ node, last }), {
    appendSelf: [write('appendSelfPrev', `${node}.prev`, node, {
      comment: 'in both directions',
      text: (v) => ({ title: 'Close it backwards too', explanation: `${node}.prev = ${node}: ${data(v[node])} points to itself with both links, a ring of one.` }),
    })],
    appendNext: [
      write('appendPrev', `${node}.prev`, last, {
        comment: 'and back to the ring\'s last node',
        text: (v) => ({ title: `Point ${node} back at the last node`, explanation: `${node}.prev = ${last}: ${data(v[node])} now points back to ${data(v[last])}, the merged ring's last node so far.` }),
      }),
      write('appendFirstPrev', `${last}.next.prev`, node, {
        comment: 'the first node points back to it',
        text: (v) => ({ title: 'Point the first node back', explanation: `${last}.next.prev = ${node}: the merged ring's first node (${data(v[last].next)}) now points back to ${data(v[node])}, which is about to become the last node.` }),
      }),
    ],
  }),

  /* Merge sort: join the rest of a ring (given by rest, its last node; first = rest.next) after last, then last = rest. */
  spliceRest: ({ last, rest, first }) => extend(ring.spliceRest({ last, rest, first }), {
    restClose: [write('restClosePrev', `${last}.next.prev`, rest, {
      comment: 'and that first node points back to it',
      text: (v) => ({ title: 'Close it backwards too', explanation: `${last}.next.prev = ${rest}: the merged ring's first node (${data(v[last].next)}) now points back to ${data(v[rest])}, which will be the last node.` }),
    })],
    restJoin: [write('restJoinPrev', `${first}.prev`, last, {
      comment: 'and the rest points back to them',
      text: (v) => ({ title: 'Link the rest back', explanation: `${first}.prev = ${last}: ${data(v[first])} now points back to ${data(v[last])}, so the two parts are joined in both directions.` }),
    })],
  }),
};

const cpp = {
  ...circularSingly.code.cpp, // build and printCall
  prelude(add) {
    add('#include <iostream>');
    add('#include <vector>');
    add('using namespace std;');
    add('');
    add('// One node of a circular doubly linked list: a value, a pointer to the previous node and a pointer to the next node.');
    add('// A new node points to itself both ways: on its own it is already a ring of one.');
    add('struct Node {');
    add('    int data;');
    add('    Node* prev;');
    add('    Node* next;');
    add('    Node(int value) : data(value), prev(this), next(this) {}');
    add('};');
  },
  helpers(add) {
    add('// Builds a circular doubly linked list from the values; head and tail receive its first and last node');
    add('void buildList(const vector<int>& values, Node*& head, Node*& tail) {');
    add('    head = nullptr;');
    add('    tail = nullptr;');
    add('    for (int value : values) {');
    add('        Node* node = new Node(value);');
    add('        if (head == nullptr) {');
    add('            head = node;');
    add('        } else {');
    add('            node->next = head;');
    add('            node->prev = tail;');
    add('            tail->next = node;');
    add('            head->prev = node;');
    add('        }');
    add('        tail = node;');
    add('    }');
    add('}');
    add('');
    add('// Prints the ring once in each direction, then the two links that close it');
    add('void printList(Node* head, Node* tail) {');
    add('    cout << "head to tail:";');
    add('    if (head != nullptr) {');
    add('        Node* cur = head;');
    add('        do {');
    add('            cout << " " << cur->data;');
    add('            cur = cur->next;');
    add('        } while (cur != head);');
    add('    }');
    add('    cout << endl;');
    add('    cout << "tail to head:";');
    add('    if (tail != nullptr) {');
    add('        Node* cur = tail;');
    add('        do {');
    add('            cout << " " << cur->data;');
    add('            cur = cur->prev;');
    add('        } while (cur != tail);');
    add('    }');
    add('    cout << endl;');
    add('    if (tail == nullptr) {');
    add('        cout << "tail.next: null, head.prev: null" << endl;');
    add('    } else {');
    add('        cout << "tail.next: " << tail->next->data << ", head.prev: " << head->prev->data << endl;');
    add('    }');
    add('}');
    add('');
    add('// Releases every node of the ring');
    add('void freeList(Node* head) {');
    add('    if (head == nullptr) {');
    add('        return;');
    add('    }');
    add('    Node* cur = head->next;');
    add('    while (cur != head) {');
    add('        Node* next = cur->next;');
    add('        delete cur;');
    add('        cur = next;');
    add('    }');
    add('    delete head;');
    add('}');
  },
};

const python = {
  ...circularSingly.code.python, // build and printCall
  prelude(add) {
    add('class Node:');
    add('    """One node of a circular doubly linked list; a new node refers to itself both ways (a ring of one)."""');
    add('');
    add('    def __init__(self, data):');
    add('        self.data = data');
    add('        self.prev = self');
    add('        self.next = self');
  },
  helpers(add) {
    add('def build_list(values):');
    add('    """Builds a circular doubly linked list from the values and returns its head and tail."""');
    add('    head = tail = None');
    add('    for value in values:');
    add('        node = Node(value)');
    add('        if head is None:');
    add('            head = node');
    add('        else:');
    add('            node.next = head');
    add('            node.prev = tail');
    add('            tail.next = node');
    add('            head.prev = node');
    add('        tail = node');
    add('    return head, tail');
    add('');
    add('');
    add('def print_list(head, tail):');
    add('    """Prints the ring once in each direction, then the two links that close it."""');
    add('    print("head to tail:", end="")');
    add('    if head is not None:');
    add('        cur = head');
    add('        while True:');
    add('            print(" " + str(cur.data), end="")');
    add('            cur = cur.next');
    add('            if cur is head:');
    add('                break');
    add('    print()');
    add('    print("tail to head:", end="")');
    add('    if tail is not None:');
    add('        cur = tail');
    add('        while True:');
    add('            print(" " + str(cur.data), end="")');
    add('            cur = cur.prev');
    add('            if cur is tail:');
    add('                break');
    add('    print()');
    add('    if tail is None:');
    add('        print("tail.next: null, head.prev: null")');
    add('    else:');
    add('        print("tail.next: " + str(tail.next.data) + ", head.prev: " + str(head.prev.data))');
  },
};

/* What printList prints for the list in the model (compared with the real programs' output). */
const print = (list, head, tail) => {
  const line = (label, nodes) => `${label}:${nodes.map((n) => ` ${n.data}`).join('')}`;
  return `${line('head to tail', list.chain(head))}\n${line('tail to head', list.backChain(tail))}\ntail.next: ${tail ? tail.next.data : 'null'}, head.prev: ${head ? head.prev.data : 'null'}`;
};

/* The list in explanations: 10 <-> 20 <-> 30 <-> back to 10 */
const printed = (values) => (values.length ? `${values.join(' <-> ')} <-> back to ${values[0]}` : 'empty (head and tail are null)');

const circularDoubly = {
  ...listTypeById('circular-doubly'),
  keepsTail: true,
  traversals: ['forward', 'backward'],
  walk: circularSingly.walk,
  links,
  code: { cpp, python },
  print,
  printed,
  catalog: circularDoublyCatalog,
};

export default circularDoubly;
