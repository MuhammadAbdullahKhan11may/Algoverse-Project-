/*
 * Traversal of a circular list. A ring has no null to stop at: the walk starts at head,
 * visits a node, follows next, and stops when it is back at head. That is a do-while loop
 * (Python: `while True` ... `if cur is head: break`), and an empty list (head is null) has to
 * be checked first. Written once for every circular type; the list type only supplies the
 * node and helper code (see phase 3/circularSingly.js).
 *
 * The backward walk of a doubly ring is the same loop with other names (WALKS): it starts at
 * tail, follows prev and stops when it is back at tail.
 */
import { Run, condition } from '../../execution/Run.js';
import { buildProgram, withComment } from '../../code/program.js';
import { describe } from '../../structures/LinkedList.js';

const WALKS = {
  forward: { from: 'head', field: 'next', ends: ['first', 'last'], step: 1, name: 'Forward', fn: ['traverse', 'traverse'] },
  backward: { from: 'tail', field: 'prev', ends: ['last', 'first'], step: -1, name: 'Backward', fn: ['traverseBackward', 'traverse_backward'] },
};

const view = (run) => ({
  pointers: ['head', 'cur'],
  positions: true,
  vars: [
    { label: 'cur', value: run.v.cur === undefined ? '—' : describe(run.v.cur) },
    { label: 'position', value: run.v.cur ? run.pos : '—' },
    { label: 'visited', value: run.counters.visited ?? 0 },
  ],
  focus: run.v.cur ? [run.v.cur.id] : [],
});

export function circularTraversalStates(type, values, variant = 'forward') {
  const { from, field, ends: [near, far], step, name } = WALKS[variant];
  const forward = variant === 'forward';
  const run = new Run(values, { operation: 'traversal', variant, codeCaption: `Circular ${variant} traversal` }, view, type);
  const n = values.length;
  const start = forward ? 0 : n - 1; // position of the node the walk starts at and comes back to
  const watch = (cond) => [
    run.ptr('cur'),
    { label: 'cur.data', value: run.v.cur ? run.v.cur.data : '—' },
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  run.pos = Math.max(start, 0);
  run.counters.visited = 0;

  run.step({
    line: 'build',
    title: `Circular ${name} Traversal`,
    summary: 'Ready',
    explanation: n && !forward
      ? `The list is a ring of ${n} node${n === 1 ? '' : 's'} linked both ways: tail points to the last node (${values[n - 1]}), and the first node (${values[0]}, head) points back to tail instead of null. A walk along prev never meets null, so it has to stop when it is back at tail.`
      : n
      ? `The list is a ring of ${n} node${n === 1 ? '' : 's'}: head points to the first node (${values[0]}), and the last node (${values[n - 1]}, tail) points back to head instead of null. A walk along next never meets null, so it has to stop when it is back at head.`
      : 'The list is empty: head is null. There is no ring to walk, so the traversal checks for this first and stops at once.',
    watch: watch(null),
    facts: [{ label: 'Nodes', value: n }, { label: from, value: describe(run.v[from]) }],
  });

  const empty = run.v.head === null;
  const isEmpty = condition(`${from} == null`, empty);
  run.step({
    line: 'checkEmpty',
    title: 'Is the list empty?',
    summary: `${from} == null → ${empty}`,
    explanation: empty
      ? `${from} is null: the list has no nodes, so there is nothing to visit.`
      : `${from} is not null, so the ring has at least one node. The loop below runs its body before testing, so the ${near} node is visited before cur is compared with ${from}.`,
    watch: watch(isEmpty),
    facts: [{ label: 'Condition', value: `${isEmpty.text} is ${empty}`, tone: isEmpty.tone }],
  });

  if (empty) {
    run.step({
      line: 'emptyEnd',
      phase: 'complete',
      title: 'Traversal complete',
      summary: 'Nothing to visit',
      outcome: 'complete',
      explanation: 'The empty list was traversed: no nodes were visited and the function returns.',
      watch: watch(isEmpty),
      facts: [{ label: 'Visited', value: 0 }, { label: 'Output', value: '(nothing)' }],
      result: { values: [] },
    });
    return run.finish();
  }

  run.v.cur = run.v[from];
  run.step({
    line: 'init',
    title: `Start at ${from}`,
    summary: `cur = ${from} → ${run.v.cur.data}`,
    explanation: `cur = ${from}: the walk starts at the ${near} node, ${run.v.cur.data}. ${from} itself never moves: it is the mark the walk must come back to.`,
    watch: watch(null),
    facts: [{ label: 'cur', value: describe(run.v.cur) }],
  });

  for (;;) {
    const node = run.v.cur;
    run.count('visited');
    run.status[node.id] = 'current';
    run.output += `${run.output ? ' ' : ''}${node.data}`;
    run.step({
      line: 'visit',
      title: `Visit position ${run.pos}`,
      summary: `Visit position ${run.pos} → ${node.data}`,
      explanation: run.pos === start
        ? `The loop body runs first: cur is at ${from} (position ${start}), so it prints ${node.data}.`
        : `cur is not ${from}, so the loop went round again: cur is at position ${run.pos} and prints ${node.data}.`,
      banner: { kind: 'text', text: `visit ${node.data}`, tone: 'info' },
      watch: watch(null),
      facts: [{ label: 'Position', value: run.pos }, { label: 'cur.data', value: node.data }],
    });

    const nextNode = node[field];
    run.status[node.id] = 'visited';
    run.v.cur = nextNode;
    run.pos += step;
    const back = nextNode === run.v[from];
    if (back && !forward) run.pos = start;
    const cond = condition(`cur != ${from}`, !back);
    run.step({
      line: 'advance',
      relatedLines: ['loop'],
      title: back ? `Back at ${from}` : `Follow ${field}`,
      summary: `cur = cur.${field} → ${nextNode.data}${back ? ` (${from})` : ''}`,
      explanation: back
        ? `cur = cur.${field}: ${node.data} is the ${far} node${n === 1 ? ` and also the ${near}: its ${field} points to itself` : `, and its ${field} points back to ${from} (${nextNode.data})`}. cur is ${from} again, so cur != ${from} is false.`
        : `cur = cur.${field}: the ${field} field of ${node.data} points to ${nextNode.data}. cur != ${from}, so the loop will go round again.`,
      [forward ? 'links' : 'prevLinks']: { [node.id]: 'followed' },
      watch: watch(cond),
      facts: [{ label: 'Left', value: node.data }, { label: 'cur now', value: nextNode.data }, { label: 'Loop condition', value: `${cond.text} is ${cond.result}`, tone: cond.tone }],
    });
    if (back) break;
  }

  const end = condition(`cur != ${from}`, false);
  run.step({
    line: 'loop',
    title: 'Ring completed',
    summary: `cur == ${from} → loop ends`,
    explanation: `cur is ${from} again, so the loop stops. All ${n} node${n === 1 ? ' was' : 's were'} visited exactly once, going round the ring from ${from}. Without this test the walk would go round for ever.`,
    watch: watch(end),
    facts: [{ label: 'Loop condition', value: `${end.text} is false`, tone: 'is-false' }],
  });

  run.step({
    line: 'end',
    phase: 'complete',
    title: 'Traversal complete',
    summary: 'Traversal complete',
    outcome: 'complete',
    explanation: `Circular ${variant} traversal visited ${n} node${n === 1 ? '' : 's'}: ${(forward ? values : [...values].reverse()).join(' → ')}${forward ? '' : ', the forward order reversed'}. It followed ${n} ${field} pointer${n === 1 ? '' : 's'}; the last one led back to ${from}.`,
    watch: watch(end),
    facts: [{ label: 'Visited', value: n }, { label: 'Output', value: run.output }],
    result: { values: run.list.values(run.v.head) },
  });
  return run.finish();
}

export function circularTraversalCode(type, lang, values, variant = 'forward') {
  const { from, field, ends: [near], fn: [fnCpp, fnPy] } = WALKS[variant];
  return buildProgram(lang, type, values, {
    functions(add) {
      if (lang === 'cpp') {
        add(`// Circular ${variant} traversal: visit every node once, from ${from} round the ring back to ${from}`);
        add(`void ${fnCpp}(Node* ${from}) {`);
        add(withComment(lang, `    if (${from} == nullptr) {`, 'empty list: nothing to visit'), 'checkEmpty');
        add('        cout << endl;', 'emptyEnd');
        add('        return;', 'emptyEnd');
        add('    }');
        add(withComment(lang, `    Node* cur = ${from};`, `start at the ${near} node`), 'init');
        add('    do {');
        add(withComment(lang, '        cout << cur->data << " ";', 'visit the current node'), 'visit');
        add(withComment(lang, `        cur = cur->${field};`, `follow the ${field} pointer`), 'advance');
        add(withComment(lang, `    } while (cur != ${from});`, `back at ${from}: every node was visited`), 'loop');
        add('    cout << endl;', 'end');
        add('}');
      } else {
        add(`def ${fnPy}(${from}):`);
        add(`    """Circular ${variant} traversal: visit every node once, from ${from} round the ring back to ${from}."""`);
        add(withComment(lang, `    if ${from} is None:`, 'empty list: nothing to visit'), 'checkEmpty');
        add('        print()', 'emptyEnd');
        add('        return', 'emptyEnd');
        add(withComment(lang, `    cur = ${from}`, `start at the ${near} node`), 'init');
        add(withComment(lang, '    while True:', 'the body runs before the test (a do-while loop)'));
        add(withComment(lang, '        print(cur.data, end=" ")', 'visit the current node'), 'visit');
        add(withComment(lang, `        cur = cur.${field}`, `follow the ${field} pointer`), 'advance');
        add(withComment(lang, `        if cur is ${from}:`, `back at ${from}: every node was visited`), 'loop');
        add('            break', 'loop');
        add('    print()', 'end');
      }
    },
    main(add, ind) {
      add(`${ind}${lang === 'cpp' ? `${fnCpp}(${from});` : `${fnPy}(${from})`}`, 'call');
    },
  });
}
