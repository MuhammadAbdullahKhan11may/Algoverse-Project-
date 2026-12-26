/*
 * Insertion Sort on a circular list: take the first node off the unsorted ring and splice it
 * into its place in a second ring that is always sorted, until the unsorted ring is empty.
 * As in the linear version, a node that belongs at the end (checked against sortedTail) or at
 * the front is placed in O(1), so sorted and reverse-sorted input is O(n), and equal values go
 * after the ones already placed (stable).
 *
 * Both lists are rings at every settled step. Taking a node off is one procedure (unlink the
 * front node, then point it at itself), and so is every splice; the steps inside a procedure
 * are marked linking. The first node needs no special case: the end splice also starts an
 * empty ring.
 */
import { Run, condition } from '../../../execution/Run.js';
import { buildProgram, listFunction, withComment } from '../../../code/program.js';
import { emitLinks, runLinks } from '../../../execution/links.js';
import { describe } from '../../../structures/LinkedList.js';
import { ORDERS, adoptSorted, compareBanner, emitAdopt, finishSort, holds, sortMain } from '../../sorting/common.js';
import { twoRings } from './rows.js';

const view = (run) => ({
  pointers: ['head', 'sortedHead', 'sortedTail', 'pos', 'cur'],
  rows: 'sortedHead' in run.v
    ? twoRings(run)
    : undefined,
  vars: [
    { label: 'cur', value: 'cur' in run.v ? describe(run.v.cur) : '—' },
    { label: 'sortedTail', value: 'sortedTail' in run.v ? describe(run.v.sortedTail) : '—' },
    { label: 'pos', value: 'pos' in run.v ? describe(run.v.pos) : '—' },
    { label: 'comparisons', value: run.counters.comparisons },
  ],
  focus: [run.v.cur, run.v.pos].filter(Boolean).map((node) => node.id),
});

/* The four procedures, named once for the run and for the code. */
const takeOff = (type) => [...type.links.unlinkFront({ head: 'head', tail: 'tail' }), ...type.links.isolate({ node: 'cur' })];
const atTheEnd = (type, sh, st) => type.links.linkBack({ node: 'cur', head: sh, tail: st });
const atTheFront = (type, sh, st) => type.links.linkFront({ node: 'cur', head: sh, tail: st, nonEmpty: true });
const between = (type) => type.links.linkAfter({ prev: 'pos', node: 'cur' });

/* Code keys of their writes (headPrev, isolatePrev, newPrev and nextPrev: doubly ring only). */
const TAKE_KEYS = { clearHead: 'takeEmpty', clearTail: 'takeEmpty', head: 'takeHead', headPrev: 'takeBack', ringClose: 'takeClose', isolatePrev: 'takeOffPrev', isolate: 'takeOff' };
const END_KEYS = { emptyHead: 'appendFirst', newNext: 'appendNext', newPrev: 'appendPrev', tailNext: 'appendLink', headPrev: 'appendBack', moveTail: 'appendMove' };
const FRONT_KEYS = { newNext: 'frontNext', newPrev: 'frontPrev', tailNext: 'frontLink', headPrev: 'frontBack', head: 'frontMove' };
const MID_KEYS = { newNext: 'midNext', newPrev: 'midPrev', nextPrev: 'midBack', prevNext: 'midLink' };

export function circularInsertionSortStates(type, values, order) {
  const ord = ORDERS[order];
  const run = new Run(values, { operation: 'sorting', variant: 'insertion', order, codeCaption: `Insertion Sort (${ord.word})` }, view, type);
  Object.assign(run, { order });
  Object.assign(run.counters, { comparisons: 0, inserted: 0 });
  const watch = (cond) => [
    run.ptr('cur'),
    run.ptr('pos' in run.v ? 'pos' : 'sortedTail'),
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  const ring = (node) => (node ? `${run.list.values(node).join(' → ')} → back to ${node.data}` : 'empty');

  run.step({
    line: 'build',
    title: `Insertion Sort (${ord.word})`,
    summary: 'Ready',
    explanation: `Nodes are taken off the front of the unsorted ring one at a time and spliced into their place in a second ring that is always sorted. Placing a node only changes ${run.doubly ? 'next and prev' : 'next'} pointers: nothing is shifted, unlike an array, and both lists stay rings throughout.`,
    pointers: ['head'],
    watch: watch(null),
    facts: [{ label: 'Nodes', value: values.length }, { label: 'Order', value: ord.word }],
  });

  run.v.sortedHead = null;
  run.v.sortedTail = null;
  run.step({
    line: 'init',
    title: 'Start an empty sorted ring',
    summary: 'sortedHead = sortedTail = null',
    explanation: 'sortedHead and sortedTail describe the sorted ring, which starts empty. Keeping both ends lets a node that belongs at the end or at the front be placed in O(1).',
    watch: watch(null),
  });

  while (run.v.head !== null) {
    run.v.cur = run.v.head;
    const cur = run.v.cur;
    const moving = { [cur.id]: 'moving' };
    run.step({
      line: 'take',
      relatedLines: ['loop'],
      title: `Next node: ${cur.data}`,
      summary: `cur = head → ${cur.data}`,
      status: moving,
      explanation: `head is not null, so there is a node left to place: cur = head (${cur.data}). It is still the first node of the unsorted ring and is taken off next.`,
      watch: watch(condition('head != null', true)),
    });
    runLinks(run, takeOff(type), {
      keys: TAKE_KEYS,
      texts: {
        head: (v) => ({ title: 'Move head on', explanation: `head = head.next: the unsorted ring will start at ${v.head.data}. tail (${v.tail.data}) still points to ${cur.data}, so the ring is closed again next.` }),
        ringClose: (v) => ({ title: `The ring skips ${cur.data}`, explanation: `tail.next = head: ${v.tail.data} now points to ${v.head.data}, so the unsorted ring is ${ring(v.head)}. ${cur.data} still points into it, and the next step clears that.` }),
        isolate: (v, b, old) => ({
          title: `${cur.data} is on its own`,
          explanation: `cur.next = cur: ${old && old !== cur ? `${cur.data} no longer points to ${old.data}; it` : cur.data} points to itself, a ring of one. The unsorted ring is ${v.head ? ring(v.head) : 'now empty (head and tail are null)'}.`,
        }),
      },
      extra: () => ({ status: moving, watch: watch(null) }),
    });

    const last = run.v.sortedTail;
    let atEnd = true;
    if (last === null) {
      run.step({
        line: 'cmpTail',
        title: 'The sorted ring is empty',
        summary: 'sortedTail == null → true',
        status: moving,
        explanation: `sortedTail is null: nothing has been placed yet, so ${cur.data} starts the sorted ring. No comparison is needed, because one node is always sorted.`,
        watch: watch(condition('sortedTail == null', true)),
      });
    } else {
      run.count('comparisons');
      atEnd = holds(cur.data, ord.notBefore, last.data);
      run.step({
        line: 'cmpTail',
        title: 'Compare with the sorted tail',
        summary: `${cur.data} ${ord.notBefore} ${last.data} → ${atEnd}`,
        status: { ...moving, [last.id]: 'comparing' },
        banner: compareBanner('cur', cur.data, ord.notBefore, 'sortedTail', last.data, atEnd, atEnd ? 'append at the end' : 'not at the end'),
        explanation: atEnd
          ? `${cur.data} ${ord.notBefore} ${last.data} (the last sorted value), so ${cur.data} belongs at the end of the sorted ring. This check takes O(1) and is why an already sorted list costs only O(n).`
          : `${cur.data} ${ord.notBefore} ${last.data} is false, so ${cur.data} goes somewhere before the last sorted node.`,
        watch: watch(condition(`${cur.data} ${ord.notBefore} ${last.data}`, atEnd)),
      });
    }

    const placing = { extra: () => ({ status: moving, watch: watch(null) }) };
    if (atEnd) {
      runLinks(run, atTheEnd(type, 'sortedHead', 'sortedTail'), { keys: END_KEYS, ...placing });
    } else {
      const first = run.v.sortedHead;
      run.count('comparisons');
      const atFront = holds(cur.data, ord.first, first.data);
      run.step({
        line: 'cmpHead',
        title: 'Compare with the sorted head',
        summary: `${cur.data} ${ord.first} ${first.data} → ${atFront}`,
        status: { ...moving, [first.id]: 'comparing' },
        banner: compareBanner('cur', cur.data, ord.first, 'sortedHead', first.data, atFront, atFront ? 'new first node' : 'goes in the middle'),
        explanation: atFront
          ? `${cur.data} ${ord.first} ${first.data} (the first sorted value), so ${cur.data} becomes the new first node, also in O(1).`
          : `${cur.data} ${ord.first} ${first.data} is false, so ${cur.data} goes between two sorted nodes. A scan from sortedHead finds the node to insert after.`,
        watch: watch(condition(`${cur.data} ${ord.first} ${first.data}`, atFront)),
      });
      if (atFront) {
        runLinks(run, atTheFront(type, 'sortedHead', 'sortedTail'), {
          keys: FRONT_KEYS,
          texts: { head: (v) => ({ title: 'Move sortedHead', explanation: `sortedHead = cur: the sorted ring now starts at ${cur.data}, and its last node (${v.sortedTail.data}) already points to it.` }) },
          ...placing,
        });
      } else {
        run.v.pos = first;
        run.step({
          line: 'scanStart',
          title: 'Scan the sorted ring',
          summary: `pos = sortedHead → ${first.data}`,
          status: moving,
          explanation: `pos = sortedHead: pos walks forward while the value after it is ${ord.keep === '<=' ? 'not larger' : 'not smaller'} than ${cur.data}. The sorted tail belongs after ${cur.data}, so the scan always stops before it goes round the ring.`,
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
              status: { ...moving, [pos.next.id]: 'comparing', [pos.id]: 'selected' },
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
            status: { ...moving, [pos.next.id]: 'comparing' },
            banner: compareBanner('pos.next', pos.next.data, ord.keep, 'cur', cur.data, false, 'keep scanning'),
            explanation: `${pos.next.data} ${ord.keep} ${cur.data}, so ${cur.data} goes after ${pos.next.data}: pos moves forward.`,
            links: { [pos.id]: 'followed' },
            watch: watch(cond),
          });
        }
        runLinks(run, between(type), {
          keys: MID_KEYS,
          texts: {
            newNext: (v) => ({ title: 'Point cur forward', explanation: `cur.next = pos.next: ${cur.data} now points to ${v.cur.next.data}. The sorted ring does not pass through it yet.` }),
            prevNext: (v) => ({ title: 'Link pos to cur', explanation: `pos.next = cur: ${v.pos.data} now points to ${cur.data}, so the sorted ring passes through it. sortedHead and sortedTail do not change.` }),
          },
          ...placing,
        });
        delete run.v.pos;
      }
    }

    if (last !== null) run.count('inserted');
    run.status[cur.id] = 'partial';
    delete run.v.cur;
    run.step({
      line: 'loop',
      title: `${cur.data} is in place`,
      summary: run.v.head ? `head → ${run.v.head.data}: continue` : 'head == null → done',
      explanation: `The sorted ring is ${ring(run.v.sortedHead)}. ${run.v.head ? `head is ${run.v.head.data}, not null, so the loop takes the next node.` : 'head is null: every node has been moved into the sorted ring, so the loop ends.'}`,
      watch: watch(condition('head != null', run.v.head !== null)),
    });
  }

  if (!values.length) {
    run.step({
      line: 'loop',
      title: 'Nothing to sort',
      summary: 'head == null → done',
      explanation: 'head is null from the start (empty list), so the loop never runs and the list stays empty.',
      watch: watch(condition('head != null', false)),
    });
  }
  adoptSorted(run, watch);
  return finishSort(run, { type, name: 'Insertion Sort', headVar: 'head' });
}

export function circularInsertionSortCode(type, lang, values, order) {
  const ord = ORDERS[order];
  const cpp = lang === 'cpp';
  const sh = cpp ? 'sortedHead' : 'sorted_head';
  const st = cpp ? 'sortedTail' : 'sorted_tail';
  return buildProgram(lang, type, values, {
    functions(add) {
      if (cpp) {
        add(`// Insertion Sort (${ord.word}) of a circular list: splice each node into its place in a sorted ring`);
        add(listFunction(lang, type, 'insertionSort'));
        add(`    Node* ${sh} = nullptr;`, 'init');
        add(`    Node* ${st} = nullptr;`, 'init');
        add('    while (head != nullptr) {', 'loop');
        add(withComment(lang, '        Node* cur = head;', 'the node to place'), 'take');
        add('        // take cur off the unsorted ring: unlink it, then point it at itself');
      } else {
        add(listFunction(lang, type, 'insertion_sort'));
        add(`    """Insertion Sort (${ord.word}) of a circular list: splice each node into its place in a sorted ring."""`);
        add(`    ${sh} = None`, 'init');
        add(`    ${st} = None`, 'init');
        add('    while head is not None:', 'loop');
        add(withComment(lang, '        cur = head', 'the node to place'), 'take');
        add('        # take cur off the unsorted ring: unlink it, then point it at itself');
      }
      emitLinks(lang, add, '        ', takeOff(type), { keys: TAKE_KEYS });
      add(withComment(lang, cpp
        ? `        if (${st} == nullptr || cur->data ${ord.notBefore} ${st}->data) {`
        : `        if ${st} is None or cur.data ${ord.notBefore} ${st}.data:`, 'belongs at the end: O(1)'), 'cmpTail');
      emitLinks(lang, add, '            ', atTheEnd(type, sh, st), { keys: END_KEYS });
      add(withComment(lang, cpp
        ? `        } else if (cur->data ${ord.first} ${sh}->data) {`
        : `        elif cur.data ${ord.first} ${sh}.data:`, 'new first node: O(1)'), 'cmpHead');
      emitLinks(lang, add, '            ', atTheFront(type, sh, st), { keys: FRONT_KEYS });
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
      emitLinks(lang, add, '            ', between(type), { keys: MID_KEYS });
      if (cpp) {
        add('        }');
        add('    }');
      }
      emitAdopt(lang, add, type, sh, st);
      if (cpp) add('}');
    },
    main: sortMain('insertionSort', 'insertion_sort')(lang, type),
  });
}
