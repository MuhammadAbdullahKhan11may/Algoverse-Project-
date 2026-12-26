/*
 * Linked-list insertion at the beginning (position 0), at the end (position n) or at a
 * middle position (1 to n - 1). The shared part is the algorithm: create the node, walk
 * to the right place, then link it in. The link surgery itself comes from the
 * list-type adapter (type.links.linkFront / linkTail / linkAfter), so a doubly list
 * adds its prev updates there without a second insertion implementation. A list that
 * keeps a tail pointer (type.keepsTail) inserts at the end with type.links.linkBack and
 * no walk. In a circular list (run.circular) the adapter's writes also keep tail.next = head.
 */
import { Run, condition } from '../execution/Run.js';
import { LANG, buildProgram, listCall, listFunction, listReturn, printCall, withComment } from '../code/program.js';
import { emitLinks, runLinks } from '../execution/links.js';
import { describe } from '../structures/LinkedList.js';

export const printed = (values) => (values.length ? `${values.join(' -> ')} -> null` : 'null');

/* The list as explanations write it, in the type's own print format. */
export const listText = (type, values) => (type.printed ?? printed)(values);

/* What the program's print call outputs for the list in the run. */
export const listOutput = (type, run) => (type.print
  ? type.print(run.list, run.v.head, run.v.tail ?? null)
  : printed(run.list.values(run.v.head)));

const view = (run) => ({
  pointers: ['head', 'newNode', 'cur', 'prev'],
  positions: true,
  place: run.place,
  vars: [
    { label: 'value', value: run.value },
    ...(run.variant === 'middle' ? [{ label: 'position', value: run.position }, { label: 'i', value: run.i ?? '—' }] : []),
    { label: 'newNode', value: run.v.newNode === undefined ? '—' : describe(run.v.newNode) },
    ...(run.variant === 'end' && !run.keepsTail ? [{ label: 'cur', value: run.v.cur === undefined ? '—' : describe(run.v.cur) }] : []),
    ...(run.variant === 'middle' ? [{ label: 'prev', value: run.v.prev === undefined ? '—' : describe(run.v.prev) }] : []),
  ],
  focus: [run.v.newNode, run.v.cur, run.v.prev].filter(Boolean).map((node) => node.id),
});

const TITLES = { beginning: 'Insert at Beginning', end: 'Insert at End', middle: 'Insert at Middle' };

export function insertionStates(type, values, { variant, value, position }) {
  const n = values.length;
  const at = variant === 'beginning' ? 0 : variant === 'end' ? n : position;
  const run = new Run(values, {
    operation: 'insertion', variant, value, position: at,
    codeCaption: `${TITLES[variant]} (${value}${variant === 'middle' ? ` at position ${at}` : ''})`,
  }, view, type);
  Object.assign(run, { variant, value, position: at });
  run.counters.traversed = 0;
  const dbl = run.doubly;
  const ring = run.circular;
  const back = variant === 'end' && type.keepsTail;
  const watch = (cond) => [
    run.ptr('newNode'),
    run.ptr(back ? 'tail' : variant === 'end' ? 'cur' : variant === 'middle' ? 'prev' : 'head'),
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];

  run.step({
    line: 'build',
    title: TITLES[variant],
    summary: 'Ready',
    explanation: {
      beginning: dbl && ring
        ? (n
          ? `${value} will become the new first node (position 0). It goes between the last node (${values[n - 1]}) and the old first node (${values[0]}), so four links change: its own next and prev, tail.next and the old head's prev. Then head moves to it. The list keeps tail, so no walk is needed.`
          : `The list is empty, so ${value} will become its only node: head and tail will both point to it, and its next and prev will point to itself.`)
        : dbl
        ? `${value} will become the new first node (position 0). The new node's next, the old first node's prev (or tail, if the list is empty) and head change, so no other node is touched, however long the list is.`
        : ring
          ? (n
            ? `${value} will become the new first node (position 0). In a ring the last node points to the first, so tail.next (${values[n - 1]}) must change along with the new node's next and head. The list keeps tail, so no walk is needed, however long it is.`
            : `The list is empty, so ${value} will become its only node: head and tail will both point to it, and its next will point to itself.`)
          : `${value} will become the new first node (position 0). Only head and the new node's next pointer change, so no other node is touched, however long the list is.`,
      end: back
        ? (n
          ? `${value} will be linked after the last node (position ${n}). The list keeps a tail pointer, so the last node (${values[n - 1]}) is known at once: no walk from head is needed.${ring ? (dbl ? ` The new node goes between it and head (${values[0]}), linked both ways, to keep the ring closed.` : ` The new last node must point back to head (${values[0]}) to keep the ring closed.`) : ''}`
          : `The list is empty, so ${value} will become its only node: head and tail will both point to it${ring ? `, and its next${dbl ? ' and prev' : ''} will point to itself` : ''}.`)
        : n
          ? `${value} will be linked after the last node (position ${n}). The list keeps no pointer to its last node, so the walk has to start at head and follow next pointers until a node's next is null.`
          : `The list is empty, so ${value} will become its only node.`,
      middle: dbl
        ? `${value} will be inserted at position ${at}, between the nodes now at positions ${at - 1} (${values[at - 1]}) and ${at} (${values[at]}). The walk stops at the node before the position; then four links change: the new node's next and prev, the successor's prev and the predecessor's next.${ring ? ' The links that join tail and head are not involved.' : ''}`
        : `${value} will be inserted at position ${at}, between the nodes now at positions ${at - 1} (${values[at - 1]}) and ${at} (${values[at]}). The walk stops at the node before the position, because that node's next pointer is the one that must change.${ring ? ' The link from tail back to head is not involved.' : ''}`,
    }[variant],
    watch: watch(null),
    facts: [{ label: 'Value', value }, { label: 'Position', value: at }, { label: 'Nodes', value: n }],
  });

  run.v.newNode = run.list.create(value);
  run.status[run.v.newNode.id] = 'new';
  run.place = { [run.v.newNode.id]: at };
  run.step({
    line: 'create',
    title: 'Create the new node',
    summary: `newNode = Node(${value})`,
    explanation: dbl && ring
      ? `A new node is allocated with data ${value}. Its next and prev both start at the node itself, so on its own it is already a ring of one and neither link is ever null. It is not part of the list yet: nothing in the list points to it.`
      : dbl
      ? `A new node is allocated with data ${value}. Its prev and next pointers start as null: it is not part of the list yet, so nothing points to it except the variable newNode.`
      : ring
        ? `A new node is allocated with data ${value}. Its next pointer starts at the node itself, so on its own it is already a ring of one and next is never null. It is not part of the list yet: nothing in the list points to it.`
        : `A new node is allocated with data ${value}. Its next pointer starts as null: it is not part of the list yet, so nothing points to it except the variable newNode.`,
    watch: watch(null),
    facts: [{ label: 'newNode.data', value }, { label: 'newNode.next', value: ring ? 'newNode (itself)' : 'null' }, ...(dbl ? [{ label: 'newNode.prev', value: ring ? 'newNode (itself)' : 'null' }] : [])],
  });

  if (variant === 'beginning') {
    runLinks(run, type.links.linkFront({ node: 'newNode', head: 'head', tail: 'tail' }), {
      keys: { newNext: 'linkNew', head: 'updateHead' },
      texts: {
        newNext: (v) => ({ title: 'Point the new node at head', explanation: `newNode.next = head: the new node now points to the current first node${v.head ? ` (${v.head.data})` : ' (null, the list was empty)'}. The list itself has not changed yet: head still points to the old first node.` }),
        head: (v) => ({ title: 'Move head', explanation: `head = newNode: head now points to ${value}, so ${value} is at position 0 and every other node is one position further from head. No node was moved in memory.${ring ? ` The ring is closed: tail.next is ${v.tail.next.data}, the head${dbl ? `, and head.prev is ${v.head.prev.data}, the tail` : ''}.` : ''}` }),
      },
      extra: () => ({ watch: watch(null) }),
    });
  } else if (back) {
    runLinks(run, type.links.linkBack({ node: 'newNode', head: 'head', tail: 'tail' }), {
      keys: { tailNext: 'linkLast' },
      extra: () => ({ watch: watch(null) }),
    });
  } else if (variant === 'end') {
    const empty = run.v.head === null;
    const cond = condition('head == null', empty);
    run.step({
      line: 'checkEmpty',
      title: 'Is the list empty?',
      summary: `head == null → ${empty}`,
      explanation: empty
        ? 'head is null: the list is empty, so there is no last node to link from. The new node becomes the whole list.'
        : 'head is not null, so the list has a last node to find.',
      watch: watch(cond),
      facts: [{ label: 'Condition', value: `${cond.text} is ${empty}`, tone: cond.tone }],
    });
    if (empty) {
      run.assignListVariable('head', run.v.newNode);
      run.step({
        line: 'emptyReturn',
        relatedLines: ['call'],
        title: 'The new node becomes head',
        summary: 'return newNode',
        explanation: `The function returns newNode and main stores it in head, so the list is now ${value} → null.`,
        changedPointers: ['head'],
        watch: watch(null),
      });
    } else {
      run.v.cur = run.v.head;
      run.step({
        line: 'init',
        title: 'Start at head',
        summary: `cur = head → ${run.v.cur.data}`,
        explanation: `cur = head: the walk to the last node starts at ${run.v.cur.data}.`,
        watch: watch(null),
      });
      walkToLast(run, type, watch);
      runLinks(run, type.links.linkTail({ tail: 'cur', node: 'newNode' }), {
        keys: { tailNext: 'linkLast' },
        texts: { tailNext: (v) => ({ title: 'Link the last node to the new node', explanation: `cur.next = newNode: the old last node (${v.cur.data}) now points to ${value}. The new node's next is already null, so it ends the list.` }) },
        extra: () => ({ watch: watch(null) }),
      });
    }
  } else {
    run.v.prev = run.v.head;
    run.i = 0;
    run.step({
      line: 'init',
      title: 'Start at head',
      summary: `prev = head → ${run.v.prev.data}`,
      explanation: `prev = head: prev must stop at position ${at - 1}, the node just before position ${at}. It starts at position 0 and needs ${at - 1} move${at - 1 === 1 ? '' : 's'}.`,
      watch: watch(null),
    });
    while (run.i < at - 1) {
      const from = run.v.prev;
      run.v.prev = type.walk.next(from);
      run.i += 1;
      run.count('traversed');
      run.step({
        line: 'advance',
        relatedLines: ['loop'],
        title: 'Move prev forward',
        summary: `prev = prev.next → ${run.v.prev.data}`,
        explanation: `i = ${run.i - 1} is less than position - 1 = ${at - 1}, so prev follows next from ${from.data} to ${run.v.prev.data} (position ${run.i}).`,
        links: { [from.id]: 'followed' },
        watch: watch(condition(`${run.i - 1} < ${at - 1}`, true)),
      });
    }
    const stop = condition(`${run.i} < ${at - 1}`, false);
    run.step({
      line: 'loop',
      title: 'prev is in place',
      summary: `prev is at position ${at - 1}`,
      explanation: `i = ${run.i} is not less than ${at - 1}, so the loop stops: prev points to ${run.v.prev.data} at position ${at - 1}. Its next node (${run.v.prev.next.data}) is the one the new node must point to.`,
      watch: watch(stop),
    });
    runLinks(run, type.links.linkAfter({ prev: 'prev', node: 'newNode' }), {
      keys: { newNext: 'linkNew', prevNext: 'linkPrev' },
      texts: {
        newNext: (v) => ({ title: 'Point the new node forward', explanation: `newNode.next = prev.next: the new node now points to ${v.newNode.next.data}, the node at position ${at}. This must happen first: if prev.next were changed first, the rest of the list would be lost.` }),
        prevNext: (v) => ({ title: 'Link prev to the new node', explanation: `prev.next = newNode: ${v.prev.data} now points to ${value}, so the new node sits at position ${at} and the nodes after it are one position further along.` }),
      },
      extra: () => ({ watch: watch(null) }),
    });
  }

  run.resize(1);
  run.place = null;
  delete run.status[run.v.newNode.id];
  run.status[run.v.newNode.id] = 'inserted';
  const result = run.list.values(run.v.head);
  run.output = listOutput(type, run);
  run.step({
    line: 'print',
    relatedLines: ['call'],
    phase: 'complete',
    title: 'Insertion complete',
    summary: 'Insertion complete',
    outcome: 'complete',
    explanation: `${value} is now at position ${at}. The list has ${result.length} node${result.length === 1 ? '' : 's'}: ${listText(type, result)}. ${run.list.updates} pointer${run.list.updates === 1 ? ' was' : 's were'} updated and no existing node was moved or copied.`,
    watch: watch(null),
    facts: [{ label: 'Position', value: at }, { label: 'Pointer updates', value: run.list.updates }, { label: 'Nodes', value: result.length }],
    result: { values: result, position: at },
  });
  return run.finish();
}

/* Walks cur from head to the last node (the node whose next ends the walk). */
function walkToLast(run, type, watch) {
  while (type.walk.next(run.v.cur) !== null) {
    const from = run.v.cur;
    run.v.cur = type.walk.next(from);
    run.count('traversed');
    run.step({
      line: 'advance',
      relatedLines: ['loop'],
      title: 'Move cur forward',
      summary: `cur = cur.next → ${run.v.cur.data}`,
      explanation: `${from.data}'s next is not null, so ${from.data} is not the last node: cur moves on to ${run.v.cur.data}.`,
      links: { [from.id]: 'followed' },
      watch: watch(condition('cur.next != null', true)),
    });
  }
  run.step({
    line: 'loop',
    title: 'Found the last node',
    summary: `cur.next is null → cur is last`,
    explanation: `cur.next is null, so cur (${run.v.cur.data}) is the last node and the loop stops.`,
    watch: watch(condition('cur.next != null', false)),
  });
}

export function insertionCode(type, lang, values, { variant, value, position }) {
  const L = LANG[lang];
  const cpp = lang === 'cpp';
  const fn = { beginning: ['insertAtBeginning', 'insert_at_beginning'], end: ['insertAtEnd', 'insert_at_end'], middle: ['insertAtPosition', 'insert_at_position'] }[variant][cpp ? 0 : 1];
  return buildProgram(lang, type, values, {
    functions(add) {
      const ends = { ends: variant !== 'middle' };
      const docs = type.keepsTail
        ? {
          beginning: 'Inserts value at the beginning (position 0); head changes, and tail too if the list was empty',
          end: 'Inserts value after the last node (position n) using the tail pointer; tail changes, and head too if the list was empty',
          middle: 'Inserts value at a middle position (1 to n - 1); head and tail do not change',
        }[variant]
        : {
          beginning: 'Inserts value at the beginning (position 0) and returns the new head',
          end: 'Inserts value after the last node (position n) and returns the head',
          middle: 'Inserts value at a middle position (1 to n - 1) and returns the head',
        }[variant];
      const sig = [{ cpp: 'int value', python: 'value' }, ...(variant === 'middle' ? [{ cpp: 'int position', python: 'position' }] : [])];
      const starts = type.shape?.circular
        ? `its ${type.shape.prev ? 'prev and next start' : 'next starts'} at itself: a ring of one`
        : `${type.shape?.prev ? 'its prev and next start as' : 'its next starts as'} ${LANG[lang].nul === 'None' ? 'None' : 'null'}`;
      if (cpp) {
        add(`// ${docs}`);
        add(listFunction(lang, type, fn, sig, ends));
        add(withComment(lang, '    Node* newNode = new Node(value);', starts), 'create');
      } else {
        add(listFunction(lang, type, fn, sig, ends));
        add(`    """${docs}."""`);
        add(withComment(lang, '    new_node = Node(value)', starts), 'create');
      }
      const nn = cpp ? 'newNode' : 'new_node';
      if (variant === 'beginning') {
        emitLinks(lang, add, '    ', type.links.linkFront({ node: nn, head: 'head', tail: 'tail' }), {
          keys: { newNext: 'linkNew', head: 'updateHead' },
          comments: { newNext: 'the new node points to the old first node', head: 'the new node becomes the head' },
        });
      } else if (variant === 'end' && type.keepsTail) {
        emitLinks(lang, add, '    ', type.links.linkBack({ node: nn, head: 'head', tail: 'tail' }), { keys: { tailNext: 'linkLast' } });
      } else if (variant === 'end') {
        if (cpp) {
          add('    if (head == nullptr) {', 'checkEmpty');
          add(withComment(lang, '        return newNode;', 'empty list: the new node is the whole list'), 'emptyReturn');
          add('    }');
          add('    Node* cur = head;', 'init');
        } else {
          add('    if head is None:', 'checkEmpty');
          add(withComment(lang, '        return new_node', 'empty list: the new node is the whole list'), 'emptyReturn');
          add('    cur = head', 'init');
        }
        const cond = type.walk.cond(lang, L.field('cur', 'next'));
        add(withComment(lang, cpp ? `    while (${cond}) {` : `    while ${cond}:`, 'stop at the last node'), 'loop');
        add(`        ${type.walk.advance(lang, 'cur')}`, 'advance');
        if (cpp) add('    }');
        emitLinks(lang, add, '    ', type.links.linkTail({ tail: 'cur', node: nn }), {
          keys: { tailNext: 'linkLast' },
          comments: { tailNext: 'the last node now points to the new node' },
        });
      } else {
        add(cpp ? '    Node* prev = head;' : '    prev = head', 'init');
        add(withComment(lang, cpp ? '    for (int i = 0; i < position - 1; i++) {' : '    for i in range(position - 1):', 'stop at the node before the position'), 'loop');
        add(`        ${type.walk.advance(lang, 'prev')}`, 'advance');
        if (cpp) add('    }');
        emitLinks(lang, add, '    ', type.links.linkAfter({ prev: 'prev', node: nn }), {
          keys: { newNext: 'linkNew', prevNext: 'linkPrev' },
          comments: { newNext: 'first: the new node points to the rest of the list', prevNext: 'then: prev points to the new node' },
        });
      }
      const ret = listReturn(lang, type, { end: true, ...ends });
      if (ret) add(`    ${ret}`);
      if (cpp) add('}');
    },
    main(add, ind) {
      const args = variant === 'middle' ? ['value', 'position'] : ['value'];
      const ends = { ends: variant !== 'middle' };
      if (cpp) {
        add(`${ind}int value = ${value};`);
        if (variant === 'middle') add(`${ind}int position = ${position};`);
      } else {
        add(`value = ${value}`);
        if (variant === 'middle') add(`position = ${position}`);
      }
      add(`${ind}${listCall(lang, type, fn, args, ends)}`, 'call');
      add(`${ind}${printCall(lang, type)}`, 'print');
    },
  });
}
