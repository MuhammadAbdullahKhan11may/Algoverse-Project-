/*
 * The C++ and Python source of the heap, one entry per member, as rows [text, keys]. The operations
 * perform exactly these statements and name their keys. A max heap and a min heap are two classes
 * that differ in the comparisons.
 */
export const HEAD = {
  cpp: (kind) => [
    ['#include <iostream>'],
    ['#include <utility>'],
    ['#include <vector>'],
    ['using namespace std;'],
    [''],
    [`// In a ${kind.name} ${kind.rule}.`],
    [`class ${kind.type} {`],
    ['public:'],
    ['    static const int CAPACITY = 15;'],
  ],
  python: (kind) => [
    [`# In a ${kind.name} ${kind.rule}.`],
    [`class ${kind.type}:`],
    ['    CAPACITY = 15'],
    [''],
    ['    def __init__(self):'],
    ['        self.data = [0] * self.CAPACITY'],
    ['        self.size = 0  # only data[0 .. size - 1] is the heap'],
  ],
};

/* The end of the C++ class: the array and the index formulas. */
export const PRIVATE = [
  ['    int data[CAPACITY] = {};'],
  ['    int size = 0;  // only data[0 .. size - 1] is the heap'],
  [''],
  ['    static int parent(int i) { return (i - 1) / 2; }'],
  ['    static int left(int i) { return 2 * i + 1; }'],
  ['    static int right(int i) { return 2 * i + 2; }'],
];
export const INDEXES = [
  ['@staticmethod'], ['def parent(i):'], ['    return (i - 1) // 2'], [''],
  ['@staticmethod'], ['def left(i):'], ['    return 2 * i + 1'], [''],
  ['@staticmethod'], ['def right(i):'], ['    return 2 * i + 2'],
];

const recursive = (cpp, python, order) => ({
  cpp: [
    [`void ${cpp}(vector<int>& out, int i = 0) const {`],
    ['    if (i >= size) return;', 'trav.null'],
    ...order.map((part) => (part === 'visit' ? ['    out.push_back(data[i]);  // visit', 'trav.visit'] : [`    ${cpp}(out, ${part}(i));`, `trav.${part}`])),
    ['}'],
  ],
  python: [
    [`def ${python}(self, out, i=0):`],
    ['    if i >= self.size:', 'trav.null'],
    ['        return', 'trav.null'],
    ...order.map((part) => (part === 'visit' ? ['    out.append(self.data[i])  # visit', 'trav.visit'] : [`    self.${python}(out, self.${part}(i))`, `trav.${part}`])),
  ],
});

const endOf = (cpp, python, label, k) => ({
  // At the root: no loop. Elsewhere: every element.
  root: {
    cpp: [
      [`// Index of the ${label}, or -1`],
      [`int ${cpp}() const {`],
      ['    if (size == 0) return -1;', 'ext.empty'],
      [`    return 0;  // the root is the ${label}`, 'ext.root'],
      ['}'],
    ],
    python: [
      [`# Index of the ${label}, or -1`],
      [`def ${python}(self):`],
      ['    if self.size == 0:', 'ext.empty'],
      ['        return -1', 'ext.empty'],
      [`    return 0  # the root is the ${label}`, 'ext.root'],
    ],
  },
  scan: {
    cpp: [
      [`// Index of the ${label}, or -1`],
      [`int ${cpp}() const {`],
      ['    if (size == 0) return -1;', 'ext.empty'],
      ['    int best = 0;', 'ext.init'],
      ['    for (int i = 1; i < size; i++) {', 'ext.loop'],
      [`        if (data[i] ${k} data[best]) best = i;`, 'ext.compare'],
      ['    }'],
      ['    return best;', 'ext.done'],
      ['}'],
    ],
    python: [
      [`# Index of the ${label}, or -1`],
      [`def ${python}(self):`],
      ['    if self.size == 0:', 'ext.empty'],
      ['        return -1', 'ext.empty'],
      ['    best = 0', 'ext.init'],
      ['    for i in range(1, self.size):', 'ext.loop'],
      [`        if self.data[i] ${k} self.data[best]:`, 'ext.compare'],
      ['            best = i', 'ext.compare'],
      ['    return best', 'ext.done'],
    ],
  },
});

export function membersOf(kind) {
  const { op, opposite, more, most, extreme, label } = kind;
  const title = label.replace('H', 'h');
  const maximum = endOf('findMax', 'find_max', 'maximum', '>');
  const minimum = endOf('findMin', 'find_min', 'minimum', '<');
  return {
    build: {
      cpp: [
        ['// Bottom-up: from the last element with a child back to the root'],
        ['void build(const vector<int>& values) {'],
        ['    size = 0;', 'build.copy'],
        ['    for (int value : values) data[size++] = value;', 'build.copy'],
        ['    for (int i = size / 2 - 1; i >= 0; i--) siftDown(i);', 'build.loop'],
        ['}'],
      ],
      python: [
        ['# Bottom-up: from the last element with a child back to the root'],
        ['def build(self, values):'],
        ['    self.size = len(values)', 'build.copy'],
        ['    self.data[:self.size] = values', 'build.copy'],
        ['    for i in range(self.size // 2 - 1, -1, -1):', 'build.loop'],
        ['        self.sift_down(i)', 'build.loop'],
      ],
    },
    print: {
      cpp: [
        ['void print() const {'],
        [`    cout << "${title}:" << (size == 0 ? " (empty)" : "");`],
        ['    for (int i = 0; i < size; i++) cout << " " << data[i];'],
        ['    cout << "\\n";'],
        ['}'],
      ],
      python: [
        ['def print(self):'],
        [`    print("${title}:", *(self.data[:self.size] or ["(empty)"]))`],
      ],
    },
    siftUp: {
      cpp: [
        [`// Heapify Up: a ${more} child changes places with its parent`],
        ['void siftUp(int i) {'],
        ['    while (i > 0) {', 'up.loop'],
        ['        int p = parent(i);', 'up.parent'],
        [`        if (data[i] ${opposite} data[p]) break;`, 'up.loop'],
        ['        swap(data[i], data[p]);', 'up.swap'],
        ['        i = p;', 'up.move'],
        ['    }'],
        ['}'],
      ],
      python: [
        [`# Heapify Up: a ${more} child changes places with its parent`],
        ['def sift_up(self, i):'],
        ['    while i > 0:', 'up.loop'],
        ['        p = self.parent(i)', 'up.parent'],
        [`        if self.data[i] ${opposite} self.data[p]:`, 'up.loop'],
        ['            break', 'up.loop'],
        ['        self.data[i], self.data[p] = self.data[p], self.data[i]', 'up.swap'],
        ['        i = p', 'up.move'],
      ],
    },
    siftDown: {
      cpp: [
        [`// Heapify Down: the ${more} child changes places with its parent`],
        ['void siftDown(int i) {'],
        ['    while (left(i) < size) {', 'dn.loop'],
        ['        int child = left(i);', 'dn.left'],
        ['        int r = right(i);', 'dn.left'],
        [`        if (r < size && data[r] ${op} data[child]) child = r;`, 'dn.pick'],
        [`        if (data[child] ${opposite} data[i]) break;`, 'dn.stop'],
        ['        swap(data[i], data[child]);', 'dn.swap'],
        ['        i = child;', 'dn.move'],
        ['    }'],
        ['}'],
      ],
      python: [
        [`# Heapify Down: the ${more} child changes places with its parent`],
        ['def sift_down(self, i):'],
        ['    while self.left(i) < self.size:', 'dn.loop'],
        ['        child = self.left(i)', 'dn.left'],
        ['        r = self.right(i)', 'dn.left'],
        [`        if r < self.size and self.data[r] ${op} self.data[child]:`, 'dn.pick'],
        ['            child = r', 'dn.pick'],
        [`        if self.data[child] ${opposite} self.data[i]:`, 'dn.stop'],
        ['            break', 'dn.stop'],
        ['        self.data[i], self.data[child] = self.data[child], self.data[i]', 'dn.swap'],
        ['        i = child', 'dn.move'],
      ],
    },
    levelOrder: {
      cpp: [
        ['// The array already is the level order'],
        ['void levelOrder(vector<int>& out) const {'],
        ['    for (int i = 0; i < size; i++) {', 'lvl.loop'],
        ['        out.push_back(data[i]);  // visit', 'lvl.visit'],
        ['    }'],
        ['}'],
      ],
      python: [
        ['# The array already is the level order'],
        ['def level_order(self, out):'],
        ['    for i in range(self.size):', 'lvl.loop'],
        ['        out.append(self.data[i])  # visit', 'lvl.visit'],
      ],
    },
    inorder: recursive('inorder', 'inorder', ['left', 'visit', 'right']),
    preorder: recursive('preorder', 'preorder', ['visit', 'left', 'right']),
    postorder: recursive('postorder', 'postorder', ['left', 'right', 'visit']),
    find: {
      cpp: [
        ['// Linear search: the first index with the value, or -1'],
        ['int find(int value) const {'],
        ['    for (int i = 0; i < size; i++) {', 'find.loop'],
        ['        if (data[i] == value) return i;', 'find.equal'],
        ['    }'],
        ['    return -1;', 'find.absent'],
        ['}'],
      ],
      python: [
        ['# Linear search: the first index with the value, or -1'],
        ['def find(self, value):'],
        ['    for i in range(self.size):', 'find.loop'],
        ['        if self.data[i] == value:', 'find.equal'],
        ['            return i', 'find.equal'],
        ['    return -1', 'find.absent'],
      ],
    },
    findMax: kind.id === 'max' ? maximum.root : maximum.scan,
    findMin: kind.id === 'min' ? minimum.root : minimum.scan,
    at: {
      cpp: [['int at(int i) const { return data[i]; }']],
      python: [['def at(self, i):'], ['    return self.data[i]']],
    },
    insert: {
      cpp: [
        ['// Returns false if the heap is full'],
        ['bool insert(int value) {'],
        ['    if (size == CAPACITY) return false;', 'ins.full'],
        ['    data[size] = value;  // the next free index', 'ins.put'],
        ['    size++;', 'ins.size'],
        ['    siftUp(size - 1);', 'ins.up'],
        ['    return true;', 'ins.done'],
        ['}'],
      ],
      python: [
        ['# Returns False if the heap is full'],
        ['def insert(self, value):'],
        ['    if self.size == self.CAPACITY:', 'ins.full'],
        ['        return False', 'ins.full'],
        ['    self.data[self.size] = value  # the next free index', 'ins.put'],
        ['    self.size += 1', 'ins.size'],
        ['    self.sift_up(self.size - 1)', 'ins.up'],
        ['    return True', 'ins.done'],
      ],
    },
    extractRoot: {
      cpp: [
        [`// Removes the ${extreme}. Returns false if the heap is empty`],
        ['bool extractRoot(int& out) {'],
        ['    if (size == 0) return false;', 'rem.empty'],
        ['    out = data[0];', 'rem.save'],
        ['    data[0] = data[size - 1];  // the last element', 'rem.move'],
        ['    size--;', 'rem.size'],
        ['    siftDown(0);', 'rem.down'],
        ['    return true;', 'rem.done'],
        ['}'],
      ],
      python: [
        [`# Removes and returns the ${extreme}, or None if the heap is empty`],
        ['def extract_root(self):'],
        ['    if self.size == 0:', 'rem.empty'],
        ['        return None', 'rem.empty'],
        ['    out = self.data[0]', 'rem.save'],
        ['    self.data[0] = self.data[self.size - 1]  # the last element', 'rem.move'],
        ['    self.size -= 1', 'rem.size'],
        ['    self.sift_down(0)', 'rem.down'],
        ['    return out', 'rem.done'],
      ],
    },
    remove: {
      cpp: [
        ['// Removes the first element with the value. Returns false if there is none'],
        ['bool remove(int value) {'],
        ['    int i = find(value);', 'rem.find'],
        ['    if (i == -1) return false;', 'rem.absent'],
        ['    data[i] = data[size - 1];  // the last element', 'rem.move'],
        ['    size--;', 'rem.size'],
        ['    if (i == size) return true;  // it was the last one', 'rem.last'],
        [`    if (i > 0 && data[i] ${op} data[parent(i)]) siftUp(i);`, 'rem.up'],
        ['    else siftDown(i);', 'rem.down'],
        ['    return true;', 'rem.done'],
        ['}'],
      ],
      python: [
        ['# Removes the first element with the value. Returns False if there is none'],
        ['def remove(self, value):'],
        ['    i = self.find(value)', 'rem.find'],
        ['    if i == -1:', 'rem.absent'],
        ['        return False', 'rem.absent'],
        ['    self.data[i] = self.data[self.size - 1]  # the last element', 'rem.move'],
        ['    self.size -= 1', 'rem.size'],
        ['    if i == self.size:', 'rem.last'],
        ['        return True  # it was the last one', 'rem.last'],
        [`    if i > 0 and self.data[i] ${op} self.data[self.parent(i)]:`, 'rem.up'],
        ['        self.sift_up(i)', 'rem.up'],
        ['    else:', 'rem.down'],
        ['        self.sift_down(i)', 'rem.down'],
        ['    return True', 'rem.done'],
      ],
    },
    deleteLast: {
      cpp: [
        ['// Returns false if the heap is empty'],
        ['bool deleteLast(int& out) {'],
        ['    if (size == 0) return false;', 'rem.empty'],
        ['    out = data[size - 1];', 'rem.save'],
        ['    size--;  // every other element keeps its relatives', 'rem.size'],
        ['    return true;', 'rem.done'],
        ['}'],
      ],
      python: [
        ['# Returns the removed value, or None if the heap is empty'],
        ['def delete_last(self):'],
        ['    if self.size == 0:', 'rem.empty'],
        ['        return None', 'rem.empty'],
        ['    out = self.data[self.size - 1]', 'rem.save'],
        ['    self.size -= 1  # every other element keeps its relatives', 'rem.size'],
        ['    return out', 'rem.done'],
      ],
    },
    sort: {
      cpp: [
        [`// Heap Sort: the ${most} value goes behind the heap, again and again`],
        ['vector<int> sort() {'],
        ['    int n = size;', 'sort.init'],
        ['    while (size > 0) {', 'sort.loop'],
        ['        swap(data[0], data[size - 1]);', 'sort.swap'],
        ['        size--;', 'sort.size'],
        ['        siftDown(0);', 'sort.down'],
        ['    }'],
        ['    return vector<int>(data, data + n);', 'sort.done'],
        ['}'],
      ],
      python: [
        [`# Heap Sort: the ${most} value goes behind the heap, again and again`],
        ['def sort(self):'],
        ['    n = self.size', 'sort.init'],
        ['    while self.size > 0:', 'sort.loop'],
        ['        last = self.size - 1', 'sort.swap'],
        ['        self.data[0], self.data[last] = self.data[last], self.data[0]', 'sort.swap'],
        ['        self.size -= 1', 'sort.size'],
        ['        self.sift_down(0)', 'sort.down'],
        ['    return self.data[:n]', 'sort.done'],
      ],
    },
  };
}
