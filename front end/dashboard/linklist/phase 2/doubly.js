/*
 * Doubly Linked List adapter (Linked List Phase 2).
 *
 * Every node has data, prev and next, and the list keeps head, tail and length. The
 * shared operations in ../shared/operations are the same as for the Singly Linked List;
 * this file supplies what differs:
 *
 *   keepsTail  functions take and update head AND tail (C++ by reference, Python returns
 *              both), so insert / delete at the end are O(1)
 *   links      the pointer writes of each link procedure, now also writing prev (and tail
 *              when the first or last node changes), each with its code comment and
 *              explanation
 *   walk       forward walks follow next; backward traversal follows prev from tail
 *   code       Node with prev, and build / print / free helpers that also handle prev
 *   catalog    doubly wording and complexities for the workspace (doublyCatalog.js)
 *
 * Invariants kept by every procedure once its last write has run (checked by the tests at
 * every execution state): head.prev and tail.next are null; A.next === B exactly when
 * B.prev === A; tail is the last node reachable from head; length counts those nodes.
 */
import { listTypeById } from '../shared/config/listTypes.js';
import { LANG } from '../shared/code/program.js';
import { branchOnNull, write } from '../shared/execution/links.js';
import { doublyCatalog } from './doublyCatalog.js';

const data = (node) => (node ? node.data : 'null');

const links = {
  /* node.next = head; head.prev = node (or tail = node when empty); head = node */
  linkFront: ({ node, head, tail = 'tail', nonEmpty = false }) => {
    const headPrev = write('headPrev', `${head}.prev`, node, {
      comment: 'the old first node points back to the new node',
      text: (v, b) => ({ title: 'Point the old first node back', explanation: `${head}.prev = ${node}: ${data(b[head])} now points back to ${data(v[node])}. Without this, a walk backward along prev would stop at ${data(b[head])} and never reach the new node.` }),
    });
    return [
      write('newNext', `${node}.next`, head),
      nonEmpty ? headPrev : branchOnNull(head, [write('firstTail', tail, node, {
        comment: 'empty list: the new node is also the last node',
        text: (v) => ({ title: 'The new node is also the tail', explanation: `${head} is null, so the list was empty: ${tail} = ${node}. A one-node list has head and tail on the same node (${data(v[node])}), and both of its links are null.` }),
      })], [headPrev], 'frontEmpty'),
      write('head', head, node),
    ];
  },

  /* node.next = prev.next; node.prev = prev; prev.next.prev = node; prev.next = node */
  linkAfter: ({ prev, node }) => [
    write('newNext', `${node}.next`, `${prev}.next`),
    write('newPrev', `${node}.prev`, prev, {
      comment: 'the new node points back to prev',
      text: (v) => ({ title: 'Point the new node back to prev', explanation: `${node}.prev = ${prev}: ${data(v[node])} now points back to ${data(v[prev])}. The new node has both of its links set, but no list node points to it yet.` }),
    }),
    write('nextPrev', `${prev}.next.prev`, node, {
      comment: 'the old successor points back to the new node',
      text: (v) => ({ title: 'Point the successor back to the new node', explanation: `${prev}.next.prev = ${node}: ${data(v[prev].next)} (still ${prev}.next) now points back to ${data(v[node])} instead of ${data(v[prev])}. A backward walk already passes through the new node.` }),
    }),
    write('prevNext', `${prev}.next`, node),
  ],

  /* tail.next = node; node.prev = tail   (the caller moves its tail variable) */
  linkTail: ({ tail, node }) => [
    write('tailNext', `${tail}.next`, node),
    write('nodePrev', `${node}.prev`, tail, {
      comment: 'and it points back to the old last node',
      text: (v) => ({ title: 'Point the node back', explanation: `${node}.prev = ${tail}: ${data(v[node])} now points back to ${data(v[tail])}, so the two nodes are linked in both directions.` }),
    }),
  ],

  /* Insert at the end with the tail pointer: if empty head = node, else link after tail; tail = node */
  linkBack: ({ node, head = 'head', tail = 'tail' }) => [
    branchOnNull(tail, [write('emptyHead', head, node, {
      comment: 'empty list: the new node is also the head',
      text: (v) => ({ title: 'The new node becomes head', explanation: `${tail} is null, so the list is empty: ${head} = ${node}. ${data(v[node])} is the first node and, after the next step, also the last.` }),
    })], [
      write('tailNext', `${tail}.next`, node, {
        comment: 'the old last node points to the new node',
        text: (v) => ({ title: 'Link the last node forward', explanation: `${tail}.next = ${node}: the old last node (${data(v[tail])}) now points to ${data(v[node])}. The tail pointer found it at once, with no walk.` }),
      }),
      write('nodePrev', `${node}.prev`, tail, {
        comment: 'the new node points back to the old last node',
        text: (v) => ({ title: 'Point the new node back', explanation: `${node}.prev = ${tail}: ${data(v[node])} now points back to ${data(v[tail])}.` }),
      }),
    ], 'checkEmpty'),
    write('moveTail', tail, node, {
      comment: 'the new node is the last node',
      text: (v) => ({ title: 'Move tail', explanation: `${tail} = ${node}: tail now points to ${data(v[node])}, the new last node. Its next is null, so it ends the list.` }),
    }),
  ],

  /* head = head.next; then head.prev = null, or tail = null when the list became empty */
  unlinkFront: ({ head, tail = 'tail' }) => [
    write('head', head, `${head}.next`),
    branchOnNull(head, [write('emptyTail', tail, 'null', {
      comment: 'the list is now empty',
      text: () => ({ title: 'The list is empty: clear tail', explanation: `${head} is now null: the removed node was the only one. ${tail} = null too, so head and tail agree that the list is empty.` }),
    })], [write('newHeadPrev', `${head}.prev`, 'null', {
      comment: 'the new first node has no node before it',
      text: (v) => ({ title: 'The new first node points back to null', explanation: `${head}.prev = null: ${data(v[head])} is the first node now, so nothing comes before it. The removed node can no longer be reached in either direction.` }),
    })], 'frontEmpty'),
  ],

  /* prev.next = target.next; then target.next.prev = prev, or tail = prev when target was last */
  unlinkAfter: ({ prev, target, tail = 'tail', hasNext = false }) => {
    const succPrev = write('succPrev', `${target}.next.prev`, prev, {
      comment: 'the node after it points back past it',
      text: (v) => ({ title: 'Link back around the node', explanation: `${target}.next.prev = ${prev}: ${data(v[target].next)} now points back to ${data(v[prev])}. Neither a forward nor a backward walk reaches ${data(v[target])} any more.` }),
    });
    return [
      write('prevNext', `${prev}.next`, `${target}.next`),
      hasNext ? succPrev : branchOnNull(`${target}.next`, [write('lastTail', tail, prev, {
        comment: 'it was the last node: prev is the new last node',
        text: (v) => ({ title: 'prev becomes the tail', explanation: `${target}.next is null, so ${data(v[target])} was the last node: ${tail} = ${prev} (${data(v[prev])}).` }),
      })], [succPrev], 'afterTarget'),
    ];
  },

  /* Delete at the end with the tail pointer: tail = tail.prev; tail.next = null, or head = null */
  unlinkBack: ({ head = 'head', tail = 'tail' }) => [
    write('tailBack', tail, `${tail}.prev`, {
      comment: 'the node before the last becomes the tail',
      text: (v, b) => ({ title: 'Move tail back', explanation: `${tail} = ${tail}.prev: ${v[tail] ? `${data(v[tail])} is the last node now` : 'the removed node had no node before it, so tail is null'}. Following prev from the old tail (${data(b[tail])}) took one step: no walk from head was needed.` }),
    }),
    branchOnNull(tail, [write('emptyHead', head, 'null', {
      comment: 'it was the only node: the list is now empty',
      text: () => ({ title: 'The list is empty: clear head', explanation: `${tail} is null, so the removed node was the only one: ${head} = null as well.` }),
    })], [write('tailNull', `${tail}.next`, 'null', {
      comment: 'the new last node ends the list',
      text: (v) => ({ title: 'End the list at the new tail', explanation: `${tail}.next = null: ${data(v[tail])} now ends the list, so the old last node is no longer reachable in either direction.` }),
    })], 'backEmpty'),
  ],

  /* node.next = null */
  terminate: ({ node }) => [write('next', `${node}.next`, 'null')],

  /*
   * node.prev = null: the node starts a list of its own (guarded when node may be null).
   * detach (optional): the node that was in front of `node` and has just been taken off the
   * list. Its next still points to `node`, so it is cleared in the same step
   * (detach.next = null): both links then agree, and the taken node is a single detached
   * node whose next and prev are null until it is linked in somewhere else.
   */
  clearPrev: ({ node, maybeNull = false, detach = null }) => {
    const w = write('clearPrev', `${node}.prev`, 'null', {
      comment: 'it starts a list now: nothing before it',
      text: (v, b, old) => ({ title: `Clear ${node}.prev`, explanation: `${node}.prev = null: ${data(v[node])} is now the first node of its list, so nothing comes before it${old ? ` (it pointed back to ${data(old)}, which is no longer its neighbour)` : ''}.` }),
    });
    const writes = detach ? [w, write('detach', `${detach}.next`, 'null', {
      comment: `${detach} no longer points into the list it left`,
      text: (v) => ({ title: `Detach ${detach}`, explanation: `${detach}.next = null: ${data(v[detach])} no longer points to ${data(v[node])}. It is off the list in both directions, a single node whose next and prev are null.` }),
    })] : [w];
    return maybeNull ? [branchOnNull(node, [], writes)] : writes;
  },

  /*
   * prev <-> cur <-> nxt <-> rest   becomes   prev <-> nxt <-> cur <-> rest
   * Six writes instead of the singly list's three; when nxt was the last node, cur
   * becomes the tail.
   */
  swapAdjacent: ({ prev, cur, nxt, head, tail = 'tail' }) => [
    write('curNext', `${cur}.next`, `${nxt}.next`),
    branchOnNull(`${cur}.next`, [write('swapTail', tail, cur, {
      comment: 'nxt was the last node: cur becomes the tail',
      text: (v) => ({ title: 'cur becomes the tail', explanation: `${cur}.next is null, so ${data(v[nxt])} was the last node and ${data(v[cur])} takes its place: ${tail} = ${cur}.` }),
    })], [write('afterPrev', `${cur}.next.prev`, cur, {
      comment: 'the node after the pair points back to cur',
      text: (v) => ({ title: 'Point the next node back to cur', explanation: `${cur}.next.prev = ${cur}: ${data(v[cur].next)} now points back to ${data(v[cur])}, which will be its predecessor after the swap.` }),
    })], 'swapEnd'),
    write('nxtPrev', `${nxt}.prev`, prev, {
      comment: 'nxt points back to the node before the pair',
      text: (v) => ({ title: 'Point nxt back to prev', explanation: `${nxt}.prev = ${prev}: ${data(v[nxt])} now points back to ${v[prev] ? data(v[prev]) : 'null, because the pair is at the front'}.` }),
    }),
    write('nxtNext', `${nxt}.next`, cur),
    write('curPrev', `${cur}.prev`, nxt, {
      comment: 'cur points back to nxt',
      text: (v) => ({ title: 'Point cur back to nxt', explanation: `${cur}.prev = ${nxt}: ${data(v[cur])} now points back to ${data(v[nxt])}. The pair is linked both ways in its new order.` }),
    }),
    branchOnNull(prev, [write('head', head, nxt)], [write('prevNext', `${prev}.next`, nxt)]),
  ],
};

const walk = {
  next: (node) => node.next,
  cond: (lang, p) => LANG[lang].notNull(p),
  advance: (lang, p) => LANG[lang].stmt(`${p} = ${LANG[lang].field(p, 'next')}`),
  end: 'null',
};

const cpp = {
  prelude(add) {
    add('#include <iostream>');
    add('#include <vector>');
    add('using namespace std;');
    add('');
    add('// One node of a doubly linked list: a value, a pointer to the previous node and a pointer to the next node');
    add('struct Node {');
    add('    int data;');
    add('    Node* prev;');
    add('    Node* next;');
    add('    Node(int value) : data(value), prev(nullptr), next(nullptr) {}');
    add('};');
  },
  helpers(add) {
    add('// Builds a doubly linked list from the values; head and tail receive its first and last node');
    add('void buildList(const vector<int>& values, Node*& head, Node*& tail) {');
    add('    head = nullptr;');
    add('    tail = nullptr;');
    add('    for (int value : values) {');
    add('        Node* node = new Node(value);');
    add('        if (head == nullptr) {');
    add('            head = node;');
    add('        } else {');
    add('            tail->next = node;');
    add('            node->prev = tail;');
    add('        }');
    add('        tail = node;');
    add('    }');
    add('}');
    add('');
    add('// Prints the list twice: from head following next, and from tail following prev');
    add('void printList(Node* head, Node* tail) {');
    add('    cout << "head to tail:";');
    add('    for (Node* cur = head; cur != nullptr; cur = cur->next) {');
    add('        cout << " " << cur->data;');
    add('    }');
    add('    cout << endl;');
    add('    cout << "tail to head:";');
    add('    for (Node* cur = tail; cur != nullptr; cur = cur->prev) {');
    add('        cout << " " << cur->data;');
    add('    }');
    add('    cout << endl;');
    add('}');
    add('');
    add('// Releases every node of the list');
    add('void freeList(Node* head) {');
    add('    while (head != nullptr) {');
    add('        Node* next = head->next;');
    add('        delete head;');
    add('        head = next;');
    add('    }');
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
    add('    """One node of a doubly linked list: a value and references to the previous and next nodes."""');
    add('');
    add('    def __init__(self, data):');
    add('        self.data = data');
    add('        self.prev = None');
    add('        self.next = None');
  },
  helpers(add) {
    add('def build_list(values):');
    add('    """Builds a doubly linked list from the values and returns its head and tail."""');
    add('    head = tail = None');
    add('    for value in values:');
    add('        node = Node(value)');
    add('        if head is None:');
    add('            head = node');
    add('        else:');
    add('            tail.next = node');
    add('            node.prev = tail');
    add('        tail = node');
    add('    return head, tail');
    add('');
    add('');
    add('def print_list(head, tail):');
    add('    """Prints the list twice: from head following next, and from tail following prev."""');
    add('    print("head to tail:", end="")');
    add('    cur = head');
    add('    while cur is not None:');
    add('        print(" " + str(cur.data), end="")');
    add('        cur = cur.next');
    add('    print()');
    add('    print("tail to head:", end="")');
    add('    cur = tail');
    add('    while cur is not None:');
    add('        print(" " + str(cur.data), end="")');
    add('        cur = cur.prev');
    add('    print()');
  },
  build(add, ind) {
    add(`${ind}head, tail = build_list(values)`, 'build');
  },
  printCall: 'print_list(head, tail)',
};

/* What printList prints for the list in the model (compared with the real programs' output). */
const print = (list, head, tail) => {
  const line = (label, nodes) => `${label}:${nodes.map((n) => ` ${n.data}`).join('')}`;
  return `${line('head to tail', list.chain(head))}\n${line('tail to head', list.backChain(tail))}`;
};

/* The list in explanations: null <- 10 <-> 20 <-> 30 -> null */
const printed = (values) => (values.length ? `null <- ${values.join(' <-> ')} -> null` : 'null (empty)');

const doubly = {
  ...listTypeById('doubly'),
  keepsTail: true,
  traversals: ['forward', 'backward'],
  walk,
  links,
  code: { cpp, python },
  print,
  printed,
  catalog: doublyCatalog,
};

export default doubly;
