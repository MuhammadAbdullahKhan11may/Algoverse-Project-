/*
 * Builds complete, runnable C++ and Python programs for a linked-list operation.
 *
 * Every executable line can carry one or more keys ('init', 'loop', 'linkNew', ...).
 * Execution states refer to keys only; each language builds its own key -> line-number
 * map, so C++ and Python never share line numbers. Output shape matches the Array
 * module: { lines, map, text }, read by the shared CodeViewer.
 *
 * A program is: the list type's node definition, the operation's function(s), the
 * type's helpers (build, print, free), then main with the user's values. The node
 * definition and helpers come from the list-type adapter (e.g. phase 1/singly.js),
 * so a doubly or circular list changes them without touching the operations.
 */

const PER_LINE = 10;

export function writer() {
  const lines = [];
  const map = {};
  const add = (text, keys) => {
    lines.push(text);
    [].concat(keys ?? []).forEach((key) => (map[key] ||= []).push(lines.length));
  };
  return { lines, map, add };
}

/* Language vocabulary shared by every code builder. */
export const LANG = {
  cpp: {
    nul: 'nullptr',
    isNull: (x) => `${x} == nullptr`,
    notNull: (x) => `${x} != nullptr`,
    same: (a, b) => `${a} == ${b}`,
    notSame: (a, b) => `${a} != ${b}`,
    field: (x, f) => `${x}->${f}`,
    comment: (text) => `// ${text}`,
    stmt: (text) => `${text};`,
  },
  python: {
    nul: 'None',
    isNull: (x) => `${x} is None`,
    notNull: (x) => `${x} is not None`,
    same: (a, b) => `${a} is ${b}`,
    notSame: (a, b) => `${a} is not ${b}`,
    field: (x, f) => `${x}.${f}`,
    comment: (text) => `# ${text}`,
    stmt: (text) => text,
  },
};

/* Appends `  // comment` (or `  # comment`) when a comment is given. */
export const withComment = (lang, text, comment) => (comment ? `${text}  ${LANG[lang].comment(comment)}` : text);

function valueLines(lang, values) {
  const groups = [];
  for (let i = 0; i < values.length; i += PER_LINE) groups.push(values.slice(i, i + PER_LINE));
  if (!groups.length) return [lang === 'cpp' ? '    vector<int> values = {};' : 'values = []'];
  const head = lang === 'cpp' ? '    vector<int> values = {' : 'values = [';
  const close = lang === 'cpp' ? '};' : ']';
  return groups.map((g, gi) => (gi === 0 ? head : ' '.repeat(head.length)) + g.join(', ') + (gi === groups.length - 1 ? close : ','));
}

/*
 * type        list-type adapter (provides code.cpp / code.python: prelude + helpers)
 * values      the user's list
 * functions   (add) => void   emits the operation function(s)
 * main        (add, indent) => void   emits the operation's lines inside main, after the list is built
 */
export function buildProgram(lang, type, values, { functions, main }) {
  const { lines, map, add } = writer();
  const parts = type.code[lang];
  parts.prelude(add);
  add('');
  if (lang === 'python') add('');
  functions(add);
  add('');
  if (lang === 'python') add('');
  parts.helpers(add);
  add('');
  if (lang === 'python') add('');
  if (lang === 'cpp') {
    add('int main() {');
    valueLines(lang, values).forEach((line) => add(line, 'values'));
    if (parts.build) parts.build(add, '    ');
    else add('    Node* head = buildList(values);', 'build');
    main(add, '    ');
    add('    freeList(head);');
    add('    return 0;');
    add('}');
  } else {
    valueLines(lang, values).forEach((line) => add(line, 'values'));
    if (parts.build) parts.build(add, '');
    else add('head = build_list(values)', 'build');
    main(add, '');
  }
  return { lines, map, text: lines.join('\n') };
}

/*
 * Signature, return and call of an operation that can change the list's first or last
 * node. A singly list passes head in and returns the new head: head = f(head). A list
 * that keeps a tail pointer (type.keepsTail) updates head and tail together: C++ takes
 * both by reference, Python returns both (head, tail = f(head, tail)).
 * params / args: extra parameters, e.g. [{ cpp: 'int value', python: 'value' }] / ['value'].
 * { ends: false }: the operation never changes head or tail (a middle position has a node
 * on each side), so a tail-keeping list just passes head in: f(head, ...), no return.
 */
export function listFunction(lang, type, name, params = [], { ends = true } = {}) {
  const extra = params.map((p) => p[lang]);
  if (type.keepsTail && !ends) {
    return lang === 'cpp' ? `void ${name}(${['Node* head', ...extra].join(', ')}) {` : `def ${name}(${['head', ...extra].join(', ')}):`;
  }
  if (lang === 'cpp') {
    return type.keepsTail
      ? `void ${name}(${['Node*& head', 'Node*& tail', ...extra].join(', ')}) {`
      : `Node* ${name}(${['Node* head', ...extra].join(', ')}) {`;
  }
  return `def ${name}(${[...(type.keepsTail ? ['head', 'tail'] : ['head']), ...extra].join(', ')}):`;
}

/* The return statement; `end` marks the last line of the function (a void C++ function needs none). */
export function listReturn(lang, type, { end = false, ends = true } = {}) {
  if (!type.keepsTail) return lang === 'cpp' ? 'return head;' : 'return head';
  if (!ends) return end ? null : 'return';
  if (lang === 'cpp') return end ? null : 'return;';
  return 'return head, tail';
}

export function listCall(lang, type, name, args = [], { ends = true } = {}) {
  if (type.keepsTail && !ends) return `${name}(${['head', ...args].join(', ')})${lang === 'cpp' ? ';' : ''}`;
  if (type.keepsTail) {
    const call = `${name}(${['head', 'tail', ...args].join(', ')})`;
    return lang === 'cpp' ? `${call};` : `head, tail = ${call}`;
  }
  const call = `${name}(${['head', ...args].join(', ')})`;
  return lang === 'cpp' ? `head = ${call};` : `head = ${call}`;
}

/* The line in main that prints the resulting list. */
export const printCall = (lang, type) => type.code[lang].printCall ?? (lang === 'cpp' ? 'printList(head);' : 'print_list(head)');
