/*
 * Linked-list traversal: start at one end and follow links until the walk ends.
 * Forward: from head along next. The walk (which link to follow, where it ends, the loop
 * condition in code) comes from the list-type adapter, so a circular list can end back
 * at head without a second traversal implementation. Backward (types that list it in
 * `traversals`, i.e. doubly linked lists): from tail along prev.
 */
import { Run, condition } from '../execution/Run.js';
import { LANG, buildProgram, withComment } from '../code/program.js';
import { describe } from '../structures/LinkedList.js';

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

export function traversalStates(type, values, variant = 'forward') {
  if (variant === 'backward') return backwardStates(type, values);
  const run = new Run(values, { operation: 'traversal', variant: 'forward', codeCaption: 'Forward traversal' }, view, type);
  const n = values.length;
  const watch = (cond) => [
    run.ptr('cur'),
    { label: 'cur.data', value: run.v.cur ? run.v.cur.data : '—' },
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  run.pos = 0;
  run.counters.visited = 0;

  run.step({
    line: 'build',
    title: 'Forward Traversal',
    summary: 'Ready',
    explanation: n
      ? `The list has ${n} node${n === 1 ? '' : 's'} and head points to the first one (${values[0]}). ${type.shape?.prev
        ? 'There are no indexes to jump to: forward traversal starts at head and follows next pointers, one node at a time, until the pointer is null.'
        : 'A singly linked list has no indexes to jump to: the only way to reach a node is to start at head and follow next pointers, one node at a time, until the pointer is null.'}`
      : 'The list is empty: head is null. Traversal will start at head, find null straight away and stop without visiting anything.',
    watch: watch(null),
    facts: [{ label: 'Nodes', value: n }, { label: 'head', value: describe(run.v.head) }],
  });

  run.v.cur = run.v.head;
  run.step({
    line: 'init',
    title: 'Start at head',
    summary: `cur = head → ${describe(run.v.cur)}`,
    explanation: run.v.cur
      ? `cur = head: the pointer cur starts at the first node, which holds ${run.v.cur.data}. cur is the only extra variable traversal needs.`
      : 'cur = head: head is null, so cur is null too.',
    watch: watch(null),
    facts: [{ label: 'cur', value: describe(run.v.cur) }],
  });

  while (run.v.cur !== null) {
    const node = run.v.cur;
    const cond = condition('cur != null', true);
    run.count('visited');
    run.status[node.id] = 'current';
    run.output += `${run.output ? ' ' : ''}${node.data}`;
    run.step({
      line: 'visit',
      relatedLines: ['loop'],
      title: `Visit position ${run.pos}`,
      summary: `Visit position ${run.pos} → ${node.data}`,
      explanation: `cur is not null (it points to the node at position ${run.pos}), so the loop body runs and prints its data: ${node.data}.`,
      banner: { kind: 'text', text: `cur != null → visit ${node.data}`, tone: 'info' },
      watch: watch(cond),
      facts: [
        { label: 'Position', value: run.pos },
        { label: 'cur.data', value: node.data },
        { label: 'Loop condition', value: `${cond.text} is true`, tone: 'is-true' },
      ],
    });

    const nextNode = type.walk.next(node);
    run.status[node.id] = 'visited';
    run.v.cur = nextNode;
    run.pos += 1;
    run.step({
      line: 'advance',
      title: nextNode ? 'Follow next' : 'Follow next to null',
      summary: `cur = cur.next → ${describe(nextNode)}`,
      explanation: nextNode
        ? `cur = cur.next: the next field of ${node.data} points to the node holding ${nextNode.data}, so cur moves to position ${run.pos}.`
        : `cur = cur.next: ${node.data} is the last node, its next field is null, so cur becomes null.`,
      links: { [node.id]: 'followed' },
      watch: watch(null),
      facts: [{ label: 'Left', value: node.data }, { label: 'cur now', value: describe(nextNode) }],
    });
  }

  const end = condition('cur != null', false);
  run.step({
    line: 'loop',
    title: 'Reached null',
    summary: 'cur is null → loop ends',
    explanation: n
      ? `cur is null, so the condition cur != null is false and the loop stops. All ${n} node${n === 1 ? '' : 's'} were visited exactly once, in order from head.`
      : 'cur is null, so the condition cur != null is false at once and the loop body never runs.',
    watch: watch(end),
    facts: [{ label: 'Loop condition', value: `${end.text} is false`, tone: 'is-false' }],
  });

  run.step({
    line: 'end',
    phase: 'complete',
    title: 'Traversal complete',
    summary: 'Traversal complete',
    outcome: 'complete',
    explanation: n
      ? `Forward traversal visited ${n} node${n === 1 ? '' : 's'}: ${values.join(' → ')}. It followed ${n} next pointer${n === 1 ? '' : 's'}, the last of which was null.`
      : 'The empty list was traversed: no nodes were visited.',
    watch: watch(end),
    facts: [{ label: 'Visited', value: n }, { label: 'Output', value: run.output || '(nothing)' }],
    result: { values: run.list.values(run.v.head) },
  });
  return run.finish();
}

/* Backward traversal of a doubly linked list: cur starts at tail and follows prev. */
function backwardStates(type, values) {
  const run = new Run(values, { operation: 'traversal', variant: 'backward', codeCaption: 'Backward traversal', nullAt: 'start' }, view, type);
  const n = values.length;
  const watch = (cond) => [
    run.ptr('cur'),
    { label: 'cur.data', value: run.v.cur ? run.v.cur.data : '—' },
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  run.pos = n - 1;
  run.counters.visited = 0;
  const reversed = [...values].reverse();

  run.step({
    line: 'build',
    title: 'Backward Traversal',
    summary: 'Ready',
    explanation: n
      ? `The list has ${n} node${n === 1 ? '' : 's'} and tail points to the last one (${values[n - 1]}). Backward traversal starts at tail and follows prev pointers, one node at a time, until the pointer is null. Only a doubly linked list can do this: every node points to the node before it.`
      : 'The list is empty: tail is null. Traversal will start at tail, find null straight away and stop without visiting anything.',
    watch: watch(null),
    facts: [{ label: 'Nodes', value: n }, { label: 'tail', value: describe(run.v.tail) }],
  });

  run.v.cur = run.v.tail;
  run.step({
    line: 'init',
    title: 'Start at tail',
    summary: `cur = tail → ${describe(run.v.cur)}`,
    explanation: run.v.cur
      ? `cur = tail: the pointer cur starts at the last node, which holds ${run.v.cur.data}. The list keeps tail, so no walk from head is needed to get there.`
      : 'cur = tail: tail is null, so cur is null too.',
    watch: watch(null),
    facts: [{ label: 'cur', value: describe(run.v.cur) }],
  });

  while (run.v.cur !== null) {
    const node = run.v.cur;
    const cond = condition('cur != null', true);
    run.count('visited');
    run.status[node.id] = 'current';
    run.output += `${run.output ? ' ' : ''}${node.data}`;
    run.step({
      line: 'visit',
      relatedLines: ['loop'],
      title: `Visit position ${run.pos}`,
      summary: `Visit position ${run.pos} → ${node.data}`,
      explanation: `cur is not null (it points to the node at position ${run.pos}), so the loop body runs and prints its data: ${node.data}.`,
      banner: { kind: 'text', text: `cur != null → visit ${node.data}`, tone: 'info' },
      watch: watch(cond),
      facts: [
        { label: 'Position', value: run.pos },
        { label: 'cur.data', value: node.data },
        { label: 'Loop condition', value: `${cond.text} is true`, tone: 'is-true' },
      ],
    });

    const prevNode = node.prev;
    run.status[node.id] = 'visited';
    run.v.cur = prevNode;
    run.pos -= 1;
    run.step({
      line: 'advance',
      title: prevNode ? 'Follow prev' : 'Follow prev to null',
      summary: `cur = cur.prev → ${describe(prevNode)}`,
      explanation: prevNode
        ? `cur = cur.prev: the prev field of ${node.data} points back to the node holding ${prevNode.data}, so cur moves to position ${run.pos}.`
        : `cur = cur.prev: ${node.data} is the first node (head), its prev field is null, so cur becomes null.`,
      prevLinks: { [node.id]: 'followed' },
      watch: watch(null),
      facts: [{ label: 'Left', value: node.data }, { label: 'cur now', value: describe(prevNode) }],
    });
  }

  const end = condition('cur != null', false);
  run.step({
    line: 'loop',
    title: 'Reached null',
    summary: 'cur is null → loop ends',
    explanation: n
      ? `cur is null, so the condition cur != null is false and the loop stops. All ${n} node${n === 1 ? '' : 's'} were visited exactly once, in order from tail back to head.`
      : 'cur is null, so the condition cur != null is false at once and the loop body never runs.',
    watch: watch(end),
    facts: [{ label: 'Loop condition', value: `${end.text} is false`, tone: 'is-false' }],
  });

  run.step({
    line: 'end',
    phase: 'complete',
    title: 'Traversal complete',
    summary: 'Traversal complete',
    outcome: 'complete',
    explanation: n
      ? `Backward traversal visited ${n} node${n === 1 ? '' : 's'}: ${reversed.join(' → ')}, the forward order reversed. It followed ${n} prev pointer${n === 1 ? '' : 's'}, the last of which was null.`
      : 'The empty list was traversed: no nodes were visited.',
    watch: watch(end),
    facts: [{ label: 'Visited', value: n }, { label: 'Output', value: run.output || '(nothing)' }],
    result: { values: run.list.values(run.v.head), visited: run.list.backChain(run.v.tail).map((node) => node.data) },
  });
  return run.finish();
}

export function traversalCode(type, lang, values, variant = 'forward') {
  if (variant === 'backward') return backwardCode(type, lang, values);
  const cond = type.walk.cond(lang, 'cur');
  const advance = type.walk.advance(lang, 'cur');
  return buildProgram(lang, type, values, {
    functions(add) {
      if (lang === 'cpp') {
        add('// Forward traversal: visit every node from head until the pointer is null');
        add('void traverse(Node* head) {');
        add(withComment(lang, '    Node* cur = head;', 'start at the first node'), 'init');
        add(withComment(lang, `    while (${cond}) {`, 'stop when cur becomes null'), 'loop');
        add(withComment(lang, '        cout << cur->data << " ";', 'visit the current node'), 'visit');
        add(withComment(lang, `        ${advance}`, 'follow the next pointer'), 'advance');
        add('    }');
        add('    cout << endl;', 'end');
        add('}');
      } else {
        add('def traverse(head):');
        add('    """Forward traversal: visit every node from head until the reference is None."""');
        add(withComment(lang, '    cur = head', 'start at the first node'), 'init');
        add(withComment(lang, `    while ${cond}:`, 'stop when cur becomes None'), 'loop');
        add(withComment(lang, '        print(cur.data, end=" ")', 'visit the current node'), 'visit');
        add(withComment(lang, `        ${advance}`, 'follow the next pointer'), 'advance');
        add('    print()', 'end');
      }
    },
    main(add, ind) {
      add(`${ind}${lang === 'cpp' ? 'traverse(head);' : 'traverse(head)'}`, 'call');
    },
  });
}

function backwardCode(type, lang, values) {
  const L = LANG[lang];
  return buildProgram(lang, type, values, {
    functions(add) {
      if (lang === 'cpp') {
        add('// Backward traversal: visit every node from tail until the pointer is null');
        add('void traverseBackward(Node* tail) {');
        add(withComment(lang, '    Node* cur = tail;', 'start at the last node'), 'init');
        add(withComment(lang, `    while (${L.notNull('cur')}) {`, 'stop when cur becomes null'), 'loop');
        add(withComment(lang, '        cout << cur->data << " ";', 'visit the current node'), 'visit');
        add(withComment(lang, '        cur = cur->prev;', 'follow the prev pointer'), 'advance');
        add('    }');
        add('    cout << endl;', 'end');
        add('}');
      } else {
        add('def traverse_backward(tail):');
        add('    """Backward traversal: visit every node from tail until the reference is None."""');
        add(withComment(lang, '    cur = tail', 'start at the last node'), 'init');
        add(withComment(lang, `    while ${L.notNull('cur')}:`, 'stop when cur becomes None'), 'loop');
        add(withComment(lang, '        print(cur.data, end=" ")', 'visit the current node'), 'visit');
        add(withComment(lang, '        cur = cur.prev', 'follow the prev pointer'), 'advance');
        add('    print()', 'end');
      }
    },
    main(add, ind) {
      add(`${ind}${lang === 'cpp' ? 'traverseBackward(tail);' : 'traverse_backward(tail)'}`, 'call');
    },
  });
}
