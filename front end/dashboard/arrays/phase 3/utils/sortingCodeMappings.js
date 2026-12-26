/*
 * Builds the complete C++ and Python programs for every sorting algorithm,
 * using the user's array and the selected order.
 *
 * Each executable line is tagged with a key ('compare', 'swap', 'pivot', ...).
 * Execution states refer to keys only; every language builds its own
 * key -> line-number map, so C++ and Python never share line numbers.
 * Output shape matches Phase 1/2: { lines, map, text }.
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

const CALLS = {
  bubble: { cpp: 'bubbleSort(arr, n);', python: 'bubble_sort(arr)' },
  selection: { cpp: 'selectionSort(arr, n);', python: 'selection_sort(arr)' },
  insertion: { cpp: 'insertionSort(arr, n);', python: 'insertion_sort(arr)' },
  merge: { cpp: 'mergeSort(arr, 0, n - 1);', python: 'merge_sort(arr, 0, len(arr) - 1)' },
  quick: { cpp: 'quickSort(arr, 0, n - 1);', python: 'quick_sort(arr, 0, len(arr) - 1)' },
  heap: { cpp: 'heapSort(arr, n);', python: 'heap_sort(arr)' },
};

function cppMain(add, algorithm, values) {
  add('int main() {');
  addArray(add, '    int arr[] = {', '};', values);
  add(`    int n = ${values.length};`, 'size');
  add('');
  add(`    ${CALLS[algorithm].cpp}`, 'call');
  add('');
  add('    cout << "Sorted array:";', 'print');
  add('    for (int i = 0; i < n; i++) {', 'print');
  add('        cout << " " << arr[i];', 'print');
  add('    }');
  add('    cout << endl;', 'print');
  add('    return 0;');
  add('}');
}

function pythonMain(add, algorithm, values) {
  addArray(add, 'arr = [', ']', values);
  add('');
  add(CALLS[algorithm].python, 'call');
  add('print("Sorted array:", *arr)', 'print');
}

/* ---------------- C++ ---------------- */
const CPP = {
  bubble(add, asc) {
    add('void bubbleSort(int arr[], int n) {');
    add('    for (int i = 0; i < n - 1; i++) {', 'outer');
    add('        bool swapped = false;', 'flag');
    add('        for (int j = 0; j < n - 1 - i; j++) {', 'inner');
    add(`            // ${asc ? 'ascending' : 'descending'}: swap when the left value is ${asc ? 'larger' : 'smaller'}`);
    add(`            if (arr[j] ${asc ? '>' : '<'} arr[j + 1]) {`, 'compare');
    add('                swap(arr[j], arr[j + 1]);', 'swap');
    add('                swapped = true;', 'setFlag');
    add('            }');
    add('        }');
    add('        if (!swapped) {', 'checkFlag');
    add('            break;  // no swaps: already sorted', 'break');
    add('        }');
    add('    }');
    add('}');
  },
  selection(add, asc) {
    const m = asc ? 'minIndex' : 'maxIndex';
    add('void selectionSort(int arr[], int n) {');
    add('    for (int i = 0; i < n - 1; i++) {', 'outer');
    add(`        int ${m} = i;  // assume arr[i] is the ${asc ? 'minimum' : 'maximum'}`, 'assume');
    add('        for (int j = i + 1; j < n; j++) {', 'inner');
    add(`            if (arr[j] ${asc ? '<' : '>'} arr[${m}]) {`, 'compare');
    add(`                ${m} = j;  // new ${asc ? 'minimum' : 'maximum'}`, 'update');
    add('            }');
    add('        }');
    add(`        if (${m} != i) {`, 'checkSwap');
    add(`            swap(arr[i], arr[${m}]);`, 'swap');
    add('        }');
    add('    }');
    add('}');
  },
  insertion(add, asc) {
    add('void insertionSort(int arr[], int n) {');
    add('    for (int i = 1; i < n; i++) {', 'outer');
    add('        int key = arr[i];  // element to insert', 'key');
    add('        int j = i - 1;', 'initJ');
    add(`        // shift every ${asc ? 'larger' : 'smaller'} value one place right`);
    add(`        while (j >= 0 && arr[j] ${asc ? '>' : '<'} key) {`, 'whileCond');
    add('            arr[j + 1] = arr[j];', 'shift');
    add('            j--;', 'decJ');
    add('        }');
    add('        arr[j + 1] = key;  // drop the key into the gap', 'insert');
    add('    }');
    add('}');
  },
  merge(add, asc) {
    add('void merge(int arr[], int left, int mid, int right) {');
    add('    vector<int> L(arr + left, arr + mid + 1);       // left half', 'copyHalves');
    add('    vector<int> R(arr + mid + 1, arr + right + 1);  // right half', 'copyHalves');
    add('    int n1 = L.size(), n2 = R.size();', 'copyHalves');
    add('    int i = 0, j = 0, k = left;', 'mergeInit');
    add('');
    add('    while (i < n1 && j < n2) {', 'mergeLoop');
    add(`        // take the ${asc ? 'smaller' : 'larger'} front value (left on ties)`);
    add(`        if (L[i] ${asc ? '<=' : '>='} R[j]) {`, 'mergeCompare');
    add('            arr[k] = L[i];', 'takeLeft');
    add('            i++;', 'takeLeft');
    add('        } else {');
    add('            arr[k] = R[j];', 'takeRight');
    add('            j++;', 'takeRight');
    add('        }');
    add('        k++;', 'advanceK');
    add('    }');
    add('    while (i < n1) {  // R is used up', 'leftLoop');
    add('        arr[k] = L[i];', 'copyLeft');
    add('        i++;', 'copyLeft');
    add('        k++;', 'copyLeft');
    add('    }');
    add('    while (j < n2) {  // L is used up', 'rightLoop');
    add('        arr[k] = R[j];', 'copyRight');
    add('        j++;', 'copyRight');
    add('        k++;', 'copyRight');
    add('    }');
    add('}');
    add('');
    add('void mergeSort(int arr[], int left, int right) {');
    add('    if (left >= right) {', 'baseCheck');
    add('        return;  // one element: already sorted', 'base');
    add('    }');
    add('    int mid = left + (right - left) / 2;', 'mid');
    add('    mergeSort(arr, left, mid);', 'recurseLeft');
    add('    mergeSort(arr, mid + 1, right);', 'recurseRight');
    add('    merge(arr, left, mid, right);', 'mergeCall');
    add('}');
  },
  quick(add, asc) {
    add('int partition(int arr[], int low, int high) {');
    add('    int pivot = arr[high];  // last element is the pivot', 'pivot');
    add('    int i = low - 1;        // end of the left partition', 'initI');
    add('    for (int j = low; j < high; j++) {', 'forJ');
    add(`        // ${asc ? 'ascending' : 'descending'}: values ${asc ? '<=' : '>='} pivot go to the left`);
    add(`        if (arr[j] ${asc ? '<=' : '>='} pivot) {`, 'compare');
    add('            i++;', 'incI');
    add('            swap(arr[i], arr[j]);', 'swap');
    add('        }');
    add('    }');
    add('    swap(arr[i + 1], arr[high]);  // pivot to its final place', 'swapPivot');
    add('    return i + 1;', 'returnP');
    add('}');
    add('');
    add('void quickSort(int arr[], int low, int high) {');
    add('    if (low < high) {', 'callCheck');
    add('        int p = partition(arr, low, high);', 'partitionCall');
    add('        quickSort(arr, low, p - 1);', 'recurseLeft');
    add('        quickSort(arr, p + 1, high);', 'recurseRight');
    add('    }');
    add('}');
  },
  heap(add, asc) {
    const b = asc ? 'largest' : 'smallest';
    const op = asc ? '>' : '<';
    add(`// ${asc ? 'Ascending' : 'Descending'}: a ${asc ? 'max' : 'min'} heap (every parent ${asc ? '>=' : '<='} its children)`);
    add('void heapify(int arr[], int n, int i) {');
    add('    while (true) {');
    add(`        int ${b} = i;  // assume the parent is the ${b}`, 'assume');
    add('        int left = 2 * i + 1;', 'children');
    add('        int right = 2 * i + 2;', 'children');
    add(`        if (left < n && arr[left] ${op} arr[${b}]) {`, 'cmpLeft');
    add(`            ${b} = left;`, 'setLeft');
    add('        }');
    add(`        if (right < n && arr[right] ${op} arr[${b}]) {`, 'cmpRight');
    add(`            ${b} = right;`, 'setRight');
    add('        }');
    add(`        if (${b} == i) {`, 'checkLargest');
    add('            break;  // heap rule holds', 'stop');
    add('        }');
    add(`        swap(arr[i], arr[${b}]);`, 'swapHeap');
    add(`        i = ${b};  // continue one level down`, 'descend');
    add('    }');
    add('}');
    add('');
    add('void heapSort(int arr[], int n) {');
    add('    for (int i = n / 2 - 1; i >= 0; i--) {  // build the heap', 'buildLoop');
    add('        heapify(arr, n, i);', 'buildCall');
    add('    }');
    add('    for (int i = n - 1; i > 0; i--) {', 'extractLoop');
    add('        swap(arr[0], arr[i]);  // move the root to the end', 'extractSwap');
    add('        heapify(arr, i, 0);    // restore the heap', 'extractHeapify');
    add('    }');
    add('}');
  },
};

/* ---------------- Python ---------------- */
const PYTHON = {
  bubble(add, asc) {
    add('def bubble_sort(arr):');
    add('    n = len(arr)');
    add('    for i in range(n - 1):', 'outer');
    add('        swapped = False', 'flag');
    add('        for j in range(n - 1 - i):', 'inner');
    add(`            # ${asc ? 'ascending' : 'descending'}: swap when the left value is ${asc ? 'larger' : 'smaller'}`);
    add(`            if arr[j] ${asc ? '>' : '<'} arr[j + 1]:`, 'compare');
    add('                arr[j], arr[j + 1] = arr[j + 1], arr[j]', 'swap');
    add('                swapped = True', 'setFlag');
    add('        if not swapped:', 'checkFlag');
    add('            break  # no swaps: already sorted', 'break');
  },
  selection(add, asc) {
    const m = asc ? 'min_index' : 'max_index';
    add('def selection_sort(arr):');
    add('    n = len(arr)');
    add('    for i in range(n - 1):', 'outer');
    add(`        ${m} = i  # assume arr[i] is the ${asc ? 'minimum' : 'maximum'}`, 'assume');
    add('        for j in range(i + 1, n):', 'inner');
    add(`            if arr[j] ${asc ? '<' : '>'} arr[${m}]:`, 'compare');
    add(`                ${m} = j  # new ${asc ? 'minimum' : 'maximum'}`, 'update');
    add(`        if ${m} != i:`, 'checkSwap');
    add(`            arr[i], arr[${m}] = arr[${m}], arr[i]`, 'swap');
  },
  insertion(add, asc) {
    add('def insertion_sort(arr):');
    add('    for i in range(1, len(arr)):', 'outer');
    add('        key = arr[i]  # element to insert', 'key');
    add('        j = i - 1', 'initJ');
    add(`        # shift every ${asc ? 'larger' : 'smaller'} value one place right`);
    add(`        while j >= 0 and arr[j] ${asc ? '>' : '<'} key:`, 'whileCond');
    add('            arr[j + 1] = arr[j]', 'shift');
    add('            j -= 1', 'decJ');
    add('        arr[j + 1] = key  # drop the key into the gap', 'insert');
  },
  merge(add, asc) {
    add('def merge(arr, left, mid, right):');
    add('    L = arr[left:mid + 1]       # left half', 'copyHalves');
    add('    R = arr[mid + 1:right + 1]  # right half', 'copyHalves');
    add('    i = j = 0', 'mergeInit');
    add('    k = left', 'mergeInit');
    add('');
    add('    while i < len(L) and j < len(R):', 'mergeLoop');
    add(`        # take the ${asc ? 'smaller' : 'larger'} front value (left on ties)`);
    add(`        if L[i] ${asc ? '<=' : '>='} R[j]:`, 'mergeCompare');
    add('            arr[k] = L[i]', 'takeLeft');
    add('            i += 1', 'takeLeft');
    add('        else:');
    add('            arr[k] = R[j]', 'takeRight');
    add('            j += 1', 'takeRight');
    add('        k += 1', 'advanceK');
    add('');
    add('    while i < len(L):  # R is used up', 'leftLoop');
    add('        arr[k] = L[i]', 'copyLeft');
    add('        i += 1', 'copyLeft');
    add('        k += 1', 'copyLeft');
    add('');
    add('    while j < len(R):  # L is used up', 'rightLoop');
    add('        arr[k] = R[j]', 'copyRight');
    add('        j += 1', 'copyRight');
    add('        k += 1', 'copyRight');
    add('');
    add('');
    add('def merge_sort(arr, left, right):');
    add('    if left >= right:', 'baseCheck');
    add('        return  # one element: already sorted', 'base');
    add('    mid = left + (right - left) // 2', 'mid');
    add('    merge_sort(arr, left, mid)', 'recurseLeft');
    add('    merge_sort(arr, mid + 1, right)', 'recurseRight');
    add('    merge(arr, left, mid, right)', 'mergeCall');
  },
  quick(add, asc) {
    add('def partition(arr, low, high):');
    add('    pivot = arr[high]  # last element is the pivot', 'pivot');
    add('    i = low - 1        # end of the left partition', 'initI');
    add('    for j in range(low, high):', 'forJ');
    add(`        # ${asc ? 'ascending' : 'descending'}: values ${asc ? '<=' : '>='} pivot go to the left`);
    add(`        if arr[j] ${asc ? '<=' : '>='} pivot:`, 'compare');
    add('            i += 1', 'incI');
    add('            arr[i], arr[j] = arr[j], arr[i]', 'swap');
    add('    arr[i + 1], arr[high] = arr[high], arr[i + 1]  # pivot to its final place', 'swapPivot');
    add('    return i + 1', 'returnP');
    add('');
    add('');
    add('def quick_sort(arr, low, high):');
    add('    if low < high:', 'callCheck');
    add('        p = partition(arr, low, high)', 'partitionCall');
    add('        quick_sort(arr, low, p - 1)', 'recurseLeft');
    add('        quick_sort(arr, p + 1, high)', 'recurseRight');
  },
  heap(add, asc) {
    const b = asc ? 'largest' : 'smallest';
    const op = asc ? '>' : '<';
    add(`# ${asc ? 'Ascending' : 'Descending'}: a ${asc ? 'max' : 'min'} heap (every parent ${asc ? '>=' : '<='} its children)`);
    add('def heapify(arr, n, i):');
    add('    while True:');
    add(`        ${b} = i  # assume the parent is the ${b}`, 'assume');
    add('        left = 2 * i + 1', 'children');
    add('        right = 2 * i + 2', 'children');
    add(`        if left < n and arr[left] ${op} arr[${b}]:`, 'cmpLeft');
    add(`            ${b} = left`, 'setLeft');
    add(`        if right < n and arr[right] ${op} arr[${b}]:`, 'cmpRight');
    add(`            ${b} = right`, 'setRight');
    add(`        if ${b} == i:`, 'checkLargest');
    add('            break  # heap rule holds', 'stop');
    add(`        arr[i], arr[${b}] = arr[${b}], arr[i]`, 'swapHeap');
    add(`        i = ${b}  # continue one level down`, 'descend');
    add('');
    add('');
    add('def heap_sort(arr):');
    add('    n = len(arr)');
    add('    for i in range(n // 2 - 1, -1, -1):  # build the heap', 'buildLoop');
    add('        heapify(arr, n, i)', 'buildCall');
    add('    for i in range(n - 1, 0, -1):', 'extractLoop');
    add('        arr[0], arr[i] = arr[i], arr[0]  # move the root to the end', 'extractSwap');
    add('        heapify(arr, i, 0)  # restore the heap', 'extractHeapify');
  },
};

export function buildSortCode(language, algorithm, values, order = 'asc') {
  const { lines, map, add } = writer();
  const asc = order === 'asc';

  if (language === 'cpp') {
    add('#include <iostream>');
    if (algorithm === 'merge') add('#include <vector>');
    else if (algorithm !== 'insertion') add('#include <utility>');
    add('using namespace std;');
    add('');
    CPP[algorithm](add, asc);
    add('');
    cppMain(add, algorithm, values);
  } else {
    PYTHON[algorithm](add, asc);
    add('');
    add('');
    pythonMain(add, algorithm, values);
  }

  return { lines, map, text: lines.join('\n') };
}
