/*
 * Builds the C++ and Python search programs from the user's array and target.
 *
 * Each executable line is tagged with a key ('loop', 'compare', 'mid', ...).
 * Execution states refer to keys, and every language builds its own
 * key -> line-number map, so C++ and Python never share line numbers.
 * Output shape matches Phase 1's buildCode: { lines, map, text }.
 */

const PER_LINE = 10;

function chunks(values) {
  const out = [];
  for (let i = 0; i < values.length; i += PER_LINE) out.push(values.slice(i, i + PER_LINE));
  return out.length ? out : [[]];
}

function writer() {
  const lines = [];
  const map = {};
  const add = (text, key) => {
    lines.push(text);
    if (key) (map[key] ||= []).push(lines.length);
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

function cppMain(add, fn, values, target) {
  add('int main() {');
  addArray(add, '    int arr[] = {', '};', values);
  add(`    int n = ${values.length};`, 'size');
  add(`    int target = ${target};`, 'target');
  add('');
  add(`    int result = ${fn}(arr, n, target);`, 'call');
  add('');
  add('    if (result != -1) {', 'check');
  add('        cout << "Found at index: " << result;', 'printFound');
  add('    } else {');
  add('        cout << "Target not found";', 'printNotFound');
  add('    }');
  add('');
  add('    return 0;');
  add('}');
}

function pythonMain(add, fn, values, target) {
  addArray(add, 'arr = [', ']', values);
  add(`target = ${target}`, 'target');
  add('');
  add(`result = ${fn}(arr, target)`, 'call');
  add('');
  add('if result != -1:', 'check');
  add('    print("Found at index:", result)', 'printFound');
  add('else:');
  add('    print("Target not found")', 'printNotFound');
}

export function buildSearchCode(language, algorithm, values, target) {
  const { lines, map, add } = writer();
  const t = target ?? 0;

  if (language === 'cpp') {
    add('#include <iostream>');
    add('using namespace std;');
    add('');
    if (algorithm === 'linear') {
      add('int linearSearch(int arr[], int n, int target) {');
      add('    for (int i = 0; i < n; i++) {', 'loop');
      add('        if (arr[i] == target) {', 'compare');
      add('            return i;', 'found');
      add('        }');
      add('    }');
      add('');
      add('    return -1;', 'notFound');
      add('}');
      add('');
      cppMain(add, 'linearSearch', values, t);
    } else {
      add('int binarySearch(int arr[], int n, int target) {');
      add('    int low = 0;', 'init');
      add('    int high = n - 1;', 'init');
      add('');
      add('    while (low <= high) {', 'loop');
      add('        int mid = low + (high - low) / 2;', 'mid');
      add('');
      add('        if (arr[mid] == target) {', 'compare');
      add('            return mid;', 'found');
      add('        }');
      add('');
      add('        if (arr[mid] < target) {', 'less');
      add('            low = mid + 1;', 'goRight');
      add('        } else {');
      add('            high = mid - 1;', 'goLeft');
      add('        }');
      add('    }');
      add('');
      add('    return -1;', 'notFound');
      add('}');
      add('');
      cppMain(add, 'binarySearch', values, t);
    }
  } else if (algorithm === 'linear') {
    add('def linear_search(arr, target):');
    add('    for i in range(len(arr)):', 'loop');
    add('        if arr[i] == target:', 'compare');
    add('            return i', 'found');
    add('');
    add('    return -1', 'notFound');
    add('');
    add('');
    pythonMain(add, 'linear_search', values, t);
  } else {
    add('def binary_search(arr, target):');
    add('    low = 0', 'init');
    add('    high = len(arr) - 1', 'init');
    add('');
    add('    while low <= high:', 'loop');
    add('        mid = low + (high - low) // 2', 'mid');
    add('');
    add('        if arr[mid] == target:', 'compare');
    add('            return mid', 'found');
    add('');
    add('        if arr[mid] < target:', 'less');
    add('            low = mid + 1', 'goRight');
    add('        else:');
    add('            high = mid - 1', 'goLeft');
    add('');
    add('    return -1', 'notFound');
    add('');
    add('');
    pythonMain(add, 'binary_search', values, t);
  }

  return { lines, map, text: lines.join('\n') };
}
