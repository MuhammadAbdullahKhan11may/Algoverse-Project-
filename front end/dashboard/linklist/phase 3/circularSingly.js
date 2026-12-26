/*
 * Circular Singly Linked List adapter (Linked List Phase 3).
 *
 * The nodes are the singly list's nodes (data and next), joined into a ring: the last
 * node's next is head, never null. The list keeps head, tail and length, and tail.next is
 * always head, so both ends are reached in O(1). A new node points to itself: on its own it
 * is already a ring of one, so no next field is ever null.
 *
 *   keepsTail  functions take and update head AND tail (C++ by reference, Python returns both)
 *   links      the pointer writes of each ring procedure. A node joins or leaves a ring by a
 *              splice, and head / tail move whenever the ring's first or last node changes.
 *              Tests that a linear list makes with null (`if (head == null)`) become node
 *              comparisons here (`if (head == tail)`, see branchOnSame)
 *   walk       follows next (walks of a ring end when they are back at their start; those
 *              loops live in ../shared/operations/circular)
 *   code       Node whose next starts at itself, and build / print / free helpers for a ring
 *   catalog    circular wording and complexities for the workspace (circularCatalog.js)
 *
 * Invariants kept by every procedure once its last write has run (checked by the tests at
 * every settled execution state): following next from head visits every node once and
 * comes back to head; tail is the node whose next is head; length counts the ring; no next
 * is null. Every other list a step draws (the sorted ring, merge sort's sub-rings) is a ring
 * too, and a node on its own points to itself.
 */
import { listTypeById } from '../shared/config/listTypes.js';
import { LANG } from '../shared/code/program.js';
import { branchOnNull, branchOnSame, write } from '../shared/execution/links.js';
import { circularCatalog } from './circularCatalog.js';

const data = (node) => (node ? node.data : 'null');

/* node.next = head; tail.next = node: the node joins the ring between tail and head. */
const splice = (node, head, tail) => [
  write('newNext', `${node}.next`, head, {
    comment: 'the new node points to the first node',
    text: (v) => ({ title: `Point ${node} at ${head}`, explanation: `${node}.next = ${head}: ${data(v[node])} now points to ${data(v[head])}, the first node. The ring does not pass through it yet: ${tail} (${data(v[tail])}) still points to ${data(v[head])}.` }),
  }),
  write('tailNext', `${tail}.next`, node, {
    comment: 'the last node points to it: the ring passes through it',
    text: (v) => ({ title: `Link ${tail} to ${node}`, explanation: `${tail}.next = ${node}: the last node (${data(v[tail])}) now points to ${data(v[node])} instead of ${data(v[node].next)}. The ring passes through the new node: … → ${data(v[tail])} → ${data(v[node])} → ${data(v[node].next)} → …` }),
  }),
];

const links = {
  /*
   * Insert at the front: node.next = head; tail.next = node; head = node. An empty list
   * needs only head = tail = node, because the node already points to itself.
   */
  linkFront: ({ node, head, tail = 'tail', nonEmpty = false }) => [
    ...(nonEmpty ? splice(node, head, tail) : [branchOnNull(head, [write('firstTail', tail, node, {
      comment: 'empty list: the new node is also the last node',
      text: (v) => ({ title: 'The new node is also the tail', explanation: `${head} is null, so the list was empty: ${tail} = ${node}. ${data(v[node])} already points to itself, so it is a ring of one: head and tail are the same node, and its next leads back to it.` }),
    })], splice(node, head, tail), 'frontEmpty')]),
    write('head', head, node),
  ],

  /* Insert at the back (the caller moves tail afterwards): node.next = head; tail.next = node. */
  linkTail: ({ tail, node, head = 'head' }) => splice(node, head, tail),

  /* Insert at the end with the tail pointer: if empty head = node, else splice after tail; tail = node. */
  linkBack: ({ node, head = 'head', tail = 'tail' }) => [
    branchOnNull(tail, [write('emptyHead', head, node, {
      comment: 'empty list: the new node is also the head',
      text: (v) => ({ title: 'The new node becomes head', explanation: `${tail} is null, so the list is empty: ${head} = ${node}. ${data(v[node])} already points to itself, so after the next step it is a ring of one that is both head and tail.` }),
    })], splice(node, head, tail), 'checkEmpty'),
    write('moveTail', tail, node, {
      comment: 'the new node is the last node',
      text: (v) => ({ title: 'Move tail', explanation: `${tail} = ${node}: tail now points to ${data(v[node])}, the new last node. Its next is ${data(v[node].next)}, the head, so the ring is closed at tail.` }),
    }),
  ],

  /* node.next = prev.next; prev.next = node (a node between two others: head and tail are untouched) */
  linkAfter: ({ prev, node }) => [write('newNext', `${node}.next`, `${prev}.next`), write('prevNext', `${prev}.next`, node)],

  /* Remove the first node: a one-node ring becomes empty; otherwise head moves on and tail follows it. */
  unlinkFront: ({ head, tail = 'tail' }) => [branchOnSame(head, tail, [
    write('clearHead', head, 'null', {
      comment: 'it was the only node: the list is now empty',
      text: () => ({ title: 'The ring is empty: clear head', explanation: `${head} == ${tail}: the node is the only one in its ring. Removing it leaves nothing, so ${head} = null.` }),
    }),
    write('clearTail', tail, 'null', {
      text: () => ({ title: 'Clear tail', explanation: `${tail} = null too: head and tail agree that the ring is empty.` }),
    }),
  ], [
    write('head', head, `${head}.next`),
    write('ringClose', `${tail}.next`, head, {
      comment: 'the last node points to the new first node',
      text: (v, b, old) => ({ title: 'Close the ring at the new head', explanation: `${tail}.next = ${head}: the last node (${data(v[tail])}) now points to ${data(v[head])} instead of ${data(old)}, so the ring skips the old first node.` }),
    }),
  ], 'single')],

  /*
   * Remove target, the node after prev. hasNext: target is neither head nor tail (a middle
   * position), so one write is enough. Otherwise (selection sort, any node of a ring):
   * a one-node ring becomes empty; else prev links past target, and head / tail move if
   * target was the first / last node.
   */
  unlinkAfter: ({ prev, target, head = 'head', tail = 'tail', hasNext = false }) => {
    const bypass = write('prevNext', `${prev}.next`, `${target}.next`);
    if (hasNext) return [bypass];
    return [branchOnSame(head, tail, [
      write('clearHead', head, 'null', {
        comment: 'it was the only node: the ring is now empty',
        text: (v, b) => ({ title: 'The ring is empty: clear head', explanation: `${head} == ${tail}: ${data(b[target])} is the only node of its ring. Taking it leaves the ring empty, so ${head} = null.` }),
      }),
      write('clearTail', tail, 'null', {
        text: () => ({ title: 'Clear tail', explanation: `${tail} = null too: head and tail agree that the ring is empty.` }),
      }),
    ], [
      bypass,
      branchOnSame(target, head, [write('headSkip', head, `${target}.next`, {
        comment: 'it was the first node: head moves on',
        text: (v) => ({ title: 'Move head past it', explanation: `${target} was the first node, so ${head} = ${target}.next: the ring now starts at ${data(v[head])}.` }),
      })], [], 'targetHead'),
      branchOnSame(target, tail, [write('tailBack', tail, prev, {
        comment: 'it was the last node: prev is the new last node',
        text: (v) => ({ title: 'prev becomes the tail', explanation: `${target} was the last node, so ${tail} = ${prev} (${data(v[prev])}). Its next is ${data(v[prev].next)}, the head, so the ring is closed at the new tail.` }),
      })], [], 'targetTail'),
    ], 'single')];
  },

  /* Remove the last node once prev (the node before tail) is known: prev.next = head; tail = prev. */
  unlinkLast: ({ prev, head = 'head', tail = 'tail' }) => [
    write('closeRing', `${prev}.next`, head, {
      comment: 'prev now closes the ring',
      text: (v) => ({ title: 'Close the ring at prev', explanation: `${prev}.next = ${head}: ${data(v[prev])} now points to the first node (${data(v[head])}), so the ring skips the old last node.` }),
    }),
    write('tailBack', tail, prev, {
      comment: 'prev is the new last node',
      text: (v) => ({ title: 'prev becomes the tail', explanation: `${tail} = ${prev}: ${data(v[prev])} is the last node now, and its next is the head.` }),
    }),
  ],

  /* node.next = node: a node taken off a ring becomes a ring of one. */
  isolate: ({ node }) => [write('isolate', `${node}.next`, node, {
    comment: 'on its own: a ring of one',
    text: (v, b, old) => ({ title: `${data(v[node])} is on its own`, explanation: `${node}.next = ${node}: ${old && old !== v[node] ? `${data(v[node])} no longer points to ${data(old)}; it` : `${data(v[node])}`} points to itself, a ring of one. No ring's walk can reach it, and it reaches no other node.` }),
  })],

  /*
   * prev -> cur -> nxt -> rest   becomes   prev -> nxt -> cur -> rest. In a ring the node
   * before head is tail, so prev is never null and a pair at the front is swapped like any
   * other; head / tail move when the pair is at an end. prev.next is written first, which
   * also makes the two-node ring (prev is nxt) come out right.
   */
  swapAdjacent: ({ prev, cur, nxt, head = 'head', tail = 'tail' }) => [
    write('swapPrev', `${prev}.next`, nxt, {
      comment: 'the node before the pair points to nxt',
      text: (v, b) => ({ title: `Link ${prev} to ${nxt}`, explanation: b[prev] === b[nxt]
        ? `${prev}.next = ${nxt}: with two nodes, the node before the pair is ${nxt} itself (it is the tail, and tail comes before head), so for a moment ${data(v[nxt])} points to itself.`
        : `${prev}.next = ${nxt}: ${data(v[prev])} now points to ${data(v[nxt])}, skipping ${data(v[cur])}${b[cur] === b[head] ? `. ${prev} is the tail: in a ring the node before head is the last node, so the front pair needs no special case` : ''}.` }),
    }),
    write('swapCur', `${cur}.next`, `${nxt}.next`, {
      comment: 'cur points past nxt',
      text: (v) => ({ title: `Point ${cur} past ${nxt}`, explanation: `${cur}.next = ${nxt}.next: ${data(v[cur])} now points to ${data(v[cur].next)}. For a moment no node points to ${data(v[cur])}; the variable ${cur} still holds it.` }),
    }),
    write('swapNxt', `${nxt}.next`, cur, {
      comment: 'nxt points back to cur',
      text: (v) => ({ title: `Point ${nxt} at ${cur}`, explanation: `${nxt}.next = ${cur}: the pair now reads ${data(v[nxt])} → ${data(v[cur])}, and the ring passes through both nodes again.` }),
    }),
    branchOnSame(head, cur, [write('swapHead', head, nxt, {
      comment: 'the pair was at the front: nxt is the new head',
      text: (v) => ({ title: 'Move head', explanation: `cur was the first node, so ${head} = ${nxt}: the ring now starts at ${data(v[head])}. The last node already points to it (that was the first write).` }),
    })], [], 'swapAtHead'),
    branchOnSame(tail, nxt, [write('swapTail', tail, cur, {
      comment: 'the pair was at the end: cur is the new tail',
      text: (v) => ({ title: 'Move tail', explanation: `nxt was the last node, so ${tail} = ${cur}: ${data(v[tail])} is the last node now, and its next is ${data(v[tail].next)}, the head.` }),
    })], [], 'swapAtTail'),
  ],

  /* Merge sort: cut a ring given by its last node into two rings after slow. */
  splitRing: ({ slow, last, head }) => [
    write('splitRight', `${last}.next`, `${slow}.next`, {
      comment: 'the second half: its last node points to its first',
      text: (v) => ({ title: 'Close the second half', explanation: `${last}.next = ${slow}.next: the last node (${data(v[last])}) now points to ${data(v[last].next)}, the first node of the second half, which is now a ring of its own. ${data(v[slow])} still points into it, so the first half is closed next.` }),
    }),
    write('splitLeft', `${slow}.next`, head, {
      comment: 'the first half: slow points back to its first node',
      text: (v) => ({ title: 'Close the first half', explanation: `${slow}.next = ${head}: ${data(v[slow])}, the last node of the first half, now points back to ${data(v[head])}. The ring has become two rings.` }),
    }),
  ],

  /* Merge sort: take the front node (front == last.next) off a ring given by its last node. */
  takeFront: ({ front, last }) => [branchOnSame(front, last, [write('takeEmpty', last, 'null', {
    comment: 'it was the only node: the ring is now empty',
    text: (v, b) => ({ title: `${last} is empty`, explanation: `${front} == ${last}: ${data(b[front])} was the only node of its ring, so ${last} = null.` }),
  })], [write('takeSkip', `${last}.next`, `${front}.next`, {
    comment: 'the ring skips its old front node',
    text: (v) => ({ title: `${data(v[front])} leaves its ring`, explanation: `${last}.next = ${front}.next: the ring's last node (${data(v[last])}) now points to ${data(v[last].next)}, so the ring closes without ${data(v[front])}.` }),
  })])],

  /* Merge sort: append node after the last node of a ring given by last (null: empty ring), then last = node. */
  appendLast: ({ node, last }) => [
    branchOnNull(last, [write('appendSelf', `${node}.next`, node, {
      comment: 'the first node of the ring: a ring of one',
      text: (v) => ({ title: 'Start the merged ring', explanation: `${last} is null, so the merged ring is empty: ${node}.next = ${node}, and ${data(v[node])} is a ring of one.` }),
    })], [
      write('appendNext', `${node}.next`, `${last}.next`, {
        comment: 'it points to the ring\'s first node',
        text: (v) => ({ title: `Point ${node} at the first node`, explanation: `${node}.next = ${last}.next: ${data(v[node])} now points to ${data(v[node].next)}, the merged ring's first node.` }),
      }),
      write('appendLink', `${last}.next`, node, {
        comment: 'after the old last node',
        text: (v) => ({ title: `Link ${last} to ${node}`, explanation: `${last}.next = ${node}: ${data(v[last])} now points to ${data(v[node])}, so the merged ring passes through it.` }),
      }),
    ]),
    write('moveLast', last, node, {
      comment: 'it is the merged ring\'s last node',
      text: (v) => ({ title: `Move ${last}`, explanation: `${last} = ${node}: ${data(v[node])} is the merged ring's last node, and its next is the ring's first node (${data(v[node].next)}).` }),
    }),
  ],

  /* Merge sort: join the rest of a ring (given by rest, its last node; first = rest.next) after last, then last = rest. */
  spliceRest: ({ last, rest, first }) => [
    write('restClose', `${rest}.next`, `${last}.next`, {
      comment: 'the rest\'s last node points to the merged ring\'s first node',
      text: (v) => ({ title: 'Close the ring after the rest', explanation: `${rest}.next = ${last}.next: ${data(v[rest])}, the last node of the rest, now points to ${data(v[rest].next)}, the merged ring's first node.` }),
    }),
    write('restJoin', `${last}.next`, first, {
      comment: 'the merged nodes continue into the rest',
      text: (v) => ({ title: 'Join the rest', explanation: `${last}.next = ${first}: ${data(v[last])} now points to ${data(v[first])}, so every remaining node joins the merged ring at once.` }),
    }),
    write('restLast', last, rest, {
      comment: 'the merged ring ends where the rest ended',
      text: (v) => ({ title: `Move ${last}`, explanation: `${last} = ${rest}: ${data(v[last])} is the merged ring's last node, and its next is the first one (${data(v[last].next)}). The rest was joined with three pointer updates, however long it is.` }),
    }),
  ],
};

const walk = {
  next: (node) => node.next,
  cond: (lang, p) => LANG[lang].notSame(p, 'head'),
  advance: (lang, p) => LANG[lang].stmt(`${p} = ${LANG[lang].field(p, 'next')}`),
  end: 'head',
};

const cpp = {
  prelude(add) {
    add('#include <iostream>');
    add('#include <vector>');
    add('using namespace std;');
    add('');
    add('// One node of a circular singly linked list: a value and a pointer to the next node.');
    add('// A new node points to itself: on its own it is already a ring of one.');
    add('struct Node {');
    add('    int data;');
    add('    Node* next;');
    add('    Node(int value) : data(value), next(this) {}');
    add('};');
  },
  helpers(add) {
    add('// Builds a circular list from the values; head and tail receive its first and last node');
    add('void buildList(const vector<int>& values, Node*& head, Node*& tail) {');
    add('    head = nullptr;');
    add('    tail = nullptr;');
    add('    for (int value : values) {');
    add('        Node* node = new Node(value);');
    add('        if (head == nullptr) {');
    add('            head = node;');
    add('        } else {');
    add('            node->next = head;');
    add('            tail->next = node;');
    add('        }');
    add('        tail = node;');
    add('    }');
    add('}');
    add('');
    add('// Prints the ring once from head, then the link that closes it (tail -> head)');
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
    add('    if (tail == nullptr) {');
    add('        cout << "tail -> head: null" << endl;');
    add('    } else {');
    add('        cout << "tail -> head: " << tail->data << " -> " << tail->next->data << endl;');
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
  build(add, ind) {
    add(`${ind}Node* head = nullptr;`);
    add(`${ind}Node* tail = nullptr;`);
    add(`${ind}buildList(values, head, tail);`, 'build');
  },
  printCall: 'printList(head, tail);',
};

const python = {
  prelude(add) {
    add('class Node:');
    add('    """One node of a circular singly linked list; a new node refers to itself (a ring of one)."""');
    add('');
    add('    def __init__(self, data):');
    add('        self.data = data');
    add('        self.next = self');
  },
  helpers(add) {
    add('def build_list(values):');
    add('    """Builds a circular list from the values and returns its head and tail."""');
    add('    head = tail = None');
    add('    for value in values:');
    add('        node = Node(value)');
    add('        if head is None:');
    add('            head = node');
    add('        else:');
    add('            node.next = head');
    add('            tail.next = node');
    add('        tail = node');
    add('    return head, tail');
    add('');
    add('');
    add('def print_list(head, tail):');
    add('    """Prints the ring once from head, then the link that closes it (tail -> head)."""');
    add('    print("head to tail:", end="")');
    add('    if head is not None:');
    add('        cur = head');
    add('        while True:');
    add('            print(" " + str(cur.data), end="")');
    add('            cur = cur.next');
    add('            if cur is head:');
    add('                break');
    add('    print()');
    add('    if tail is None:');
    add('        print("tail -> head: null")');
    add('    else:');
    add('        print("tail -> head: " + str(tail.data) + " -> " + str(tail.next.data))');
  },
  build(add, ind) {
    add(`${ind}head, tail = build_list(values)`, 'build');
  },
  printCall: 'print_list(head, tail)',
};

/* What printList prints for the list in the model (compared with the real programs' output). */
const print = (list, head, tail) => {
  const ring = list.chain(head).map((n) => ` ${n.data}`).join('');
  return `head to tail:${ring}\ntail -> head: ${tail ? `${tail.data} -> ${tail.next.data}` : 'null'}`;
};

/* The list in explanations: 10 -> 20 -> 30 -> back to 10 */
const printed = (values) => (values.length ? `${values.join(' -> ')} -> back to ${values[0]}` : 'empty (head and tail are null)');

const circularSingly = {
  ...listTypeById('circular-singly'),
  keepsTail: true,
  traversals: ['forward'],
  walk,
  links,
  code: { cpp, python },
  print,
  printed,
  catalog: circularCatalog,
};

export default circularSingly;
