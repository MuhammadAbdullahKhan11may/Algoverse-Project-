/*
 * The circular queue: a fixed-size array whose last slot is followed by index 0, and its
 * adapter for the shared queue operations. The execution states run on this class, and the
 * adapter prints the same class as C++ and Python.
 *
 * Invariant (N = capacity):
 *   empty      front = rear = -1
 *   not empty  0 <= front, rear < N; rear names the last element; the elements are at
 *              front, front + 1, ... rear, every index taken % N
 *   size       (rear - front + N) % N + 1
 *   full       (rear + 1) % N == front, so all N slots can be used. An empty queue gives
 *              0 == -1, which is false, so empty and full are never confused, also for N = 1.
 */
export class CircularQueue {
  constructor(capacity) {
    this.capacity = capacity;
    this.arr = new Array(capacity).fill(null);
    this.front = -1;
    this.rear = -1;
  }

  isEmpty() { return this.front === -1; }

  isFull() { return (this.rear + 1) % this.capacity === this.front; }

  size() { return this.isEmpty() ? 0 : ((this.rear - this.front + this.capacity) % this.capacity) + 1; }

  peek() {
    if (this.isEmpty()) throw new Error('Queue Underflow');
    return this.arr[this.front];
  }

  peekRear() {
    if (this.isEmpty()) throw new Error('Queue Underflow');
    return this.arr[this.rear];
  }

  /* The two halves of enqueue, so ENQUEUE can show them as separate steps. */
  advanceRear() {
    if (this.isFull()) throw new Error('Queue Overflow');
    if (this.isEmpty()) {
      this.front = 0;
      this.rear = 0;
    } else {
      this.rear = (this.rear + 1) % this.capacity;
    }
    this.arr[this.rear] = null; // the value of an element that has left is not part of the queue
  }

  write(element) { this.arr[this.rear] = element; }

  enqueue(element) {
    this.advanceRear();
    this.write(element);
  }

  dequeue() {
    const element = this.peek();
    if (this.front === this.rear) {
      this.front = -1;
      this.rear = -1;
    } else {
      this.front = (this.front + 1) % this.capacity;
    }
    return element;
  }

  /* Indexes from FRONT to REAR. */
  path() { return Array.from({ length: this.size() }, (_, k) => (this.front + k) % this.capacity); }

  elements() { return this.path().map((i) => this.arr[i]); }

  /* What the diagram draws. Every slot outside FRONT..REAR can be used again. */
  snapshot() {
    const path = this.path();
    return {
      front: this.front,
      rear: this.rear,
      size: path.length,
      slots: this.arr.map((el, i) => (el && path.includes(i) ? { ...el } : null)),
      unusable: [],
    };
  }
}

const CPP = (capacity) => ({
  head: [
    ['#include <iostream>'],
    ['#include <stdexcept>'],
    ['#include <vector>'],
    ['using namespace std;'],
    [''],
    [`const int CAPACITY = ${capacity};`, 'capacity'],
    [''],
    ['struct CircularQueue {'],
  ],
  members: {
    basics: [
      ['int arr[CAPACITY];  // fixed-size storage'],
      ['int front = -1;     // index of the first element'],
      ['int rear = -1;      // index of the last element'],
      [''],
      ['bool isEmpty() const { return front == -1; }'],
      ['bool isFull() const {'],
      ['    return (rear + 1) % CAPACITY == front;'],
      ['}'],
      ['int size() const {'],
      ['    if (isEmpty()) return 0;'],
      ['    return (rear - front + CAPACITY) % CAPACITY + 1;'],
      ['}'],
    ],
    size: [], // always part of the class: the loops and the print count elements
    peek: [['int peek() const { return arr[front]; }']],
    peekRear: [['int peekRear() const { return arr[rear]; }']],
    enqueue: [
      ['void enqueue(int value) {'],
      ['    if (isFull()) {', 'enqCheck'],
      ['        throw overflow_error(', 'enqThrow'],
      ['            "Queue Overflow");', 'enqThrow'],
      ['    }'],
      ['    if (isEmpty()) {', 'enqEmpty'],
      ['        front = 0;  // the first element is at both ends', 'enqFirst'],
      ['        rear = 0;', 'enqFirst'],
      ['    } else {'],
      ['        rear = (rear + 1) % CAPACITY;', 'enqRear'],
      ['    }'],
      ['    arr[rear] = value;', 'enqWrite'],
      ['}'],
    ],
    dequeue: [
      ['int dequeue() {'],
      ['    if (isEmpty()) {', 'deqCheck'],
      ['        throw underflow_error(', 'deqThrow'],
      ['            "Queue Underflow");', 'deqThrow'],
      ['    }'],
      ['    int value = arr[front];', 'deqRead'],
      ['    if (front == rear) {', 'deqLast'],
      ['        front = -1;  // it was the only element: reset', 'deqReset'],
      ['        rear = -1;', 'deqReset'],
      ['    } else {'],
      ['        front = (front + 1) % CAPACITY;', 'deqFront'],
      ['    }'],
      ['    return value;', 'deqReturn'],
      ['}'],
    ],
    print: [
      ['void print() const {'],
      ['    cout << "Front to rear:";'],
      ['    if (isEmpty()) cout << " (empty)";'],
      ['    for (int k = 0; k < size(); k++) {'],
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
    ['class CircularQueue:'],
  ],
  members: {
    basics: [
      ['def __init__(self):'],
      ['    self.arr = [None] * CAPACITY  # fixed-size storage'],
      ['    self.front = -1  # index of the first element'],
      ['    self.rear = -1   # index of the last element'],
      [''],
      ['def is_empty(self):'],
      ['    return self.front == -1'],
      [''],
      ['def is_full(self):'],
      ['    return (self.rear + 1) % CAPACITY == self.front'],
      [''],
      ['def size(self):'],
      ['    if self.is_empty():'],
      ['        return 0'],
      ['    return (self.rear - self.front) % CAPACITY + 1'],
    ],
    size: [],
    peek: [['def peek(self):'], ['    return self.arr[self.front]']],
    peekRear: [['def peek_rear(self):'], ['    return self.arr[self.rear]']],
    enqueue: [
      ['def enqueue(self, value):'],
      ['    if self.is_full():', 'enqCheck'],
      ['        raise OverflowError(', 'enqThrow'],
      ['            "Queue Overflow")', 'enqThrow'],
      ['    if self.is_empty():', 'enqEmpty'],
      ['        self.front = 0  # the first element is at both ends', 'enqFirst'],
      ['        self.rear = 0', 'enqFirst'],
      ['    else:'],
      ['        self.rear = (self.rear + 1) % CAPACITY', 'enqRear'],
      ['    self.arr[self.rear] = value', 'enqWrite'],
    ],
    dequeue: [
      ['def dequeue(self):'],
      ['    if self.is_empty():', 'deqCheck'],
      ['        raise IndexError(', 'deqThrow'],
      ['            "Queue Underflow")', 'deqThrow'],
      ['    value = self.arr[self.front]', 'deqRead'],
      ['    if self.front == self.rear:', 'deqLast'],
      ['        self.front = -1  # it was the only element: reset', 'deqReset'],
      ['        self.rear = -1', 'deqReset'],
      ['    else:'],
      ['        self.front = (self.front + 1) % CAPACITY', 'deqFront'],
      ['    return value', 'deqReturn'],
    ],
    print: [
      ['def print(self):'],
      ['    if self.is_empty():'],
      ['        print('],
      ['            "Front to rear: (empty)")'],
      ['        return'],
      ['    values = ['],
      ['        self.arr[(self.front + k) % CAPACITY]'],
      ['        for k in range(self.size())'],
      ['    ]'],
      ['    print("Front to rear:", *values)'],
    ],
  },
  tail: [],
});

/*
 * The circular queue for the shared operations (the interface is described in shared/README.md).
 * In a full ring the index after REAR is FRONT, so no test on i alone can end the walk:
 * the loops count the elements they visited instead.
 */
export const CIRCULAR = {
  name: 'CircularQueue',
  ring: true,
  create: (capacity) => new CircularQueue(capacity),
  source: (lang, capacity) => (lang === 'cpp' ? CPP : PYTHON)(capacity),
  walk: {
    counter: true,
    inside: (q, i, visited) => visited < q.size(),
    next: (q, i) => (i + 1) % q.capacity,
    condition: (q, i, visited) => `${visited} < ${q.size()}`,
    wraps: (q, from) => (from === q.capacity - 1 ? `The next index is (${from} + 1) % ${q.capacity} = 0: the walk wraps around.` : null),
    cpp: { loop: 'visited < size()', next: 'i = (i + 1) % CAPACITY;' },
    python: { loop: 'visited < self.size()', next: 'i = (i + 1) % CAPACITY' },
  },
};
