/*
 * Builds the complete C++ and Python programs shown in the Learning Panel. Every program
 * holds the ArrayStack class, the operation's function (if it needs one) and a main with
 * the user's values. Lines carry keys; execution states refer to keys only, so C++ and
 * Python never share line numbers. The result ({ lines, map, text }) is what the shared
 * CodeViewer reads.
 */
import { writer } from '../../../linklist/shared/code/program.js';

const PER_LINE = 10;

function valueLines(lang, values) {
  const head = lang === 'cpp' ? '    vector<int> values = {' : 'values = [';
  const close = lang === 'cpp' ? '};' : ']';
  const groups = [];
  for (let i = 0; i < values.length; i += PER_LINE) groups.push(values.slice(i, i + PER_LINE).join(', '));
  if (!groups.length) groups.push('');
  return groups.map((g, i) => `${i ? ' '.repeat(head.length) : head}${g}${i === groups.length - 1 ? close : ','}`);
}

const CPP_CLASS = (capacity, traverse) => [
  ['#include <iostream>'],
  ['#include <stdexcept>'],
  ['#include <vector>'],
  ['using namespace std;'],
  [''],
  [`const int CAPACITY = ${capacity};`, 'capacity'],
  [''],
  ['struct ArrayStack {'],
  ['    int arr[CAPACITY];  // fixed-size storage'],
  ['    int top = -1;       // index of the top element, -1 = empty'],
  [''],
  ['    bool isEmpty() const { return top == -1; }'],
  ['    bool isFull() const { return top == CAPACITY - 1; }'],
  ['    int size() const { return top + 1; }'],
  ['    int peek() const { return arr[top]; }'],
  [''],
  ['    void push(int value) {'],
  ['        if (isFull()) {', 'pushCheck'],
  ['            throw overflow_error(', 'pushThrow'],
  ['                "Stack Overflow");', 'pushThrow'],
  ['        }'],
  ['        top++;  // move top to the next free slot', 'pushTop'],
  ['        arr[top] = value;  // store the value there', 'pushWrite'],
  ['    }'],
  [''],
  ['    int pop() {'],
  ['        if (isEmpty()) {', 'popCheck'],
  ['            throw underflow_error(', 'popThrow'],
  ['                "Stack Underflow");', 'popThrow'],
  ['        }'],
  ['        int value = arr[top];  // remember the top value', 'popRead'],
  ['        top--;  // the slot below is the new top', 'popTop'],
  ['        return value;', 'popReturn'],
  ['    }'],
  [''],
  ...(traverse ? [
    ['    // Reads every element from top to bottom without removing any'],
    ['    void traverse() const {'],
    ['        int i = top;', 'init'],
    ['        while (i >= 0) {', 'loop'],
    ['            cout << arr[i] << " ";', 'visit'],
    ['            i--;  // one slot down', 'move'],
    ['        }'],
    ['        cout << endl;', 'done'],
    ['    }'],
  ] : [
    ['    void print() const {'],
    ['        cout << "Top to bottom:";'],
    ['        if (isEmpty()) cout << " (empty)";'],
    ['        for (int i = top; i >= 0; i--) cout << " " << arr[i];'],
    ['        cout << endl;'],
    ['    }'],
  ]),
  ['};'],
];

const PYTHON_CLASS = (capacity, traverse) => [
  [`CAPACITY = ${capacity}`, 'capacity'],
  [''],
  [''],
  ['class ArrayStack:'],
  ['    def __init__(self):'],
  ['        self.arr = [None] * CAPACITY  # fixed-size storage'],
  ['        self.top = -1  # index of the top element, -1 = empty'],
  [''],
  ['    def is_empty(self):'],
  ['        return self.top == -1'],
  [''],
  ['    def is_full(self):'],
  ['        return self.top == CAPACITY - 1'],
  [''],
  ['    def size(self):'],
  ['        return self.top + 1'],
  [''],
  ['    def peek(self):'],
  ['        return self.arr[self.top]'],
  [''],
  ['    def push(self, value):'],
  ['        if self.is_full():', 'pushCheck'],
  ['            raise OverflowError(', 'pushThrow'],
  ['                "Stack Overflow")', 'pushThrow'],
  ['        self.top += 1  # move top to the next free slot', 'pushTop'],
  ['        self.arr[self.top] = value  # store the value there', 'pushWrite'],
  [''],
  ['    def pop(self):'],
  ['        if self.is_empty():', 'popCheck'],
  ['            raise IndexError(', 'popThrow'],
  ['                "Stack Underflow")', 'popThrow'],
  ['        value = self.arr[self.top]  # remember the top value', 'popRead'],
  ['        self.top -= 1  # the slot below is the new top', 'popTop'],
  ['        return value', 'popReturn'],
  [''],
  ...(traverse ? [
    ['    # Reads every element from top to bottom without removing any'],
    ['    def traverse(self):'],
    ['        i = self.top', 'init'],
    ['        while i >= 0:', 'loop'],
    ['            print(self.arr[i], end=" ")', 'visit'],
    ['            i -= 1  # one slot down', 'move'],
    ['        print()', 'done'],
  ] : [
    ['    def print(self):'],
    ['        values = [str(self.arr[i]) for i in range(self.top, -1, -1)]'],
    ['        print("Top to bottom:", " ".join(values) or "(empty)")'],
  ]),
];

/*
 * code  { cpp: { functions, main }, python: { functions, main } }: lines as [text, keys].
 *       main lines are written without indentation; C++ adds its own.
 * struct { name, cpp, python }: the stack type and its class lines; ArrayStack unless Phase 2 passes its own.
 */
export function buildStackProgram(lang, { values, capacity, traverse = false, code, struct }) {
  const { lines, map, add } = writer();
  const cpp = lang === 'cpp';
  const { functions = [], main } = code[lang];
  const emit = (rows, indent = '') => rows.forEach(([text, keys]) => add(text && indent + text, keys));
  const gap = () => { add(''); if (!cpp) add(''); };

  const name = struct?.name ?? 'ArrayStack';
  emit(struct ? struct[lang] : (cpp ? CPP_CLASS : PYTHON_CLASS)(capacity, traverse));
  gap();
  if (functions.length) { emit(functions); gap(); }
  if (cpp) add('int main() {');
  valueLines(lang, values).forEach((line) => add(line, 'values'));
  if (cpp) {
    emit([[`${name} s;`, 'build'], ['for (int v : values) s.push(v);', 'build']], '    ');
    emit(main, '    ');
    add('    return 0;');
    add('}');
  } else {
    emit([[`s = ${name}()`, 'build'], ['for v in values:', 'build'], ['    s.push(v)', 'build']]);
    emit(main);
  }
  return { lines, map, text: lines.join('\n') };
}
