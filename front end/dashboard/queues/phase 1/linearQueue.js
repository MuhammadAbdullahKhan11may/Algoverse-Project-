/*
 * The linear queue: a fixed-size array with two indexes that only move forward, and its
 * adapter for the shared queue operations. The execution states run on this class, and the
 * adapter prints the same class as C++ and Python.
 *
 *   empty: front = rear = -1     first enqueue: front = rear = 0     full: rear = capacity - 1
 *
 * Not circular: when rear is in the last slot, enqueue overflows even if slots before front
 * are free. Only removing the last element makes them usable again, by resetting both to -1.
 */
export class LinearQueue {
  constructor(capacity) {
    this.capacity = capacity;
    this.arr = new Array(capacity).fill(null);
    this.front = -1;
    this.rear = -1;
  }

  isEmpty() { return this.front === -1; }

  isFull() { return this.rear === this.capacity - 1; }

  size() { return this.isEmpty() ? 0 : this.rear - this.front + 1; }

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
      this.rear += 1;
    }
    this.arr[this.rear] = null; // a value from before a reset is not part of the queue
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
      this.front += 1;
    }
    return element;
  }

  /* Elements from FRONT to REAR. */
  elements() { return this.isEmpty() ? [] : this.arr.slice(this.front, this.rear + 1); }

  /* What the diagram draws. Slots before front are used up: a linear queue never goes back to them. */
  snapshot() {
    const inside = (i) => !this.isEmpty() && i >= this.front && i <= this.rear;
    return {
      front: this.front,
      rear: this.rear,
      size: this.size(),
      slots: this.arr.map((el, i) => (inside(i) && el ? { ...el } : null)),
      unusable: this.isEmpty() ? [] : Array.from({ length: this.front }, (_, i) => i),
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
    ['struct LinearQueue {'],
  ],
  members: {
    basics: [
      ['int arr[CAPACITY];  // fixed-size storage'],
      ['int front = -1;     // index of the first element'],
      ['int rear = -1;      // index of the last element'],
      [''],
      ['bool isEmpty() const { return front == -1; }'],
      ['bool isFull() const { return rear == CAPACITY - 1; }'],
    ],
    size: [
      ['int size() const {'],
      ['    return isEmpty() ? 0 : rear - front + 1;'],
      ['}'],
    ],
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
      ['        rear++;  // the next slot', 'enqRear'],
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
      ['        front++;  // the next element is first now', 'deqFront'],
      ['    }'],
      ['    return value;', 'deqReturn'],
      ['}'],
    ],
    print: [
      ['void print() const {'],
      ['    cout << "Front to rear:";'],
      ['    if (isEmpty()) {'],
      ['        cout << " (empty)" << endl;'],
      ['        return;'],
      ['    }'],
      ['    for (int i = front; i <= rear; i++) cout << " " << arr[i];'],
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
    ['class LinearQueue:'],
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
      ['    return self.rear == CAPACITY - 1'],
    ],
    size: [
      ['def size(self):'],
      ['    return 0 if self.is_empty() else self.rear - self.front + 1'],
    ],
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
      ['        self.rear += 1  # the next slot', 'enqRear'],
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
      ['        self.front += 1  # the next element is first now', 'deqFront'],
      ['    return value', 'deqReturn'],
    ],
    print: [
      ['def print(self):'],
      ['    if self.is_empty():'],
      ['        print('],
      ['            "Front to rear: (empty)")'],
      ['        return'],
      ['    values = self.arr[self.front:self.rear + 1]'],
      ['    print("Front to rear:", *values)'],
    ],
  },
  tail: [],
});

/* The linear queue for the shared operations (the interface is described in shared/README.md). */
export const LINEAR = {
  name: 'LinearQueue',
  create: (capacity) => new LinearQueue(capacity),
  source: (lang, capacity) => (lang === 'cpp' ? CPP : PYTHON)(capacity),
  walk: {
    inside: (q, i) => i <= q.rear,
    next: (q, i) => i + 1,
    condition: (q, i) => `${i} <= ${q.rear}`,
    cpp: { loop: 'i <= rear', next: 'i++;  // one slot towards REAR' },
    python: { loop: 'i <= self.rear', next: 'i += 1  # one slot towards REAR' },
  },
};
