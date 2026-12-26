/*
 * Complete C++ and Python programs for the four deletion operations, built with the
 * user's array and index / target value.
 *
 * Each executable line is tagged with one or more keys ('checkEmpty', 'select', 'shift', ...).
 * Execution states refer to keys only; every language builds its own key -> line-number
 * map, so C++ and Python never share line numbers. Output shape matches Phases 1–4:
 * { lines, map, text }.
 *
 * Both languages model the same fixed-capacity array (CAPACITY = 20, the dashboard's
 * maximum array size). The later elements are shifted left with an explicit loop, and the
 * array then shrinks by one: n-- in C++, arr.pop() in Python (it drops the last position,
 * whose value has already been copied one place left).
 */
import { CAPACITY } from '../algorithms/deletion.js';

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
function cppEmptyCheck(add) {
  add('    if (n == 0) {  // nothing to delete', 'checkEmpty');
  add('        cout << "Array is empty" << endl;');
  add('        return;');
  add('    }');
}

function cppShift(add, from, comment) {
  add(`    // ${comment}`);
  add(`    for (int i = ${from}; i < n - 1; i++) {`, 'loop');
  add('        arr[i] = arr[i + 1];', 'shift');
  add('    }');
}

const CPP_FUNCTIONS = {
  beginning(add) {
    add('void deleteAtBeginning(int arr[], int &n) {');
    cppEmptyCheck(add);
    add('    int deleted = arr[0];  // the element being removed', 'select');
    cppShift(add, '0', 'shift every later element one place left, starting with index 1');
    add('    n--;  // the last position is free now', 'shrink');
    add('    cout << "Deleted " << deleted << endl;', 'report');
    add('}');
  },
  end(add) {
    add('void deleteAtEnd(int arr[], int &n) {');
    cppEmptyCheck(add);
    add('    int deleted = arr[n - 1];  // the last element', 'select');
    add('    n--;  // drop the last position: nothing has to shift', 'shrink');
    add('    cout << "Deleted " << deleted << endl;', 'report');
    add('}');
  },
  index(add) {
    add('void deleteAtIndex(int arr[], int &n, int index) {');
    cppEmptyCheck(add);
    add('    if (index < 0 || index >= n) {  // valid indexes: 0 to n - 1', 'checkIndex');
    add('        cout << "Invalid index" << endl;');
    add('        return;');
    add('    }');
    add('    int deleted = arr[index];  // the element being removed', 'select');
    cppShift(add, 'index', 'shift arr[index + 1 .. n - 1] one place left');
    add('    n--;  // the last position is free now', 'shrink');
    add('    cout << "Deleted " << deleted << endl;', 'report');
    add('}');
  },
  value(add) {
    add('void deleteByValue(int arr[], int &n, int target) {');
    cppEmptyCheck(add);
    add('    int pos = -1;  // index of the first match (-1: not found yet)', 'init');
    add('    for (int i = 0; i < n; i++) {  // search from left to right', 'search');
    add('        if (arr[i] == target) {', 'compare');
    add('            pos = i;', 'found');
    add('            break;  // stop at the first occurrence', 'found');
    add('        }');
    add('    }');
    add('    if (pos == -1) {  // the value is not in the array', 'checkFound');
    add('        cout << "Value not found" << endl;');
    add('        return;');
    add('    }');
    cppShift(add, 'pos', 'shift arr[pos + 1 .. n - 1] one place left');
    add('    n--;  // the last position is free now', 'shrink');
    add('    cout << "Deleted " << target << " from index " << pos << endl;', 'report');
    add('}');
  },
};

const CPP_CALLS = {
  beginning: 'deleteAtBeginning(arr, n);',
  end: 'deleteAtEnd(arr, n);',
  index: 'deleteAtIndex(arr, n, index);',
  value: 'deleteByValue(arr, n, target);',
};

function cppProgram(add, operation, values, index, target) {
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
  if (operation === 'index') add(`    int index = ${index};`, 'indexVar');
  if (operation === 'value') add(`    int target = ${target};`, 'targetVar');
  add('');
  add(`    ${CPP_CALLS[operation]}`, 'call');
  add('');
  add('    cout << "Array after deletion:";', 'print');
  add('    for (int i = 0; i < n; i++) {', 'print');
  add('        cout << " " << arr[i];', 'print');
  add('    }');
  add('    cout << endl;', 'print');
  add('    return 0;');
  add('}');
}

/* ---------------- Python ---------------- */
function pyEmptyCheck(add) {
  add('    if len(arr) == 0:  # nothing to delete', 'checkEmpty');
  add('        print("Array is empty")');
  add('        return');
}

function pyShift(add, from, comment) {
  add(`    # ${comment}`);
  add(`    for i in range(${from}, len(arr) - 1):`, 'loop');
  add('        arr[i] = arr[i + 1]', 'shift');
}

const PYTHON_FUNCTIONS = {
  beginning(add) {
    add('def delete_at_beginning(arr):');
    pyEmptyCheck(add);
    add('    deleted = arr[0]  # the element being removed', 'select');
    pyShift(add, '0', 'shift every later element one place left, starting with index 1');
    add('    arr.pop()  # the last position is free now: drop it', 'shrink');
    add('    print("Deleted", deleted)', 'report');
  },
  end(add) {
    add('def delete_at_end(arr):');
    pyEmptyCheck(add);
    add('    deleted = arr[len(arr) - 1]  # the last element', 'select');
    add('    arr.pop()  # drop the last position: nothing has to shift', 'shrink');
    add('    print("Deleted", deleted)', 'report');
  },
  index(add) {
    add('def delete_at_index(arr, index):');
    pyEmptyCheck(add);
    add('    if index < 0 or index >= len(arr):  # valid indexes: 0 to len(arr) - 1', 'checkIndex');
    add('        print("Invalid index")');
    add('        return');
    add('    deleted = arr[index]  # the element being removed', 'select');
    pyShift(add, 'index', 'shift arr[index + 1:] one place left');
    add('    arr.pop()  # the last position is free now: drop it', 'shrink');
    add('    print("Deleted", deleted)', 'report');
  },
  value(add) {
    add('def delete_by_value(arr, target):');
    pyEmptyCheck(add);
    add('    pos = -1  # index of the first match (-1: not found yet)', 'init');
    add('    for i in range(len(arr)):  # search from left to right', 'search');
    add('        if arr[i] == target:', 'compare');
    add('            pos = i', 'found');
    add('            break  # stop at the first occurrence', 'found');
    add('    if pos == -1:  # the value is not in the list', 'checkFound');
    add('        print("Value not found")');
    add('        return');
    pyShift(add, 'pos', 'shift arr[pos + 1:] one place left');
    add('    arr.pop()  # the last position is free now: drop it', 'shrink');
    add('    print("Deleted", target, "from index", pos)', 'report');
  },
};

const PYTHON_CALLS = {
  beginning: 'delete_at_beginning(arr)',
  end: 'delete_at_end(arr)',
  index: 'delete_at_index(arr, index)',
  value: 'delete_by_value(arr, target)',
};

const PYTHON_BUILTIN = {
  beginning: 'arr.pop(0) does the same shifting in one built-in call',
  end: null, // delete_at_end already is a single pop()
  index: 'arr.pop(index) does the same shifting in one built-in call',
  value: 'arr.remove(target) does the same search and shifting in one built-in call',
};

function pythonProgram(add, operation, values, index, target) {
  add(`CAPACITY = ${CAPACITY}  # the same fixed capacity as the C++ version`);
  add('');
  add('');
  PYTHON_FUNCTIONS[operation](add);
  add('');
  add('');
  addArray(add, 'arr = [', ']', values);
  if (operation === 'index') add(`index = ${index}`, 'indexVar');
  if (operation === 'value') add(`target = ${target}`, 'targetVar');
  add('');
  if (PYTHON_BUILTIN[operation]) add(`# ${PYTHON_BUILTIN[operation]}`);
  add(PYTHON_CALLS[operation], 'call');
  add('print("Array after deletion:", *arr)', 'print');
}

/* Complete program for one language ('cpp' | 'python'). */
export function buildDeleteCode(language, operation, values, index = null, target = null) {
  const { lines, map, add } = writer();
  if (language === 'cpp') cppProgram(add, operation, values, index, target);
  else pythonProgram(add, operation, values, index, target);
  return { lines, map, text: lines.join('\n') };
}
