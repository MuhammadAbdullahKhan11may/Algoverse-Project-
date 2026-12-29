/*
 * Builds the complete C++ and Python programs shown in the Learning Panel: the table class of
 * the technique, the members the operation needs, and a main with the user's entries. Lines carry
 * keys; execution states refer to keys only, so C++ and Python never share line numbers. The
 * result ({ lines, map, text }) is what the shared CodeViewer reads.
 *
 * insert() is always part of the program, because main builds the table with it. A table with
 * earlier deletions also needs erase(), and with it find() for open addressing.
 */
import { writer } from '../../linklist/shared/code/program.js';
import { MEMBERS, OPEN_HEAD, CHAIN_HEAD, TAIL } from './sources.js';

const PER_LINE = 5;

function listLines(head, close, items, key) {
  const groups = [];
  for (let i = 0; i < items.length; i += PER_LINE) groups.push(items.slice(i, i + PER_LINE).join(', '));
  if (!groups.length) groups.push('');
  return groups.map((g, i) => [`${i ? ' '.repeat(head.length) : head}${g}${i === groups.length - 1 ? close : ','}`, key]);
}

function setupLines(lang, { keys, values, deleted }) {
  if (lang === 'cpp') {
    return [
      ...listLines('vector<Entry> entries = {', '};', keys.map((k, i) => `{${k}, ${values[i]}}`), 'build'),
      ['HashTable table;', 'build'],
      ['for (const Entry& e : entries) table.insert(e.key, e.value);', 'build'],
      ...(deleted.length ? [[`vector<int> removed = {${deleted.join(', ')}};`, 'build'], ['for (int key : removed) table.erase(key);', 'build']] : []),
    ];
  }
  return [
    ...listLines('entries = [', ']', keys.map((k, i) => `(${k}, ${values[i]})`), 'build'),
    ['table = HashTable()', 'build'],
    ['for key, value in entries:', 'build'],
    ['    table.insert(key, value)', 'build'],
    ...(deleted.length ? [[`for key in [${deleted.join(', ')}]:`, 'build'], ['    table.erase(key)', 'build']] : []),
  ];
}

/* members: names in MEMBERS the operation uses besides insert and print. functions, main: rows [text, keys]. */
export function buildProgram(technique, lang, setup, { members = [], functions = [], main }) {
  const { lines, map, add } = writer();
  const cpp = lang === 'cpp';
  const source = MEMBERS[technique.open ? 'open' : 'chaining'][lang];
  const emit = (rows, indent = '') => rows.forEach(([text, keys]) => add(text && indent + text, keys));
  const gap = () => { add(''); if (!cpp) add(''); };

  const names = ['insert', ...members, ...(setup.deleted.length ? ['erase'] : [])];
  if (names.includes('erase') && technique.open) names.push('find');
  const used = Object.keys(source).filter((name) => name === 'print' || names.includes(name));

  emit((technique.open ? OPEN_HEAD : CHAIN_HEAD)[lang](technique, setup.capacity, setup.hash));
  used.forEach((name) => { add(''); emit(source[name], '    '); });
  emit(TAIL[technique.open ? 'open' : 'chaining'][lang]);
  gap();
  if (functions.length) { emit(functions); gap(); }
  if (cpp) add('int main() {');
  emit([...setupLines(lang, setup), ...main], cpp ? '    ' : '');
  if (cpp) { add('    return 0;'); add('}'); }
  return { lines, map, text: lines.join('\n') };
}
