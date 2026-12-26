/*
 * The deque (double-ended queue): elements enter and leave at both ends of a circular array.
 * The class, and its adapter for the shared queue operations. The execution states run on this
 * class, and the adapter prints the same class as C++ and Python.
 *
 * Invariant (N = capacity, count = number of elements):
 *   empty      count == 0 and front = rear = -1
 *   not empty  0 <= front, rear < N, and rear == (front + count - 1) % N; the elements are at
 *              front, front + 1, ... rear, every index taken % N
 *   full       count == N, so all N slots can be used
 * The first insertion, at either end, sets front = rear = 0.
 */
import { say, sayCode } from './wording.js';

export class Deque {
  constructor(capacity) {
    this.capacity = capacity;
    this.arr = new Array(capacity).fill(null);
    this.front = -1;
    this.rear = -1;
    this.count = 0;
  }

  isEmpty() { return this.count === 0; }

  isFull() { return this.count === this.capacity; }

  size() { return this.count; }

  peekFront() {
    if (this.isEmpty()) throw new Error('Deque Underflow');
    return this.arr[this.front];
  }

  peekRear() {
    if (this.isEmpty()) throw new Error('Deque Underflow');
    return this.arr[this.rear];
  }

  /* The two halves of an insertion, so the operation can show them as separate steps. */
  open(end) {
    if (this.isFull()) throw new Error('Deque Overflow');
    if (this.isEmpty()) {
      this.front = 0;
      this.rear = 0;
    } else if (end === 'front') {
      this.front = (this.front - 1 + this.capacity) % this.capacity;
    } else {
      this.rear = (this.rear + 1) % this.capacity;
    }
    this.count += 1;
    this.arr[this[end]] = null; // the value of an element that has left is not part of the deque
  }

  write(end, element) { this.arr[this[end]] = element; }

  insertFront(element) { this.open('front'); this.write('front', element); }

  insertRear(element) { this.open('rear'); this.write('rear', element); }

  deleteFront() {
    const element = this.peekFront();
    if (this.count === 1) {
      this.front = -1;
      this.rear = -1;
    } else {
      this.front = (this.front + 1) % this.capacity;
    }
    this.count -= 1;
    return element;
  }

  deleteRear() {
    const element = this.peekRear();
    if (this.count === 1) {
      this.front = -1;
      this.rear = -1;
    } else {
      this.rear = (this.rear - 1 + this.capacity) % this.capacity;
    }
    this.count -= 1;
    return element;
  }

  /* The names the shared operations use: they treat the deque as a queue, REAR in and FRONT out. */
  enqueue(element) { this.insertRear(element); }

  dequeue() { return this.deleteFront(); }

  peek() { return this.peekFront(); }

  /* Indexes from FRONT to REAR. */
  path() { return Array.from({ length: this.count }, (_, k) => (this.front + k) % this.capacity); }

  elements() { return this.path().map((i) => this.arr[i]); }

  /* What the diagram draws. Every slot outside FRONT..REAR can be used again. */
  snapshot() {
    const path = this.path();
    return {
      front: this.front,
      rear: this.rear,
      size: this.count,
      slots: this.arr.map((el, i) => (el && path.includes(i) ? { ...el } : null)),
      unusable: [],
      bothEnds: true,
    };
  }
}

/* How an index moves. Insertions move their end outwards, deletions move it inwards. */
const FORWARD = { cpp: (x) => `${x} = (${x} + 1) % CAPACITY;`, python: (x) => `self.${x} = (self.${x} + 1) % CAPACITY` };
const BACKWARD = { cpp: (x) => `${x} = (${x} - 1 + CAPACITY) % CAPACITY;`, python: (x) => `self.${x} = (self.${x} - 1 + CAPACITY) % CAPACITY` };
const NAMES = {
  insert: { cpp: { front: 'insertFront', rear: 'insertRear' }, python: { front: 'insert_front', rear: 'insert_rear' } },
  delete: { cpp: { front: 'deleteFront', rear: 'deleteRear' }, python: { front: 'delete_front', rear: 'delete_rear' } },
};
/* Line keys carry the operation and the end, because a program can hold several of these methods. */
export const keysOf = (kind, end) => (name) => `${kind}-${end}-${name}`;

function insertLines(lang, end) {
  const k = keysOf('insert', end);
  const name = NAMES.insert[lang][end];
  const move = (end === 'front' ? BACKWARD : FORWARD)[lang](end);
  return lang === 'cpp' ? [
    [`void ${name}(int value) {`],
    ['    if (isFull()) {', k('check')],
    ['        throw overflow_error(', k('throw')],
    ['            "Deque Overflow");', k('throw')],
    ['    }'],
    ['    if (isEmpty()) {', k('empty')],
    ['        front = 0;  // the first is at both ends', k('first')],
    ['        rear = 0;', k('first')],
    ['    } else {'],
    [`        ${move}`, k('move')],
    ['    }'],
    ['    count++;', [k('first'), k('move')]],
    [`    arr[${end}] = value;`, k('write')],
    ['}'],
  ] : [
    [`def ${name}(self, value):`],
    ['    if self.is_full():', k('check')],
    ['        raise OverflowError(', k('throw')],
    ['            "Deque Overflow")', k('throw')],
    ['    if self.is_empty():', k('empty')],
    ['        self.front = 0  # the first is at both ends', k('first')],
    ['        self.rear = 0', k('first')],
    ['    else:'],
    [`        ${move}`, k('move')],
    ['    self.count += 1', [k('first'), k('move')]],
    [`    self.arr[self.${end}] = value`, k('write')],
  ];
}

function deleteLines(lang, end) {
  const k = keysOf('delete', end);
  const name = NAMES.delete[lang][end];
  const move = (end === 'front' ? FORWARD : BACKWARD)[lang](end);
  return lang === 'cpp' ? [
    [`int ${name}() {`],
    ['    if (isEmpty()) {', k('check')],
    ['        throw underflow_error(', k('throw')],
    ['            "Deque Underflow");', k('throw')],
    ['    }'],
    [`    int value = arr[${end}];`, k('read')],
    ['    if (count == 1) {', k('last')],
    ['        front = -1;  // it was the only element: reset', k('reset')],
    ['        rear = -1;', k('reset')],
    ['    } else {'],
    [`        ${move}`, k('move')],
    ['    }'],
    ['    count--;', [k('reset'), k('move')]],
    ['    return value;', k('return')],
    ['}'],
  ] : [
    [`def ${name}(self):`],
    ['    if self.is_empty():', k('check')],
    ['        raise IndexError(', k('throw')],
    ['            "Deque Underflow")', k('throw')],
    [`    value = self.arr[self.${end}]`, k('read')],
    ['    if self.count == 1:', k('last')],
    ['        self.front = -1  # it was the only element: reset', k('reset')],
    ['        self.rear = -1', k('reset')],
    ['    else:'],
    [`        ${move}`, k('move')],
    ['    self.count -= 1', [k('reset'), k('move')]],
    ['    return value', k('return')],
  ];
}

/* Every program needs insertRear and deleteFront; the other two methods are added when an operation uses them. */
const ends = (lang) => ({
  enqueue: insertLines(lang, 'rear'),
  dequeue: deleteLines(lang, 'front'),
  insertFront: insertLines(lang, 'front'),
  deleteRear: deleteLines(lang, 'rear'),
  size: [], // always part of the class
});

const CPP = (capacity) => ({
  head: [
    ['#include <iostream>'],
    ['#include <stdexcept>'],
    ['#include <vector>'],
    ['using namespace std;'],
    [''],
    [`const int CAPACITY = ${capacity};`, 'capacity'],
    [''],
    ['struct Deque {'],
  ],
  members: {
    ...ends('cpp'),
    basics: [
      ['int arr[CAPACITY];  // used as a ring'],
      ['int front = -1;     // index of the first element'],
      ['int rear = -1;      // index of the last element'],
      ['int count = 0;      // number of elements'],
      [''],
      ['bool isEmpty() const { return count == 0; }'],
      ['bool isFull() const { return count == CAPACITY; }'],
      ['int size() const { return count; }'],
    ],
    peek: [['int peekFront() const { return arr[front]; }']],
    peekRear: [['int peekRear() const { return arr[rear]; }']],
    print: [
      ['void print() const {'],
      ['    cout << "Front to rear:";'],
      ['    if (isEmpty()) cout << " (empty)";'],
      ['    for (int k = 0; k < count; k++) {'],
      ['        cout << " " << arr[(front + k) % CAPACITY];'],
      ['    }'],
      ['    cout << endl;'],
      ['}'],
    ],
  },
  tail: [['};']],
});

const PYTHON = (capacity) => ({
  head: [
    [`CAPACITY = ${capacity}`, 'capacity'],
    [''],
    [''],
    ['class Deque:'],
  ],
  members: {
    ...ends('python'),
    basics: [
      ['def __init__(self):'],
      ['    self.arr = [None] * CAPACITY  # used as a ring'],
      ['    self.front = -1  # index of the first element'],
      ['    self.rear = -1   # index of the last element'],
      ['    self.count = 0   # number of elements'],
      [''],
      ['def is_empty(self):'],
      ['    return self.count == 0'],
      [''],
      ['def is_full(self):'],
      ['    return self.count == CAPACITY'],
      [''],
      ['def size(self):'],
      ['    return self.count'],
    ],
    peek: [['def peek_front(self):'], ['    return self.arr[self.front]']],
    peekRear: [['def peek_rear(self):'], ['    return self.arr[self.rear]']],
    print: [
      ['def print(self):'],
      ['    if self.is_empty():'],
      ['        print('],
      ['            "Front to rear: (empty)")'],
      ['        return'],
      ['    values = ['],
      ['        self.arr[(self.front + k) % CAPACITY]'],
      ['        for k in range(self.count)'],
      ['    ]'],
      ['    print("Front to rear:", *values)'],
    ],
  },
  tail: [],
});

/* The deque for the shared operations (the interface is described in shared/README.md). */
export const DEQUE = {
  name: 'Deque',
  ring: true,
  create: (capacity) => new Deque(capacity),
  source: (lang, capacity) => (lang === 'cpp' ? CPP : PYTHON)(capacity),
  say,
  sayCode,
  words: {
    readOrder: 'They are read from FRONT to REAR, and none is removed.',
    first: () => 'The element at FRONT is read first.',
    next: 'the next element in the direction of REAR',
    readDone: 'from FRONT to REAR',
    front: 'the element at FRONT',
  },
  walk: {
    counter: true, // in a full ring the index after REAR is FRONT, so the loop counts elements
    inside: (q, i, visited) => visited < q.size(),
    next: (q, i) => (i + 1) % q.capacity,
    condition: (q, i, visited) => `${visited} < ${q.size()}`,
    wraps: (q, from) => (from === q.capacity - 1 ? `The next index is (${from} + 1) % ${q.capacity} = 0: the walk wraps around.` : null),
    cpp: { loop: 'visited < size()', next: 'i = (i + 1) % CAPACITY;' },
    python: { loop: 'visited < self.size()', next: 'i = (i + 1) % CAPACITY' },
  },
};
