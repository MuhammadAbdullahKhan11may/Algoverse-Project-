/*
 * Linked-list deletion at the beginning (position 0), at the end (position n - 1) or at
 * an internal position (1 to n - 2, a node with a node on each side). The shared part
 * is the algorithm: find the node before the one to remove, unlink it, free it. The
 * unlinking writes come from the list-type adapter (unlinkFront / terminate / unlinkAfter).
 * A list that keeps a tail pointer (type.keepsTail) deletes at the end with
 * type.links.unlinkBack and no walk; one that keeps a tail but has no prev links (circular
 * singly, type.links.unlinkLast) still walks to the node before tail. Empty lists are rejected by validation; the code
 * still guards against them.
 */
import { Run, condition } from '../execution/Run.js';
import { LANG, buildProgram, listCall, listFunction, listReturn, printCall, withComment } from '../code/program.js';
import { emitLinks, runLinks } from '../execution/links.js';
import { describe } from '../structures/LinkedList.js';
import { listOutput, listText } from './insertion.js';

const view = (run) => ({
  pointers: ['head', 'temp', 'prev', 'last', 'target'],
  positions: true,
  vars: [
    ...(run.variant === 'middle' ? [{ label: 'position', value: run.position }, { label: 'i', value: run.i ?? '—' }] : []),
    ...(run.variant !== 'beginning' && run.v.prev !== undefined ? [{ label: 'prev', value: describe(run.v.prev) }] : []),
    ...['temp', 'last', 'target'].filter((k) => k in run.v).map((k) => ({ label: k, value: describe(run.v[k]) })),
    { label: 'nodes', value: run.list.registry.size },
  ],
  focus: [run.v.prev, run.v.temp, run.v.last, run.v.target].filter(Boolean).map((node) => node.id),
});

const TITLES = { beginning: 'Delete at Beginning', end: 'Delete at End', middle: 'Delete at Middle' };
/* Whether deleting at the end can step back from tail (needs prev links). */
const stepsBack = (type) => Boolean(type.keepsTail && type.links.unlinkBack);
const FREE_TEXT = 'C++ releases its memory with delete; in Python the node simply has no references left and the garbage collector reclaims it.';

/* A lone circular node refers to itself, so "no references left" would not be true for it. */
const freeText = (run) => (run.circular ? 'C++ releases its memory with delete; in Python nothing in the list refers to the node any more, so the garbage collector reclaims it.' : FREE_TEXT);

export function deletionStates(type, values, { variant, position }) {
  const n = values.length;
  const at = variant === 'beginning' ? 0 : variant === 'end' ? n - 1 : position;
  const run = new Run(values, {
    operation: 'deletion', variant, position: at,
    codeCaption: `${TITLES[variant]} (position ${at})`,
  }, view, type);
  Object.assign(run, { variant, position: at });
  run.counters.traversed = 0;
  const removed = values[at];
  const dbl = run.doubly;
  const ring = run.circular;
  const back = variant === 'end' && stepsBack(type);
  const watch = (cond, names = ['prev', 'head']) => [
    ...names.slice(0, 2).map((name) => run.ptr(name)),
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];

  run.step({
    line: 'build',
    title: TITLES[variant],
    summary: 'Ready',
    explanation: {
      beginning: dbl && ring && n > 1
        ? `The first node (${removed}) will be removed. head moves to the second node (${values[1]}), which must be linked with the last node (${values[n - 1]}) in both directions: head.prev and tail.next. tail gives the last node at once, so the cost does not depend on the list's length.`
        : dbl && !ring
        ? `The first node (${removed}) will be removed. head moves to the second node and that node's prev is cleared (or tail, if the list becomes empty), so the cost does not depend on the list's length.`
        : ring
          ? (n === 1
            ? `The list has a single node (${removed}), which points to itself. Removing it leaves an empty list, so head and tail both become null.`
            : `The first node (${removed}) will be removed. head moves to the second node (${values[1]}), and the last node (${values[n - 1]}) must point to the new head, or it would still lead to the removed node. tail gives the last node at once, so the cost does not depend on the list's length.`)
          : `The first node (${removed}) will be removed. Only head has to change: it moves to the second node, so the cost does not depend on the list's length.`,
      end: back
        ? (n === 1
          ? `The list has a single node (${removed}). Removing it leaves an empty list, so head and tail both become null.`
          : `The last node (${removed}, position ${at}) will be removed. The list keeps a tail pointer, and the last node's prev points to the node before it, so no walk from head is needed.${ring ? ` The new last node and head (${values[0]}) are then linked to each other in both directions.` : ''}`)
        : n === 1
          ? `The list has a single node (${removed}). Removing it leaves an empty list, so head ${ring ? 'and tail both become' : 'becomes'} null.`
          : ring
            ? `The last node (${removed}, position ${at}) will be removed. The node before it must take over as tail and point back to head (${values[0]}). tail names the last node, but no pointer leads backwards from it, so the node before it is found by walking from head.`
            : `The last node (${removed}, position ${at}) will be removed. Its predecessor's next must become null, and the only way to reach the predecessor is to walk from head.`,
      middle: dbl
        ? `The node at position ${at} (${removed}) will be removed. Its predecessor at position ${at - 1} (${values[at - 1]}) and its successor (${values[at + 1]}) must be linked to each other in both directions: prev.next and the successor's prev.${ring ? ' The links that join tail and head are not involved.' : ''}`
        : `The node at position ${at} (${removed}) will be removed. Its predecessor at position ${at - 1} (${values[at - 1]}) must be linked straight to its successor (${values[at + 1]}).${ring ? ' The link from tail back to head is not involved.' : ''}`,
    }[variant],
    watch: watch(null, ['head', 'prev']),
    facts: [{ label: 'Position', value: at }, { label: 'Value', value: removed }, { label: 'Nodes', value: n }],
  });

  if (variant !== 'middle') {
    const cond = condition('head == null', false);
    run.step({
      line: 'checkEmpty',
      title: 'Is the list empty?',
      summary: 'head == null → false',
      explanation: 'head is not null, so there is a node to delete. (On an empty list the function would return straight away.)',
      watch: watch(cond, ['head', 'prev']),
    });
  }

  if (variant === 'beginning') {
    run.v.temp = run.v.head;
    run.status[run.v.temp.id] = 'deleting';
    run.step({
      line: 'select',
      title: 'Remember the first node',
      summary: `temp = head → ${removed}`,
      explanation: `temp = head: temp keeps hold of the first node so it can still be freed after head moves away from it.`,
      watch: watch(null, ['temp', 'head']),
    });
    runLinks(run, type.links.unlinkFront({ head: 'head', tail: 'tail' }), {
      keys: { head: 'moveHead' },
      texts: { head: (v) => ({ title: 'Move head to the second node', explanation: ring
        ? `head = head.next: head now points to ${v.head.data}, which is position 0 from now on. tail (${v.tail.data}) still points to the old first node (${removed}), so the ring has to be closed at the new head next.`
        : `head = head.next: head now points to ${v.head ? v.head.data : 'null'}${v.head ? ', which is position 0 from now on' : ', so the list is empty'}. The old first node is no longer reachable from head, but its own next still points into the list.` }) },
      extra: () => ({ watch: watch(null, ['temp', 'head']) }),
    });
    run.resize(-1);
    freeNode(run, 'temp', watch, ['temp', 'head']);
  } else if (back) {
    run.v.last = run.v.tail;
    run.status[run.v.last.id] = 'deleting';
    run.step({
      line: 'select',
      title: 'Remember the last node',
      summary: `last = tail → ${removed}`,
      explanation: 'last = tail: keep a pointer to the last node, so it can still be freed after tail moves away from it.',
      watch: watch(null, ['last', 'tail']),
    });
    runLinks(run, type.links.unlinkBack({ head: 'head', tail: 'tail' }), {
      extra: () => ({ watch: watch(null, ['last', 'tail']) }),
    });
    run.resize(-1);
    freeNode(run, 'last', watch, ['last', 'tail']);
  } else if (variant === 'end') {
    const single = ring ? run.v.head === run.v.tail : run.v.head.next === null;
    const oneText = ring ? 'head == tail' : 'head.next == null';
    const walkText = ring ? 'prev.next != tail' : 'prev.next.next != null';
    const cond = condition(oneText, single);
    run.step({
      line: 'checkSingle',
      title: 'Is there only one node?',
      summary: `${oneText} → ${single}`,
      explanation: ring
        ? (single
          ? 'head and tail are the same node: it is the only one, so there is no predecessor to update.'
          : 'head and tail are different nodes: the list has at least two, so the node before tail must be found.')
        : single
        ? 'head.next is null: the first node is also the last one, so there is no predecessor to update.'
        : 'head.next is not null: the list has at least two nodes, so the second-last node must be found.',
      watch: watch(cond, ['head', 'prev']),
    });
    if (single) {
      const node = run.v.head;
      run.status[node.id] = 'deleting';
      run.list.free(node);
      run.assignListVariable('head', null);
      if (ring) run.assignListVariable('tail', null);
      run.step({
        line: 'freeSingle',
        relatedLines: ['call'],
        title: 'Free the only node',
        summary: ring ? 'head = null, tail = null' : 'head = null',
        explanation: ring ? `The only node (${removed}) is freed, and head and tail are both set to null: the list is now empty. ${freeText(run)}` : `The only node (${removed}) is freed and the function returns null, which main stores in head: the list is now empty. ${FREE_TEXT}`,
        changedPointers: ring ? ['head', 'tail'] : ['head'],
        watch: watch(null, ['head', 'prev']),
      });
      run.resize(-1);
    } else {
      run.v.prev = run.v.head;
      run.step({
        line: 'init',
        title: 'Start at head',
        summary: `prev = head → ${run.v.prev.data}`,
        explanation: `prev = head: prev walks forward until its next node is the last node, which is when ${ring ? 'prev.next is tail' : 'prev.next.next is null'}.`,
        watch: watch(null),
      });
      const lastNode = ring ? run.v.tail : null;
      while ((ring ? run.v.prev.next : run.v.prev.next.next) !== lastNode) {
        const from = run.v.prev;
        run.v.prev = type.walk.next(from);
        run.count('traversed');
        run.step({
          line: 'advance',
          relatedLines: ['loop'],
          title: 'Move prev forward',
          summary: `prev = prev.next → ${run.v.prev.data}`,
          explanation: ring
            ? `${from.data}.next is ${from.next.data}, not tail (${run.v.tail.data}), so ${from.next.data} is not the last node: prev moves to it.`
            : `${from.data}.next.next is not null (two nodes ahead is ${from.next.next.data}), so ${from.next.data} is not the last node yet: prev moves to ${run.v.prev.data}.`,
          links: { [from.id]: 'followed' },
          watch: watch(condition(walkText, true)),
        });
      }
      run.step({
        line: 'loop',
        title: 'Found the second-last node',
        summary: `prev is second-last (${run.v.prev.data})`,
        explanation: ring
          ? `prev.next is tail, so prev (${run.v.prev.data}) is the node just before the last one (${run.v.tail.data}). It will become the new tail.`
          : `prev.next.next is null, so prev (${run.v.prev.data}) is the second-last node and prev.next (${run.v.prev.next.data}) is the last.`,
        watch: watch(condition(walkText, false)),
      });
      run.v.last = run.v.prev.next;
      run.status[run.v.last.id] = 'deleting';
      run.step({
        line: 'select',
        title: 'Remember the last node',
        summary: `last = ${ring ? 'tail' : 'prev.next'} → ${removed}`,
        explanation: ring
          ? 'last = tail: keep a pointer to the last node, so it can still be freed after prev.next and tail have moved away from it.'
          : 'last = prev.next: keep a pointer to the last node, because prev.next is about to be overwritten.',
        watch: watch(null, ['prev', 'last']),
      });
      if (ring) {
        runLinks(run, type.links.unlinkLast({ prev: 'prev', head: 'head', tail: 'tail' }), {
          keys: { closeRing: 'unlink', tailBack: 'moveTail' },
          extra: () => ({ watch: watch(null, ['prev', 'last']) }),
        });
        run.resize(-1);
      } else runLinks(run, type.links.terminate({ node: 'prev' }), {
        keys: { next: 'unlink' },
        texts: { next: (v) => ({ title: 'Make prev the new last node', explanation: `prev.next = null: ${v.prev.data} now ends the list, so the old last node is no longer reachable from head.` }) },
        extra: () => ({ watch: watch(null, ['prev', 'last']) }),
      });
      freeNode(run, 'last', watch, ['prev', 'last']);
    }
  } else {
    run.v.prev = run.v.head;
    run.i = 0;
    run.step({
      line: 'init',
      title: 'Start at head',
      summary: `prev = head → ${run.v.prev.data}`,
      explanation: `prev = head: prev must stop at position ${at - 1}, just before the node to delete. It starts at position 0 and needs ${at - 1} move${at - 1 === 1 ? '' : 's'}.`,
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
    run.step({
      line: 'loop',
      title: 'prev is in place',
      summary: `prev is at position ${at - 1}`,
      explanation: `i = ${run.i} is not less than ${at - 1}, so the loop stops: prev points to ${run.v.prev.data}, the node before position ${at}.`,
      watch: watch(condition(`${run.i} < ${at - 1}`, false)),
    });
    run.v.target = run.v.prev.next;
    run.status[run.v.target.id] = 'deleting';
    run.step({
      line: 'select',
      title: 'Remember the node to delete',
      summary: `target = prev.next → ${removed}`,
      explanation: `target = prev.next: target points to ${removed}, the node at position ${at}.`,
      watch: watch(null, ['prev', 'target']),
    });
    runLinks(run, type.links.unlinkAfter({ prev: 'prev', target: 'target', tail: 'tail', hasNext: true }), {
      keys: { prevNext: 'bypass' },
      texts: {
        prevNext: (v) => ({
          title: 'Link around the node',
          explanation: dbl
            ? `prev.next = target.next: ${v.prev.data} now points straight to ${v.prev.next.data}. Walking forward from head skips ${removed}, but ${v.prev.next.data} still points back to it, so one more link must change.`
            : `prev.next = target.next: ${v.prev.data} now points straight to ${v.prev.next.data}. Walking from head skips ${removed}, so it is no longer part of the list.`,
        }),
      },
      extra: () => ({ watch: watch(null, ['prev', 'target']) }),
    });
    run.resize(-1);
    freeNode(run, 'target', watch, ['prev', 'target']);
  }

  const result = run.list.values(run.v.head);
  run.output = listOutput(type, run);
  run.step({
    line: 'print',
    relatedLines: ['call'],
    phase: 'complete',
    title: 'Deletion complete',
    summary: 'Deletion complete',
    outcome: 'complete',
    explanation: `${removed} was removed from position ${at}. The list has ${result.length} node${result.length === 1 ? '' : 's'}: ${listText(type, result)}. ${run.list.updates} pointer${run.list.updates === 1 ? ' was' : 's were'} updated; the other nodes stayed where they were in memory.`,
    watch: watch(null, ['head', 'prev']),
    facts: [{ label: 'Removed', value: removed }, { label: 'Pointer updates', value: run.list.updates }, { label: 'Nodes', value: result.length }],
    result: { values: result, removed, position: at },
  });
  return run.finish();
}

function freeNode(run, name, watch, names) {
  const node = run.v[name];
  run.list.free(node);
  delete run.v[name];
  run.step({
    line: 'free',
    title: 'Free the removed node',
    summary: `delete ${name} (${node.data})`,
    explanation: `The removed node (${node.data}) is freed. ${freeText(run)}`,
    watch: watch(null, names),
  });
}

export function deletionCode(type, lang, values, { variant, position }) {
  const L = LANG[lang];
  const cpp = lang === 'cpp';
  const fn = { beginning: ['deleteAtBeginning', 'delete_at_beginning'], end: ['deleteAtEnd', 'delete_at_end'], middle: ['deleteAtPosition', 'delete_at_position'] }[variant][cpp ? 0 : 1];
  const ring = Boolean(type.shape?.circular);
  return buildProgram(lang, type, values, {
    functions(add) {
      const ends = { ends: variant !== 'middle' };
      const docs = type.keepsTail
        ? {
          beginning: 'Deletes the first node (position 0); head changes, and tail too if the list becomes empty',
          end: type.links.unlinkBack
            ? 'Deletes the last node (position n - 1) using the tail pointer; tail changes, and head too if the list becomes empty'
            : 'Deletes the last node (position n - 1); the node before it becomes tail and closes the ring',
          middle: 'Deletes the node at an internal position (1 to n - 2); head and tail do not change',
        }[variant]
        : {
          beginning: 'Deletes the first node (position 0) and returns the new head',
          end: 'Deletes the last node (position n - 1) and returns the head',
          middle: 'Deletes the node at an internal position (1 to n - 2) and returns the head',
        }[variant];
      const sig = variant === 'middle' ? [{ cpp: 'int position', python: 'position' }] : [];
      if (cpp) {
        add(`// ${docs}`);
        add(listFunction(lang, type, fn, sig, ends));
      } else {
        add(listFunction(lang, type, fn, sig, ends));
        add(`    """${docs}."""`);
      }
      const free = (name) => add(withComment(lang, cpp ? `    delete ${name};` : `    del ${name}`, cpp ? 'release its memory' : ring ? 'nothing in the ring refers to it: Python reclaims it' : 'no references remain, so Python frees it'), 'free');
      if (variant !== 'middle') {
        const early = type.keepsTail ? listReturn(lang, type) : cpp ? 'return nullptr;' : 'return None';
        if (cpp) {
          add(withComment(lang, '    if (head == nullptr) {', 'nothing to delete'), 'checkEmpty');
          add(`        ${early}`);
          add('    }');
        } else {
          add(withComment(lang, '    if head is None:', 'nothing to delete'), 'checkEmpty');
          add(`        ${early}`);
        }
      }
      if (variant === 'beginning') {
        add(withComment(lang, cpp ? '    Node* temp = head;' : '    temp = head', 'remember the first node'), 'select');
        emitLinks(lang, add, '    ', type.links.unlinkFront({ head: 'head', tail: 'tail' }), { keys: { head: 'moveHead' }, comments: { head: 'the second node becomes the head' } });
        free('temp');
      } else if (variant === 'end' && stepsBack(type)) {
        add(withComment(lang, cpp ? '    Node* last = tail;' : '    last = tail', 'remember the last node'), 'select');
        emitLinks(lang, add, '    ', type.links.unlinkBack({ head: 'head', tail: 'tail' }));
        free('last');
      } else if (variant === 'end' && ring) {
        const only = 'the only node: the list becomes empty';
        if (cpp) {
          add(withComment(lang, '    if (head == tail) {', only), 'checkSingle');
          ['delete head;', 'head = nullptr;', 'tail = nullptr;'].forEach((line) => add(`        ${line}`, 'freeSingle'));
          add('        return;');
          add('    }');
          add('    Node* prev = head;', 'init');
          add(withComment(lang, '    while (prev->next != tail) {', 'stop at the node before tail'), 'loop');
        } else {
          add(withComment(lang, '    if head is tail:', only), 'checkSingle');
          add('        return None, None', 'freeSingle');
          add('    prev = head', 'init');
          add(withComment(lang, '    while prev.next is not tail:', 'stop at the node before tail'), 'loop');
        }
        add(`        ${type.walk.advance(lang, 'prev')}`, 'advance');
        if (cpp) add('    }');
        add(withComment(lang, cpp ? '    Node* last = tail;' : '    last = tail', 'remember the last node'), 'select');
        emitLinks(lang, add, '    ', type.links.unlinkLast({ prev: 'prev', head: 'head', tail: 'tail' }), { keys: { closeRing: 'unlink', tailBack: 'moveTail' } });
        free('last');
      } else if (variant === 'end') {
        if (cpp) {
          add(withComment(lang, '    if (head->next == nullptr) {', 'only one node'), 'checkSingle');
          add('        delete head;', 'freeSingle');
          add(withComment(lang, '        return nullptr;', 'the list is now empty'), 'freeSingle');
          add('    }');
          add('    Node* prev = head;', 'init');
        } else {
          add(withComment(lang, '    if head.next is None:', 'only one node'), 'checkSingle');
          add(withComment(lang, '        return None', 'the only node is dropped: the list is now empty'), 'freeSingle');
          add('    prev = head', 'init');
        }
        const cond = type.walk.cond(lang, L.field(L.field('prev', 'next'), 'next'));
        add(withComment(lang, cpp ? `    while (${cond}) {` : `    while ${cond}:`, 'stop at the second-last node'), 'loop');
        add(`        ${type.walk.advance(lang, 'prev')}`, 'advance');
        if (cpp) add('    }');
        add(withComment(lang, cpp ? '    Node* last = prev->next;' : '    last = prev.next', 'remember the last node'), 'select');
        emitLinks(lang, add, '    ', type.links.terminate({ node: 'prev' }), { keys: { next: 'unlink' }, comments: { next: 'prev becomes the last node' } });
        free('last');
      } else {
        add(cpp ? '    Node* prev = head;' : '    prev = head', 'init');
        add(withComment(lang, cpp ? '    for (int i = 0; i < position - 1; i++) {' : '    for i in range(position - 1):', 'stop at the node before the position'), 'loop');
        add(`        ${type.walk.advance(lang, 'prev')}`, 'advance');
        if (cpp) add('    }');
        add(withComment(lang, cpp ? '    Node* target = prev->next;' : '    target = prev.next', 'the node to delete'), 'select');
        emitLinks(lang, add, '    ', type.links.unlinkAfter({ prev: 'prev', target: 'target', tail: 'tail', hasNext: true }), { keys: { prevNext: 'bypass' }, comments: { prevNext: 'link around the node' } });
        free('target');
      }
      const ret = listReturn(lang, type, { end: true, ...ends });
      if (ret) add(`    ${ret}`);
      if (cpp) add('}');
    },
    main(add, ind) {
      if (variant === 'middle') add(cpp ? `${ind}int position = ${position};` : `position = ${position}`);
      add(`${ind}${listCall(lang, type, fn, variant === 'middle' ? ['position'] : [], { ends: variant !== 'middle' })}`, 'call');
      add(`${ind}${printCall(lang, type)}`, 'print');
    },
  });
}
