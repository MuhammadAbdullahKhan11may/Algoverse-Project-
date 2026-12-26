/*
 * Insertion Sort on a linked list: take the unsorted nodes one at a time and link each
 * into its place in a growing sorted list. A node that belongs at the end (checked
 * against sortedTail) or at the front is placed in O(1), which makes already sorted and
 * reverse-sorted input O(n); any other node is placed after scanning from sortedHead.
 * Equal values are placed after the ones already sorted, so the sort is stable.
 *
 * Doubly linked lists: taking cur off the unsorted list clears the next node's prev and
 * cur's own next in one guarded step, so cur is fully detached while its place is found and
 * both lists stay valid doubly lists. cur.next is therefore already null when it is
 * appended at the end, and the singly list's `cur.next = null` there is not needed.
 */
import { Run, condition } from '../../execution/Run.js';
import { buildProgram, listFunction, listReturn, withComment } from '../../code/program.js';
import { emitLinks, runLinks } from '../../execution/links.js';
import { describe } from '../../structures/LinkedList.js';
import { ORDERS, adoptSorted, compareBanner, emitAdopt, finishSort, holds, sortMain } from './common.js';

const view = (run) => ({
  pointers: ['sortedHead', 'sortedTail', 'pos', 'cur', 'nextNode'],
  rows: 'sortedHead' in run.v
    ? [
      { label: 'sorted', starts: [run.v.sortedHead.id] },
      ...(run.unsorted !== undefined ? [{ label: 'unsorted', starts: [run.unsorted?.id ?? null] }] : []),
    ]
    : undefined,
  vars: [
    { label: 'cur', value: 'cur' in run.v ? describe(run.v.cur) : '—' },
    { label: 'sortedTail', value: 'sortedTail' in run.v ? describe(run.v.sortedTail) : '—' },
    { label: 'pos', value: 'pos' in run.v ? describe(run.v.pos) : '—' },
    { label: 'comparisons', value: run.counters.comparisons },
  ],
  focus: [run.v.cur, run.v.pos].filter(Boolean).map((node) => node.id),
});

export function insertionSortStates(type, values, order) {
  const ord = ORDERS[order];
  const run = new Run(values, { operation: 'sorting', variant: 'insertion', order, codeCaption: `Insertion Sort (${ord.word})` }, view, type);
  Object.assign(run, { order });
  Object.assign(run.counters, { comparisons: 0, inserted: 0 });
  const watch = (cond) => [
    run.ptr('cur'),
    run.ptr('pos' in run.v ? 'pos' : 'sortedTail'),
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  const moving = () => (run.v.cur ? { [run.v.cur.id]: 'moving' } : {});

  run.step({
    line: 'build',
    title: `Insertion Sort (${ord.word})`,
    summary: 'Ready',
    explanation: `The first node forms a sorted list of one. Every other node is taken off the unsorted list and linked into its place in the sorted list, so the sorted list grows by one node each time. Placing a node only changes ${run.doubly ? 'next and prev' : 'next'} pointers: nothing is shifted, unlike an array.`,
    pointers: ['head'],
    watch: watch(null),
    facts: [{ label: 'Nodes', value: values.length }, { label: 'Order', value: ord.word }],
  });

  const empty = run.v.head === null;
  run.step({
    line: 'checkEmpty',
    title: 'Is the list empty?',
    summary: `head == null → ${empty}`,
    pointers: ['head'],
    explanation: empty ? 'head is null: an empty list is already sorted, so the function returns at once.' : 'head is not null, so there is something to sort.',
    watch: watch(condition('head == null', empty)),
  });
  if (empty) return finishSort(run, { type, name: 'Insertion Sort', headVar: 'head' });

  run.v.sortedHead = run.v.head;
  run.v.sortedTail = run.v.head;
  run.v.cur = run.v.head.next;
  run.unsorted = run.v.cur;
  run.status[run.v.sortedHead.id] = 'partial';
  run.step({
    line: 'init',
    title: 'Split off the first node',
    summary: `sorted: ${run.v.sortedHead.data}; cur = ${describe(run.v.cur)}`,
    explanation: `sortedHead and sortedTail point to the first node (${run.v.sortedHead.data}): one node is always sorted. cur points to the first unsorted node (${describe(run.v.cur)}).`,
    watch: watch(null),
  });
  // doubly: cur is taken off the unsorted list (and detached), so appending it needs no cur.next = null
  const detaches = Boolean(type.links.clearPrev);
  const restPrev = (node, key) => runLinks(run, type.links.clearPrev?.({ node, maybeNull: true, detach: 'cur' }) ?? [], {
    keys: { clearPrev: key, detach: 'curDetach' },
    texts: {
      clearPrev: (v, b, old) => ({ title: 'Detach the unsorted part', explanation: `${node}.prev = null: ${v[node].data} is now the first node of the unsorted list, so it no longer points back to ${old ? old.data : 'null'}.` }),
      detach: (v) => ({ title: `Take ${v.cur.data} off the unsorted list`, explanation: `cur.next = null: ${v.cur.data} no longer points to ${v[node].data}. It is off the unsorted list in both directions, and both lists are valid doubly linked lists while its place is found.` }),
    },
    extra: () => ({ status: moving(), watch: watch(null) }),
  });
  runLinks(run, [...type.links.terminate({ node: 'sortedTail' }), ...(type.links.clearPrev?.({ node: 'cur', maybeNull: true }) ?? [])], {
    keys: { next: 'cut', clearPrev: 'cutPrev' },
    texts: {
      next: () => ({
        title: 'End the sorted list',
        explanation: run.doubly && run.v.cur
          ? `sortedTail.next = null: the sorted list (${run.v.sortedHead.data}) now ends after one node. cur still points back to it, so that link is cleared next.`
          : `sortedTail.next = null: the sorted list (${run.v.sortedHead.data}) now ends after one node, separate from the unsorted list that starts at cur.`,
      }),
    },
    extra: () => ({ watch: watch(null) }),
  });

  while (run.v.cur !== null) {
    const cur = run.v.cur;
    run.v.nextNode = cur.next;
    run.unsorted = run.v.nextNode;
    run.step({
      line: 'saveNext',
      relatedLines: ['loop'],
      title: `Take ${cur.data}`,
      summary: `nextNode = cur.next → ${describe(run.v.nextNode)}`,
      status: moving(),
      // doubly: the unsorted list now starts at nextNode, finished by clearing its prev
      ...(run.doubly && run.v.nextNode ? { linking: true } : {}),
      explanation: `cur is not null, so ${cur.data} is the next node to place. nextNode = cur.next remembers the rest of the unsorted list (${describe(run.v.nextNode)}), because cur's next pointer is about to be overwritten.`,
      watch: watch(null),
    });
    restPrev('nextNode', 'restPrev');

    run.count('comparisons');
    const tail = run.v.sortedTail;
    const atEnd = holds(cur.data, ord.notBefore, tail.data);
    run.step({
      line: 'cmpTail',
      title: 'Compare with the sorted tail',
      summary: `${cur.data} ${ord.notBefore} ${tail.data} → ${atEnd}`,
      status: { ...moving(), [tail.id]: 'comparing' },
      banner: compareBanner('cur', cur.data, ord.notBefore, 'sortedTail', tail.data, atEnd, atEnd ? 'append at the end' : 'not at the end'),
      explanation: atEnd
        ? `${cur.data} ${ord.notBefore} ${tail.data} (the last sorted value), so ${cur.data} belongs at the end of the sorted list. This check takes O(1) and is why an already sorted list costs only O(n).`
        : `${cur.data} ${ord.notBefore} ${tail.data} is false, so ${cur.data} goes somewhere before the last sorted node.`,
      watch: watch(condition(`${cur.data} ${ord.notBefore} ${tail.data}`, atEnd)),
    });

    if (atEnd) {
      runLinks(run, type.links.linkTail({ tail: 'sortedTail', node: 'cur' }), {
        keys: { tailNext: 'appendLink' },
        texts: { tailNext: () => ({ title: 'Append after the tail', explanation: `sortedTail.next = cur: ${tail.data} now points to ${cur.data}.` }) },
        extra: () => ({ status: moving(), watch: watch(null) }),
      });
      if (!detaches) {
        runLinks(run, type.links.terminate({ node: 'cur' }), {
          keys: { next: 'appendEnd' },
          texts: { next: () => ({ title: 'End the sorted list at cur', explanation: `cur.next = null: ${cur.data} is now the last sorted node. The unsorted list is still reachable through nextNode.` }) },
          extra: () => ({ status: moving(), watch: watch(null) }),
        });
      }
      run.v.sortedTail = cur;
      run.step({
        line: 'appendMove',
        title: 'Move sortedTail',
        summary: `sortedTail → ${cur.data}`,
        explanation: `sortedTail = cur: the sorted list now ends at ${cur.data}.${detaches ? ` Its next is already null (it was cleared when ${cur.data} was taken off the unsorted list), so the sorted list ends in null.` : ''}`,
        changedPointers: ['sortedTail'],
        watch: watch(null),
      });
    } else {
      run.count('comparisons');
      const first = run.v.sortedHead;
      const atFront = holds(cur.data, ord.first, first.data);
      run.step({
        line: 'cmpHead',
        title: 'Compare with the sorted head',
        summary: `${cur.data} ${ord.first} ${first.data} → ${atFront}`,
        status: { ...moving(), [first.id]: 'comparing' },
        banner: compareBanner('cur', cur.data, ord.first, 'sortedHead', first.data, atFront, atFront ? 'new first node' : 'goes in the middle'),
        explanation: atFront
          ? `${cur.data} ${ord.first} ${first.data} (the first sorted value), so ${cur.data} becomes the new first node, also in O(1).`
          : `${cur.data} ${ord.first} ${first.data} is false, so ${cur.data} goes between two sorted nodes. A scan from sortedHead finds the node to insert after.`,
        watch: watch(condition(`${cur.data} ${ord.first} ${first.data}`, atFront)),
      });
      if (atFront) {
        runLinks(run, type.links.linkFront({ node: 'cur', head: 'sortedHead', tail: 'sortedTail', nonEmpty: true }), {
          keys: { newNext: 'linkHead', head: 'moveHead' },
          texts: {
            newNext: () => ({ title: 'Point cur at the sorted head', explanation: `cur.next = sortedHead: ${cur.data} now points to ${first.data}.` }),
            head: () => ({ title: 'Move sortedHead', explanation: `sortedHead = cur: the sorted list now starts at ${cur.data}.` }),
          },
          extra: () => ({ status: moving(), watch: watch(null) }),
        });
      } else {
        run.v.pos = run.v.sortedHead;
        run.step({
          line: 'scanStart',
          title: 'Scan the sorted list',
          summary: `pos = sortedHead → ${run.v.pos.data}`,
          status: moving(),
          explanation: `pos = sortedHead: pos walks forward while the value after it is ${ord.keep === '<=' ? 'not larger' : 'not smaller'} than ${cur.data}, so it stops at the node ${cur.data} must follow.`,
          watch: watch(null),
        });
        for (;;) {
          const pos = run.v.pos;
          run.count('comparisons');
          const go = holds(pos.next.data, ord.keep, cur.data);
          const cond = condition(`${pos.next.data} ${ord.keep} ${cur.data}`, go);
          if (!go) {
            run.step({
              line: 'scanCmp',
              title: 'Found the place',
              summary: `${pos.next.data} ${ord.keep} ${cur.data} → false`,
              status: { ...moving(), [pos.next.id]: 'comparing', [pos.id]: 'selected' },
              banner: compareBanner('pos.next', pos.next.data, ord.keep, 'cur', cur.data, false, 'insert here'),
              explanation: `${pos.next.data} ${ord.keep} ${cur.data} is false, so ${cur.data} goes between ${pos.data} and ${pos.next.data}.`,
              watch: watch(cond),
            });
            break;
          }
          run.v.pos = pos.next;
          run.step({
            line: 'scanAdvance',
            relatedLines: ['scanCmp'],
            title: 'Move pos forward',
            summary: `${pos.next.data} ${ord.keep} ${cur.data} → pos = ${pos.next.data}`,
            status: { ...moving(), [pos.next.id]: 'comparing' },
            banner: compareBanner('pos.next', pos.next.data, ord.keep, 'cur', cur.data, false, 'keep scanning'),
            explanation: `${pos.next.data} ${ord.keep} ${cur.data}, so ${cur.data} goes after ${pos.next.data}: pos moves forward.`,
            links: { [pos.id]: 'followed' },
            watch: watch(cond),
          });
        }
        runLinks(run, type.links.linkAfter({ prev: 'pos', node: 'cur' }), {
          keys: { newNext: 'linkMid', prevNext: 'linkPos' },
          texts: {
            newNext: (v) => ({ title: 'Point cur forward', explanation: `cur.next = pos.next: ${cur.data} now points to ${v.cur.next.data}.` }),
            prevNext: (v) => ({ title: 'Link pos to cur', explanation: `pos.next = cur: ${v.pos.data} now points to ${cur.data}, which is in place.` }),
          },
          extra: () => ({ status: moving(), watch: watch(null) }),
        });
        delete run.v.pos;
      }
    }

    run.count('inserted');
    run.status[cur.id] = 'partial';
    run.v.cur = run.v.nextNode;
    delete run.v.nextNode;
    run.step({
      line: 'advance',
      title: 'Next unsorted node',
      summary: `cur = nextNode → ${describe(run.v.cur)}`,
      explanation: `${cur.data} is in place: the sorted list is ${run.list.values(run.v.sortedHead).join(' → ')}. cur = nextNode moves on to ${run.v.cur ? run.v.cur.data : 'null: no unsorted nodes are left'}.`,
      watch: watch(null),
    });
  }

  delete run.unsorted;
  run.step({
    line: 'loop',
    title: 'All nodes placed',
    summary: 'cur is null → done',
    explanation: run.doubly
      ? 'cur is null, so every node has been placed. head and tail are taken from sortedHead and sortedTail.'
      : 'cur is null, so every node has been placed. sortedHead is returned and main stores it in head.',
    watch: watch(condition('cur != null', false)),
  });
  if (run.doubly) adoptSorted(run, watch);
  else run.v.head = run.v.sortedHead;
  return finishSort(run, { type, name: 'Insertion Sort', headVar: 'head' });
}

export function insertionSortCode(type, lang, values, order) {
  const ord = ORDERS[order];
  const cpp = lang === 'cpp';
  const sh = cpp ? 'sortedHead' : 'sorted_head';
  const st = cpp ? 'sortedTail' : 'sorted_tail';
  const nn = cpp ? 'nextNode' : 'next_node';
  return buildProgram(lang, type, values, {
    functions(add) {
      if (cpp) {
        add(`// Insertion Sort (${ord.word}): link each node into its place in a growing sorted list`);
        add(listFunction(lang, type, 'insertionSort'));
        add('    if (head == nullptr) {', 'checkEmpty');
        add(`        ${listReturn(lang, type)}`);
        add('    }');
        add(withComment(lang, `    Node* ${sh} = head;`, 'the first node is a sorted list of one'), 'init');
        add(`    Node* ${st} = head;`, 'init');
        add(withComment(lang, '    Node* cur = head->next;', 'the first unsorted node'), 'init');
      } else {
        add(listFunction(lang, type, 'insertion_sort'));
        add(`    """Insertion Sort (${ord.word}): link each node into its place in a growing sorted list."""`);
        add('    if head is None:', 'checkEmpty');
        add(`        ${listReturn(lang, type)}`);
        add(withComment(lang, `    ${sh} = head`, 'the first node is a sorted list of one'), 'init');
        add(`    ${st} = head`, 'init');
        add(withComment(lang, '    cur = head.next', 'the first unsorted node'), 'init');
      }
      emitLinks(lang, add, '    ', type.links.terminate({ node: st }), { keys: { next: 'cut' } });
      emitLinks(lang, add, '    ', type.links.clearPrev?.({ node: 'cur', maybeNull: true }) ?? [], { keys: { clearPrev: 'cutPrev' } });
      if (cpp) {
        add('    while (cur != nullptr) {', 'loop');
        add(withComment(lang, `        Node* ${nn} = cur->next;`, 'the rest of the unsorted list'), 'saveNext');
        emitLinks(lang, add, '        ', type.links.clearPrev?.({ node: nn, maybeNull: true, detach: 'cur' }) ?? [], { keys: { clearPrev: 'restPrev', detach: 'curDetach' } });
        add(withComment(lang, `        if (cur->data ${ord.notBefore} ${st}->data) {`, 'belongs at the end: O(1)'), 'cmpTail');
      } else {
        add('    while cur is not None:', 'loop');
        add(withComment(lang, `        ${nn} = cur.next`, 'the rest of the unsorted list'), 'saveNext');
        emitLinks(lang, add, '        ', type.links.clearPrev?.({ node: nn, maybeNull: true, detach: 'cur' }) ?? [], { keys: { clearPrev: 'restPrev', detach: 'curDetach' } });
        add(withComment(lang, `        if cur.data ${ord.notBefore} ${st}.data:`, 'belongs at the end: O(1)'), 'cmpTail');
      }
      emitLinks(lang, add, '            ', type.links.linkTail({ tail: st, node: 'cur' }), { keys: { tailNext: 'appendLink' } });
      if (!type.links.clearPrev) emitLinks(lang, add, '            ', type.links.terminate({ node: 'cur' }), { keys: { next: 'appendEnd' } });
      if (cpp) {
        add(`            ${st} = cur;`, 'appendMove');
        add(withComment(lang, `        } else if (cur->data ${ord.first} ${sh}->data) {`, 'new first node: O(1)'), 'cmpHead');
      } else {
        add(`            ${st} = cur`, 'appendMove');
        add(withComment(lang, `        elif cur.data ${ord.first} ${sh}.data:`, 'new first node: O(1)'), 'cmpHead');
      }
      emitLinks(lang, add, '            ', type.links.linkFront({ node: 'cur', head: sh, tail: st, nonEmpty: true }), { keys: { newNext: 'linkHead', head: 'moveHead' } });
      if (cpp) {
        add(withComment(lang, '        } else {', 'in the middle: find the node to insert after'));
        add(`            Node* pos = ${sh};`, 'scanStart');
        add(`            while (pos->next->data ${ord.keep} cur->data) {`, 'scanCmp');
        add('                pos = pos->next;', 'scanAdvance');
        add('            }');
      } else {
        add(withComment(lang, '        else:', 'in the middle: find the node to insert after'));
        add(`            pos = ${sh}`, 'scanStart');
        add(`            while pos.next.data ${ord.keep} cur.data:`, 'scanCmp');
        add('                pos = pos.next', 'scanAdvance');
      }
      emitLinks(lang, add, '            ', type.links.linkAfter({ prev: 'pos', node: 'cur' }), { keys: { newNext: 'linkMid', prevNext: 'linkPos' } });
      if (cpp) {
        add('        }');
        add(`        cur = ${nn};`, 'advance');
        add('    }');
        if (type.keepsTail) emitAdopt(lang, add, type, sh, st);
        else add(`    return ${sh};`);
        add('}');
      } else {
        add(`        cur = ${nn}`, 'advance');
        if (type.keepsTail) emitAdopt(lang, add, type, sh, st);
        else add(`    return ${sh}`);
      }
    },
    main: sortMain('insertionSort', 'insertion_sort')(lang, type),
  });
}
