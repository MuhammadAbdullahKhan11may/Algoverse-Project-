/*
 * Complete C++ and Python programs for the three insertion operations, built with the
 * user's array, value and index.
 *
 * Each executable line is tagged with one or more keys ('checkFull', 'grow', 'shift', ...).
 * Execution states refer to keys only; every language builds its own key -> line-number
 * map, so C++ and Python never share line numbers. Output shape matches Phases 1–3:
 * { lines, map, text }.
 *
 * Both languages model the same fixed-capacity array (CAPACITY = 20, the dashboard's
 * maximum array size). C++ grows the array with n++, Python with arr.append(None);
 * the shifting loop and the final write are identical.
 */
import { CAPACITY } from '../algorithms/insertion.js';

const PER_LINE = 10;

function chunks(values) {
  const out = [];
  for (let i = 0; i < values.length; i += PER_LINE) out.push(values.slice(i, i + PER_LINE));
  return out.length ? out : [[]];
}

function writer() {
  const lines = [];
  const map = {};
  const add = (text, keys) => {
    lines.push(text);
    [].concat(keys ?? []).forEach((key) => (map[key] ||= []).push(lines.length));
  };
  return { lines, map, add };
}

function addArray(add, head, close, values) {
  const groups = chunks(values);
  groups.forEach((group, gi) => {
    const prefix = gi === 0 ? head : ' '.repeat(head.length);
    const suffix = gi === groups.length - 1 ? close : ',';
    add(prefix + group.join(', ') + suffix, 'array');
  });
}

/* ---------------- C++ ---------------- */
const CPP_FUNCTIONS = {
  beginning(add) {
    add('void insertAtBeginning(int arr[], int &n, int value) {');
    add('    if (n == CAPACITY) {  // no free position left', 'checkFull');
    add('        cout << "Array is full" << endl;');
    add('        return;');
    add('    }');
    add('    n++;  // the array grows by one: index n - 1 is empty', 'grow');
    add('    // shift every element one place right, starting with the last one');
    add('    for (int i = n - 1; i > 0; i--) {', 'loop');
    add('        arr[i] = arr[i - 1];', 'shift');
    add('    }');
    add('    arr[0] = value;  // index 0 is free now', 'place');
    add('}');
  },
  end(add) {
    add('void insertAtEnd(int arr[], int &n, int value) {');
    add('    if (n == CAPACITY) {  // no free position left', 'checkFull');
    add('        cout << "Array is full" << endl;');
    add('        return;');
    add('    }');
    add('    int pos = n;  // first free position, right after the last element', 'locate');
    add('    arr[pos] = value;  // nothing has to shift', 'place');
    add('    n++;', 'grow');
    add('}');
  },
  index(add) {
    add('void insertAtIndex(int arr[], int &n, int index, int value) {');
    add('    if (n == CAPACITY) {  // no free position left', 'checkFull');
    add('        cout << "Array is full" << endl;');
    add('        return;');
    add('    }');
    add('    if (index < 0 || index > n) {  // valid indexes: 0 to n', 'checkIndex');
    add('        cout << "Invalid index" << endl;');
    add('        return;');
    add('    }');
    add('    n++;  // the array grows by one: index n - 1 is empty', 'grow');
    add('    // shift arr[index .. n - 2] one place right, starting with the last one');
    add('    for (int i = n - 1; i > index; i--) {', 'loop');
    add('        arr[i] = arr[i - 1];', 'shift');
    add('    }');
    add('    arr[index] = value;  // the target index is free now', 'place');
    add('}');
  },
};

const CPP_CALLS = {
  beginning: 'insertAtBeginning(arr, n, value);',
  end: 'insertAtEnd(arr, n, value);',
  index: 'insertAtIndex(arr, n, index, value);',
};

function cppProgram(add, operation, values, value, index) {
  add('#include <iostream>');
  add('using namespace std;');
  add('');
  add(`const int CAPACITY = ${CAPACITY};  // fixed capacity: room for up to ${CAPACITY} elements`);
  add('');
  CPP_FUNCTIONS[operation](add);
  add('');
  add('int main() {');
  addArray(add, '    int arr[CAPACITY] = {', '};', values);
  add(`    int n = ${values.length};`, 'size');
  add(`    int value = ${value};`, 'value');
  if (operation === 'index') add(`    int index = ${index};`, 'indexVar');
  add('');
  add(`    ${CPP_CALLS[operation]}`, 'call');
  add('');
  add('    cout << "Array after insertion:";', 'print');
  add('    for (int i = 0; i < n; i++) {', 'print');
  add('        cout << " " << arr[i];', 'print');
  add('    }');
  add('    cout << endl;', 'print');
  add('    return 0;');
  add('}');
}

/* ---------------- Python ---------------- */
const PYTHON_FUNCTIONS = {
  beginning(add) {
    add('def insert_at_beginning(arr, value):');
    add('    if len(arr) == CAPACITY:  # no free position left', 'checkFull');
    add('        print("Array is full")');
    add('        return');
    add('    arr.append(None)  # the list grows by one: the last index is empty', 'grow');
    add('    # shift every element one place right, starting with the last one');
    add('    for i in range(len(arr) - 1, 0, -1):', 'loop');
    add('        arr[i] = arr[i - 1]', 'shift');
    add('    arr[0] = value  # index 0 is free now', 'place');
  },
  end(add) {
    add('def insert_at_end(arr, value):');
    add('    if len(arr) == CAPACITY:  # no free position left', 'checkFull');
    add('        print("Array is full")');
    add('        return');
    add('    pos = len(arr)  # first free position, right after the last element', 'locate');
    add('    arr.append(value)  # value lands at index pos: nothing has to shift', ['place', 'grow']);
  },
  index(add) {
    add('def insert_at_index(arr, index, value):');
    add('    if len(arr) == CAPACITY:  # no free position left', 'checkFull');
    add('        print("Array is full")');
    add('        return');
    add('    if index < 0 or index > len(arr):  # valid indexes: 0 to len(arr)', 'checkIndex');
    add('        print("Invalid index")');
    add('        return');
    add('    arr.append(None)  # the list grows by one: the last index is empty', 'grow');
    add('    # shift arr[index:] one place right, starting with the last one');
    add('    for i in range(len(arr) - 1, index, -1):', 'loop');
    add('        arr[i] = arr[i - 1]', 'shift');
    add('    arr[index] = value  # the target index is free now', 'place');
  },
};

const PYTHON_CALLS = {
  beginning: 'insert_at_beginning(arr, value)',
  end: 'insert_at_end(arr, value)',
  index: 'insert_at_index(arr, index, value)',
};

const PYTHON_BUILTIN = {
  beginning: 'arr.insert(0, value)',
  end: null, // insert_at_end already is a single append()
  index: 'arr.insert(index, value)',
};

function pythonProgram(add, operation, values, value, index) {
  add(`CAPACITY = ${CAPACITY}  # the same fixed capacity as the C++ version`);
  add('');
  add('');
  PYTHON_FUNCTIONS[operation](add);
  add('');
  add('');
  addArray(add, 'arr = [', ']', values);
  add(`value = ${value}`, 'value');
  if (operation === 'index') add(`index = ${index}`, 'indexVar');
  add('');
  if (PYTHON_BUILTIN[operation]) add(`# ${PYTHON_BUILTIN[operation]} does the same shifting in one built-in call`);
  add(PYTHON_CALLS[operation], 'call');
  add('print("Array after insertion:", *arr)', 'print');
}

/* Complete program for one language ('cpp' | 'python'). */
export function buildInsertCode(language, operation, values, value, index = null) {
  const { lines, map, add } = writer();
  if (language === 'cpp') cppProgram(add, operation, values, value, index);
  else pythonProgram(add, operation, values, value, index);
  return { lines, map, text: lines.join('\n') };
}
