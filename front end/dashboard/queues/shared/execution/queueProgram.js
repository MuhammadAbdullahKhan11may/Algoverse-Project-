/*
 * Builds the complete C++ and Python programs shown in the Learning Panel, for every queue
 * type: the type's class (from its adapter), the operation's function if it needs one, and
 * a main with the user's values. Lines carry keys; execution states refer to keys only, so
 * C++ and Python never share line numbers. The result ({ lines, map, text }) is what the
 * shared CodeViewer reads.
 */
import { writer } from '../../../linklist/shared/code/program.js';

const PER_LINE = 10;

function valueLines(lang, values, name = 'values') {
  const head = lang === 'cpp' ? `vector<int> ${name} = {` : `${name} = [`;
  const close = lang === 'cpp' ? '};' : ']';
  const groups = [];
  for (let i = 0; i < values.length; i += PER_LINE) groups.push(values.slice(i, i + PER_LINE).join(', '));
  if (!groups.length) groups.push('');
  return groups.map((g, i) => [`${i ? ' '.repeat(head.length) : head}${g}${i === groups.length - 1 ? close : ','}`, name]);
}

/* A ring can start wrapped: earlier elements make room for the values one by one. */
const ringLines = {
  cpp: (name, removed, n) => [
    [`${name} q;`, 'build'],
    [`for (int i = 0; i < ${removed}; i++) q.enqueue(0);  // came first`, 'build'],
    ['for (int v : values) {', 'build'],
    ['    if (q.isFull()) q.dequeue();', 'build'],
    ['    q.enqueue(v);', 'build'],
    ['}', 'build'],
    [`while (q.size() > ${n}) q.dequeue();  // and have left`, 'build'],
  ],
  python: (name, removed, n) => [
    [`q = ${name}()`, 'build'],
    [`for i in range(${removed}):`, 'build'],
    ['    q.enqueue(0)  # came first', 'build'],
    ['for v in values:', 'build'],
    ['    if q.is_full():', 'build'],
    ['        q.dequeue()', 'build'],
    ['    q.enqueue(v)', 'build'],
    [`while q.size() > ${n}:`, 'build'],
    ['    q.dequeue()  # and have left', 'build'],
  ],
};

const buildLines = {
  cpp: (name, removed) => [
    [`${name} q;`, 'build'],
    ...(removed ? [[`for (int i = 0; i < ${removed}; i++) q.enqueue(0);  // came first`, 'build']] : []),
    ['for (int v : values) q.enqueue(v);', 'build'],
    ...(removed ? [[`for (int i = 0; i < ${removed}; i++) q.dequeue();   // and have left`, 'build']] : []),
  ],
  python: (name, removed) => [
    [`q = ${name}()`, 'build'],
    ...(removed ? [[`for i in range(${removed}):`, 'build'], ['    q.enqueue(0)  # came first', 'build']] : []),
    ['for v in values:', 'build'],
    ['    q.enqueue(v)', 'build'],
    ...(removed ? [[`for i in range(${removed}):`, 'build'], ['    q.dequeue()  # and have left', 'build']] : []),
  ],
};

/*
 * setup    { values, capacity, removed }; an adapter whose elements are more than a value builds
 *          the queue itself: setupLines(lang, setup, valueLines) -> lines
 * uses     names of the adapter's optional class members the operation needs (size, peek, peekRear);
 *          a type that always has one of them lists it in basics and leaves the member empty
 * code     { cpp: { member, functions, main }, python: { ... } }: lines as [text, keys].
 *          `member` is a method of the class (traverse, search); main lines are not indented.
 */
export function buildQueueProgram(adapter, lang, setup, { uses = [], code }) {
  const { values, capacity, removed = 0 } = setup;
  const { lines, map, add } = writer();
  const cpp = lang === 'cpp';
  const { member, functions, main } = code[lang];
  const { head, members, tail } = adapter.source(lang, capacity);
  const say = (text) => adapter.sayCode?.(lang, text) ?? text;
  const emit = (rows, indent = '') => rows.forEach(([text, keys]) => (text ? say(text).split('\n') : ['']).forEach((line) => add(line && indent + line, keys)));
  const gap = () => { add(''); if (!cpp) add(''); };

  emit(head);
  const methods = [members.basics, ...uses.map((name) => members[name]), members.enqueue, members.dequeue, ...(member ? [member] : []), members.print];
  methods.filter((rows) => rows.length).forEach((rows, i) => { if (i) add(''); emit(rows, '    '); });
  emit(tail);
  gap();
  if (functions) { emit(functions); gap(); }
  if (cpp) add('int main() {');
  const indent = cpp ? '    ' : '';
  if (adapter.setupLines) {
    emit(adapter.setupLines(lang, setup, valueLines), indent);
  } else {
    emit(valueLines(lang, values), indent);
    emit((adapter.ring && removed ? ringLines : buildLines)[lang](adapter.name, removed, values.length), indent);
  }
  emit(main, indent);
  if (cpp) { add('    return 0;'); add('}'); }
  return { lines, map, text: lines.join('\n') };
}
