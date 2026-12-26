/*
 * Builds the C++ and Python programs for the current array and direction.
 * Every executable line gets a key ('array', 'size', 'loop', 'visit', 'end')
 * so execution states can point at a line without knowing line numbers.
 */

const PER_LINE = 10;

function chunks(values) {
  const out = [];
  for (let i = 0; i < values.length; i += PER_LINE) out.push(values.slice(i, i + PER_LINE));
  return out.length ? out : [[]];
}

export function buildCode(language, direction, values) {
  const lines = [];
  const map = {};
  const add = (text, key) => {
    lines.push(text);
    if (key) (map[key] ||= []).push(lines.length);
  };
  const forward = direction === 'forward';
  const groups = chunks(values);
  const n = values.length;

  if (language === 'cpp') {
    add('#include <iostream>');
    add('using namespace std;');
    add('');
    add('int main() {');
    const head = '    int arr[] = {';
    groups.forEach((group, gi) => {
      const prefix = gi === 0 ? head : ' '.repeat(head.length);
      const suffix = gi === groups.length - 1 ? '};' : ',';
      add(prefix + group.join(', ') + suffix, 'array');
    });
    add(`    int n = ${n};   // number of elements`, 'size');
    add('');
    add(forward
      ? '    // Forward: i = 0, 1, ..., n - 1'
      : '    // Backward: i = n - 1, ..., 1, 0');
    add(forward ? '    for (int i = 0; i < n; i++) {' : '    for (int i = n - 1; i >= 0; i--) {', 'loop');
    add('        cout << arr[i] << " ";  // visit', 'visit');
    add('    }');
    add('    cout << endl;', 'end');
    add('');
    add('    return 0;');
    add('}');
  } else {
    const head = 'arr = [';
    groups.forEach((group, gi) => {
      const prefix = gi === 0 ? head : ' '.repeat(head.length);
      const suffix = gi === groups.length - 1 ? ']' : ',';
      add(prefix + group.join(', ') + suffix, 'array');
    });
    add('n = len(arr)  # number of elements', 'size');
    add('');
    add(forward
      ? '# Forward: i = 0, 1, ..., n - 1'
      : '# Backward: i = n - 1, ..., 1, 0');
    add(forward ? 'for i in range(n):' : 'for i in range(n - 1, -1, -1):', 'loop');
    add('    print(arr[i], end=" ")  # visit', 'visit');
    add('');
    add('print()  # traversal finished', 'end');
  }

  return { lines, map, text: lines.join('\n') };
}

export const LANGUAGES = {
  cpp: { id: 'cpp', label: 'C++' },
  python: { id: 'python', label: 'Python' },
};
