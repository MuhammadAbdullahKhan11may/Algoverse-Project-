/*
 * Builds the complete C++ and Python programs shown in the Learning Panel: the heap class with the
 * members the operation needs, and a main with the user's values. Lines carry keys, and execution
 * states refer to keys only. The result ({ lines, map, text }) is what the shared CodeViewer reads.
 */
import { writer } from '../../../linklist/shared/code/program.js';
import { listLines } from '../../BST/execution/program.js';
import { KINDS } from '../structures/heap.js';
import { HEAD, INDEXES, PRIVATE, membersOf } from './sources.js';

/* members: public members besides build and print. helpers: siftUp if it is used; siftDown always is. */
export function buildProgram(lang, kindId, values, { members = [], helpers = [], main, print = true }) {
  const kind = KINDS[kindId];
  const { lines, map, add } = writer();
  const cpp = lang === 'cpp';
  const sources = membersOf(kind);
  const emit = (rows, indent = '') => rows.forEach(([text, line]) => add(text && indent + text, line));
  const member = (name) => { add(''); emit(sources[name][lang], '    '); };

  emit(HEAD[lang](kind));
  ['build', 'print', ...members].forEach(member);
  add('');
  if (cpp) { add('private:'); emit(PRIVATE); } else emit(INDEXES, '    ');
  [...helpers, 'siftDown'].forEach(member);
  if (cpp) add('};');
  add('');
  if (!cpp) add('');
  if (cpp) add('int main() {');
  emit(cpp
    ? [...listLines('vector<int> values = {', '};', values, 'start'), [`${kind.type} heap;`, 'start'], ['heap.build(values);', ['start', 'main.build']], ...(print ? [['heap.print();', 'start']] : [])]
    : [...listLines('values = [', ']', values, 'start'), [`heap = ${kind.type}()`, 'start'], ['heap.build(values)', ['start', 'main.build']], ...(print ? [['heap.print()', 'start']] : [])], cpp ? '    ' : '');
  emit(main[lang], cpp ? '    ' : '');
  if (cpp) { add('    return 0;'); add('}'); }
  return { lines, map, text: lines.join('\n') };
}

export const PRINT_HEAP = { cpp: [['heap.print();', 'report']], python: [['heap.print()', 'report']] };

/* Prints "label: 1 2 3" from the list `out`. */
export const printOut = (label) => ({
  cpp: [
    [`cout << "${label}:" << (out.empty() ? " (empty)" : "");`, 'report'],
    ['for (int value : out) cout << " " << value;', 'report'],
    ['cout << "\\n";', 'report'],
  ],
  python: [[`print("${label}:", *(out or ["(empty)"]))`, 'report']],
});
