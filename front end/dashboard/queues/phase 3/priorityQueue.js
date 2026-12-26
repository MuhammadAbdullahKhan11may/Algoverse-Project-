/*
 * The priority queue: an array kept in processing order, and its adapter for the shared queue
 * code. The execution states run on this class, and the adapter prints it as C++ and Python.
 *
 * Convention: a smaller priority number is a higher priority. 1 is served first, 10 last.
 * Equal priorities are served in insertion order, so the queue is stable.
 *
 * Invariant (N = capacity):
 *   empty      front = rear = -1
 *   not empty  front = 0; rear = number of elements - 1 <= N - 1; the elements are at 0..rear
 *   order      priorities never decrease from 0 to rear, and among equal priorities the
 *              insertion order increases
 * `append` is the exception: it stores elements as they arrive, so the sorts have work to do.
 */
export const MIN_PRIORITY = 1;
export const MAX_PRIORITY = 10;

export class PriorityQueue {
  constructor(capacity) {
    this.capacity = capacity;
    this.arr = new Array(capacity).fill(null);
    this.front = -1;
    this.rear = -1;
    this.insertions = 0; // elements inserted so far; the next one gets this number + 1
  }

  isEmpty() { return this.rear === -1; }

  isFull() { return this.rear === this.capacity - 1; }

  size() { return this.rear + 1; }

  peek() {
    if (this.isEmpty()) throw new Error('Queue Underflow');
    return this.arr[0];
  }

  /* The parts of enqueue and dequeue, so each can be shown as a step of its own. */
  create(element) { return { ...element, insertionOrder: ++this.insertions }; }

  extend() {
    if (this.isFull()) throw new Error('Queue Overflow');
    this.rear += 1;
    this.front = 0;
    this.arr[this.rear] = null;
  }

  /* arr[to] = arr[from]. The old copy is dropped here, so every element is drawn exactly once. */
  shift(from, to) {
    this.arr[to] = this.arr[from];
    this.arr[from] = null;
  }

  shrink() {
    this.rear -= 1;
    if (this.rear === -1) this.front = -1;
  }

  enqueue(element) {
    if (this.isFull()) throw new Error('Queue Overflow');
    const added = this.create(element);
    this.extend();
    let i = this.rear;
    while (i > 0 && this.arr[i - 1].priority > added.priority) {
      this.shift(i - 1, i);
      i -= 1;
    }
    this.arr[i] = added;
  }

  dequeue() {
    const first = this.peek();
    this.arr[0] = null;
    for (let i = 1; i <= this.rear; i++) this.shift(i, i - 1);
    this.shrink();
    return first;
  }

  append(element) {
    if (this.isFull()) throw new Error('Queue Overflow');
    const added = this.create(element);
    this.extend();
    this.arr[this.rear] = added;
  }

  elements() { return this.arr.slice(0, this.rear + 1); }

  /* What the diagram draws. `best` is the element to be served next according to its priority. */
  snapshot() {
    const best = this.elements().filter(Boolean)
      .reduce((a, b) => (!a || b.priority < a.priority || (b.priority === a.priority && b.insertionOrder < a.insertionOrder) ? b : a), null);
    return {
      front: this.front,
      rear: this.rear,
      size: this.size(),
      slots: this.arr.map((el, i) => (el && i <= this.rear ? { ...el } : null)),
      unusable: [],
      priorities: true,
      best: best?.id ?? null,
    };
  }
}

const CPP = (capacity) => ({
  head: [
    ['#include <iostream>'],
    ['#include <stdexcept>'],
    ['#include <utility>'],
    ['#include <vector>'],
    ['using namespace std;'],
    [''],
    [`const int CAPACITY = ${capacity};`, 'capacity'],
    [''],
    ['struct Element {'],
    ['    int value;'],
    [`    int priority;        // ${MIN_PRIORITY} is served first, ${MAX_PRIORITY} last`],
    ['    int insertionOrder;  // decides between equal priorities'],
    ['};'],
    [''],
    ['ostream& operator<<(ostream& out, const Element& e) {'],
    ['    return out << e.value << "(p" << e.priority'],
    ['               << ",#" << e.insertionOrder << ")";'],
    ['}'],
    [''],
    ['struct PriorityQueue {'],
  ],
  members: {
    basics: [
      ['Element arr[CAPACITY] = {};  // kept in processing order'],
      ['int front = -1;      // 0 while there are elements'],
      ['int rear = -1;       // index of the last element'],
      ['int insertions = 0;  // elements inserted so far'],
      [''],
      ['bool isEmpty() const { return rear == -1; }'],
      ['bool isFull() const { return rear == CAPACITY - 1; }'],
    ],
    append: [
      ['// Stores an element as it arrives, without ordering'],
      ['void append(int value, int priority) {'],
      ['    if (isFull()) throw overflow_error("Queue Overflow");'],
      ['    front = 0;'],
      ['    arr[++rear] = {value, priority, ++insertions};'],
      ['}'],
    ],
    enqueue: [
      ['void enqueue(int value, int priority) {'],
      ['    if (isFull()) {', 'enqCheck'],
      ['        throw overflow_error(', 'enqThrow'],
      ['            "Queue Overflow");', 'enqThrow'],
      ['    }'],
      ['    Element e = {value, priority, ++insertions};', 'enqCreate'],
      ['    front = 0;', 'enqExtend'],
      ['    rear++;', 'enqExtend'],
      ['    int i = rear;', 'enqExtend'],
      ['    while (i > 0 && arr[i - 1].priority > priority) {', 'enqCompare'],
      ['        arr[i] = arr[i - 1];', 'enqShift'],
      ['        i--;', 'enqShift'],
      ['    }'],
      ['    arr[i] = e;', 'enqPlace'],
      ['}'],
    ],
    dequeue: [
      ['Element dequeue() {'],
      ['    if (isEmpty()) {', 'deqCheck'],
      ['        throw underflow_error(', 'deqThrow'],
      ['            "Queue Underflow");', 'deqThrow'],
      ['    }'],
      ['    Element first = arr[0];', 'deqTake'],
      ['    for (int i = 1; i <= rear; i++) {', 'deqLoop'],
      ['        arr[i - 1] = arr[i];', 'deqShift'],
      ['    }'],
      ['    rear--;', 'deqShrink'],
      ['    if (rear == -1) front = -1;', 'deqShrink'],
      ['    return first;', 'deqReturn'],
      ['}'],
    ],
    print: [
      ['void print() const {'],
      ['    cout << "Front to rear:";'],
      ['    if (isEmpty()) cout << " (empty)";'],
      ['    for (int i = 0; i <= rear; i++) cout << " " << arr[i];'],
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
    ['class Element:'],
    ['    def __init__(self, value, priority, insertion_order):'],
    ['        self.value = value'],
    [`        self.priority = priority  # ${MIN_PRIORITY} is served first, ${MAX_PRIORITY} last`],
    ['        # decides between equal priorities'],
    ['        self.insertion_order = insertion_order'],
    [''],
    ['    def __str__(self):'],
    ['        p = f"p{self.priority}"'],
    ['        n = f"#{self.insertion_order}"'],
    ['        return f"{self.value}({p},{n})"'],
    [''],
    [''],
    ['class PriorityQueue:'],
  ],
  members: {
    basics: [
      ['def __init__(self):'],
      ['    self.arr = [None] * CAPACITY  # kept in processing order'],
      ['    self.front = -1  # 0 while there are elements'],
      ['    self.rear = -1   # index of the last element'],
      ['    self.insertions = 0  # elements inserted so far'],
      [''],
      ['def is_empty(self):'],
      ['    return self.rear == -1'],
      [''],
      ['def is_full(self):'],
      ['    return self.rear == CAPACITY - 1'],
    ],
    append: [
      ['# Stores an element as it arrives, without ordering'],
      ['def append(self, value, priority):'],
      ['    if self.is_full():'],
      ['        raise OverflowError("Queue Overflow")'],
      ['    self.insertions += 1'],
      ['    self.front = 0'],
      ['    self.rear += 1'],
      ['    self.arr[self.rear] = Element('],
      ['        value, priority, self.insertions)'],
    ],
    enqueue: [
      ['def enqueue(self, value, priority):'],
      ['    if self.is_full():', 'enqCheck'],
      ['        raise OverflowError(', 'enqThrow'],
      ['            "Queue Overflow")', 'enqThrow'],
      ['    self.insertions += 1', 'enqCreate'],
      ['    e = Element(value, priority, self.insertions)', 'enqCreate'],
      ['    self.front = 0', 'enqExtend'],
      ['    self.rear += 1', 'enqExtend'],
      ['    i = self.rear', 'enqExtend'],
      ['    while i > 0 and self.arr[i - 1].priority > priority:', 'enqCompare'],
      ['        self.arr[i] = self.arr[i - 1]', 'enqShift'],
      ['        i -= 1', 'enqShift'],
      ['    self.arr[i] = e', 'enqPlace'],
    ],
    dequeue: [
      ['def dequeue(self):'],
      ['    if self.is_empty():', 'deqCheck'],
      ['        raise IndexError(', 'deqThrow'],
      ['            "Queue Underflow")', 'deqThrow'],
      ['    first = self.arr[0]', 'deqTake'],
      ['    for i in range(1, self.rear + 1):', 'deqLoop'],
      ['        self.arr[i - 1] = self.arr[i]', 'deqShift'],
      ['    self.rear -= 1', 'deqShrink'],
      ['    if self.rear == -1:', 'deqShrink'],
      ['        self.front = -1', 'deqShrink'],
      ['    return first', 'deqReturn'],
    ],
    print: [
      ['def print(self):'],
      ['    if self.is_empty():'],
      ['        print('],
      ['            "Front to rear: (empty)")'],
      ['        return'],
      ['    print("Front to rear:", *self.arr[:self.rear + 1])'],
    ],
  },
  tail: [],
});

/* The main program's queue. The sorts append the elements as they arrive instead of ordering them. */
const setupLines = (lang, { values, priorities, arrival }, valueLines) => {
  const add = arrival ? 'append' : 'enqueue';
  const lists = [...valueLines(lang, values), ...valueLines(lang, priorities, 'priorities')];
  return lang === 'cpp'
    ? [...lists, ['PriorityQueue q;', 'build'], ['for (size_t i = 0; i < values.size(); i++) {', 'build'], [`    q.${add}(values[i], priorities[i]);`, 'build'], ['}', 'build']]
    : [...lists, ['q = PriorityQueue()', 'build'], ['for value, priority in zip(values, priorities):', 'build'], [`    q.${add}(value, priority)`, 'build']];
};

/* Why this element is the first one served. */
function whyFirst(q) {
  const first = q.peek();
  const ties = q.elements().filter((el) => el.priority === first.priority).length;
  return `It is processed first because no element has a smaller priority number than ${first.priority}${ties > 1 ? `, and of the ${ties} elements with priority ${first.priority} it was inserted first (#${first.insertionOrder})` : ''}.`;
}

export const RULE = `A smaller number is a higher priority: ${MIN_PRIORITY} is served first, ${MAX_PRIORITY} last. Equal priorities are served in insertion order.`;
export const rankFacts = (el) => [{ label: 'Priority', value: el.priority }, { label: 'Insertion order', value: `#${el.insertionOrder}` }];

export const PRIORITY = {
  name: 'PriorityQueue',
  create: (capacity) => new PriorityQueue(capacity),
  source: (lang, capacity) => (lang === 'cpp' ? CPP : PYTHON)(capacity),
  setupLines,
  walk: {
    inside: (q, i) => i <= q.rear,
    next: (q, i) => i + 1,
    condition: (q, i) => `${i} <= ${q.rear}`,
    cpp: { loop: 'i <= rear', next: 'i++;' },
    python: { loop: 'i <= self.rear', next: 'i += 1' },
  },
  words: {
    readOrder: `They are read in processing order, and none is removed. ${RULE}`,
    first: whyFirst,
    next: 'the next element in processing order',
    readDone: 'in processing order, highest priority first',
    front: 'the element that would be served first',
    show: (el) => `${el.value}(p${el.priority},#${el.insertionOrder})`,
    facts: rankFacts,
    valueField: '.value',
  },
};

/* run.step, plus the open slot if one element is out of the array at the moment. */
export const stepper = (run) => (fields) => {
  const gap = run.q.elements().indexOf(null);
  return run.step(gap < 0 ? fields : { ...fields, pending: true, gap });
};
