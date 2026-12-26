/*
 * Builds the complete C++ and Python programs shown in the Learning Panel: the tree class with the
 * members the operation needs, and a main with the user's keys. Lines carry keys; execution states
 * refer to keys only, so C++ and Python never share line numbers. The result ({ lines, map, text })
 * is what the shared CodeViewer reads. insert() is always included, because main builds the tree with it.
 */
import { writer } from '../../../linklist/shared/code/program.js';
import { HEAD, MEMBERS, TAIL } from './sources.js';

const PER_LINE = 10;

/* A list of keys, continued on the next line after every tenth. */
export function listLines(head, close, keys, line) {
  const groups = [];
  for (let i = 0; i < keys.length; i += PER_LINE) groups.push(keys.slice(i, i + PER_LINE).join(', '));
  if (!groups.length) groups.push('');
  return groups.map((g, i) => [`${i ? ' '.repeat(head.length) : head}${g}${i === groups.length - 1 ? close : ','}`, line]);
}

const BUILD = {
  cpp: (keys, name) => [...listLines('vector<int> keys = {', '};', keys, 'build'), [`${name} tree;`, 'build'], ['for (int key : keys) tree.insert(key);', 'build']],
  python: (keys, name) => [...listLines('keys = [', ']', keys, 'build'), [`tree = ${name}()`, 'build'], ['for key in keys:', 'build'], ['    tree.insert(key)', 'build']],
};

/* The program builder of one tree class. `always`: the members that every program contains. */
export const programBuilder = ({ name, head, tail, sources, always }) =>
  /* members: names in the sources besides those. functions, main: { cpp, python } rows [text, keys]. build: false if main makes no tree. */
  function buildProgram(lang, keys, { members, functions, main, build = true }) {
    const { lines, map, add } = writer();
    const cpp = lang === 'cpp';
    const emit = (rows, indent = '') => rows.forEach(([text, line]) => add(text && indent + text, line));
    const gap = () => { add(''); if (!cpp) add(''); };
    const text = members.map((member) => sources[member].cpp).flat().map(([t]) => t).join('\n');

    emit(head[lang](['iostream', ...(text.includes('queue<') ? ['queue'] : []), ...(text.includes('string ') ? ['string'] : []), 'vector']));
    [...always, ...members].forEach((member) => { add(''); emit(sources[member][lang], '    '); });
    emit(tail[lang]);
    gap();
    if (functions) { emit(functions[lang]); gap(); }
    if (cpp) add('int main() {');
    emit([...(build ? BUILD[lang](keys, name) : []), ...main[lang]], cpp ? '    ' : '');
    if (cpp) { add('    return 0;'); add('}'); }
    return { lines, map, text: lines.join('\n') };
  };

export const buildProgram = programBuilder({ name: 'BST', head: HEAD, tail: TAIL, sources: MEMBERS, always: ['insert'] });

/* Prints "label: 1 2 3" from a list of keys. */
export const printList = (label, cppCall, pythonCall) => ({
  cpp: [
    [`vector<int> out = ${cppCall};`, 'main.call'],
    [`cout << "${label}:";`, 'report'],
    ['for (int key : out) cout << " " << key;', 'report'],
    ['cout << (out.empty() ? " (empty)" : "") << "\\n";', 'report'],
  ],
  python: [
    [`out = ${pythonCall}`, 'main.call'],
    [`print("${label}:", *out if out else ["(empty)"])`, 'report'],
  ],
});
