/*
 * Singly Linked List adapter (Linked List Phase 1).
 *
 * Everything that is specific to a singly linked list lives here; the operations in
 * ../shared/operations are written once and read these parts:
 *
 *   walk     how a pointer moves and where a walk ends (follow next, stop at null)
 *   links    the pointer writes of each link procedure (one next field per node)
 *   code     the node definition and the build / print / free helpers, in C++ and Python
 *
 * A Doubly / Circular list provides the same parts with its own writes and helpers.
 */
import { listTypeById } from '../shared/config/listTypes.js';
import { LANG } from '../shared/code/program.js';
import { branchOnNull, write } from '../shared/execution/links.js';

const links = {
  /* node.next = head; head = node */
  linkFront: ({ node, head }) => [write('newNext', `${node}.next`, head), write('head', head, node)],
  /* node.next = prev.next; prev.next = node */
  linkAfter: ({ prev, node }) => [write('newNext', `${node}.next`, `${prev}.next`), write('prevNext', `${prev}.next`, node)],
  /* tail.next = node */
  linkTail: ({ tail, node }) => [write('tailNext', `${tail}.next`, node)],
  /* head = head.next */
  unlinkFront: ({ head }) => [write('head', head, `${head}.next`)],
  /* prev.next = target.next */
  unlinkAfter: ({ prev, target }) => [write('prevNext', `${prev}.next`, `${target}.next`)],
  /* node.next = null */
  terminate: ({ node }) => [write('next', `${node}.next`, 'null')],
  /* prev -> cur -> nxt -> rest   becomes   prev -> nxt -> cur -> rest */
  swapAdjacent: ({ prev, cur, nxt, head }) => [
    write('curNext', `${cur}.next`, `${nxt}.next`),
    write('nxtNext', `${nxt}.next`, cur),
    branchOnNull(prev, [write('head', head, nxt)], [write('prevNext', `${prev}.next`, nxt)]),
  ],
};

const walk = {
  /* The node a forward walk moves to. */
  next: (node) => node.next,
  /* `cur != nullptr` / `cur is not None`: the walk continues while this holds. */
  cond: (lang, p) => LANG[lang].notNull(p),
  /* `cur = cur->next` */
  advance: (lang, p) => LANG[lang].stmt(`${p} = ${LANG[lang].field(p, 'next')}`),
  end: 'null',
};

const cpp = {
  prelude(add) {
    add('#include <iostream>');
    add('#include <vector>');
    add('using namespace std;');
    add('');
    add('// One node of a singly linked list: a value and a pointer to the next node');
    add('struct Node {');
    add('    int data;');
    add('    Node* next;');
    add('    Node(int value) : data(value), next(nullptr) {}');
    add('};');
  },
  helpers(add) {
    add('// Builds a singly linked list from the values and returns its head');
    add('Node* buildList(const vector<int>& values) {');
    add('    Node* head = nullptr;');
    add('    Node* tail = nullptr;');
    add('    for (int value : values) {');
    add('        Node* node = new Node(value);');
    add('        if (head == nullptr) {');
    add('            head = node;');
    add('        } else {');
    add('            tail->next = node;');
    add('        }');
    add('        tail = node;');
    add('    }');
    add('    return head;');
    add('}');
    add('');
    add('// Prints the list as 10 -> 20 -> 30 -> null');
    add('void printList(Node* head) {');
    add('    for (Node* cur = head; cur != nullptr; cur = cur->next) {');
    add('        cout << cur->data << " -> ";');
    add('    }');
    add('    cout << "null" << endl;');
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
};

const python = {
  prelude(add) {
    add('class Node:');
    add('    """One node of a singly linked list: a value and a reference to the next node."""');
    add('');
    add('    def __init__(self, data):');
    add('        self.data = data');
    add('        self.next = None');
  },
  helpers(add) {
    add('def build_list(values):');
    add('    """Builds a singly linked list from the values and returns its head."""');
    add('    head = tail = None');
    add('    for value in values:');
    add('        node = Node(value)');
    add('        if head is None:');
    add('            head = node');
    add('        else:');
    add('            tail.next = node');
    add('        tail = node');
    add('    return head');
    add('');
    add('');
    add('def print_list(head):');
    add('    """Prints the list as 10 -> 20 -> 30 -> null."""');
    add('    cur = head');
    add('    while cur is not None:');
    add('        print(cur.data, end=" -> ")');
    add('        cur = cur.next');
    add('    print("null")');
  },
};

const singly = {
  ...listTypeById('singly'),
  traversals: ['forward'],
  walk,
  links,
  code: { cpp, python },
};

export default singly;
