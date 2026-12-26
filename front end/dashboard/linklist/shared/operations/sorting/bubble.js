/*
 * Bubble Sort on a linked list, swapping neighbouring NODES by relinking them.
 * prev -> cur -> nxt -> rest becomes prev -> nxt -> cur -> rest with three pointer
 * writes (type.links.swapAdjacent; six in a doubly list, which also keeps tail). `end` marks where the sorted tail begins; a pass
 * with no swap ends the sort early, which gives the O(n) best case.
 */
import { Run, condition } from '../../execution/Run.js';
import { buildProgram, listFunction, listReturn, withComment } from '../../code/program.js';
import { emitLinks, runLinks } from '../../execution/links.js';
import { describe } from '../../structures/LinkedList.js';
import { ORDERS, compareBanner, finishSort, holds, sortMain } from './common.js';

const view = (run) => ({
  pointers: ['head', 'prev', 'cur', 'nxt', 'end'],
  positions: true,
  vars: [
    { label: 'pass', value: run.counters.passes || '—' },
    { label: 'swapped', value: run.swapped === undefined ? '—' : String(run.swapped) },
    { label: 'end', value: run.v.end === undefined ? '—' : describe(run.v.end) },
    { label: 'comparisons', value: run.counters.comparisons },
    { label: 'node swaps', value: run.counters.swaps },
  ],
  focus: [run.v.cur, run.v.nxt].filter(Boolean).map((node) => node.id),
});

export function bubbleStates(type, values, order) {
  const ord = ORDERS[order];
  const extreme = order === 'asc' ? 'largest' : 'smallest';
  const run = new Run(values, { operation: 'sorting', variant: 'bubble', order, codeCaption: `Bubble Sort (${ord.word})` }, view, type);
  Object.assign(run, { order });
  Object.assign(run.counters, { comparisons: 0, swaps: 0, passes: 0 });
  const watch = (cond) => [
    run.ptr('cur'),
    run.ptr('nxt'),
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  const n = values.length;

  run.step({
    line: 'build',
    title: `Bubble Sort (${ord.word})`,
    summary: 'Ready',
    explanation: `Each pass walks the list comparing neighbouring nodes. When two are out of ${ord.word} order, the NODES are swapped by changing ${run.doubly ? 'six pointers (next and prev)' : 'three next pointers'}; their data is never copied. After every pass the ${extreme} remaining value has reached its final place at the end, which the pointer end marks.`,
    watch: watch(null),
    facts: [{ label: 'Nodes', value: n }, { label: 'Order', value: ord.word }],
  });

  const empty = run.v.head === null;
  run.step({
    line: 'checkEmpty',
    title: 'Is the list empty?',
    summary: `head == null → ${empty}`,
    explanation: empty ? 'head is null: an empty list is already sorted, so the function returns at once.' : 'head is not null, so there is something to sort.',
    watch: watch(condition('head == null', empty)),
  });
  if (empty) return finishSort(run, { type, name: 'Bubble Sort', headVar: 'head' });

  run.v.end = null;
  run.swapped = true;
  run.step({
    line: 'init',
    title: 'Prepare the passes',
    summary: 'end = null, swapped = true',
    explanation: 'end = null: nothing is in its final place yet, so a pass runs until the real end of the list. swapped starts as true so the first pass runs.',
    watch: watch(null),
  });

  while (run.swapped) {
    run.counters.passes += 1;
    run.swapped = false;
    run.v.prev = null;
    run.v.cur = run.v.head;
    delete run.v.nxt;
    run.step({
      line: 'passStart',
      relatedLines: ['passLoop'],
      title: `Pass ${run.counters.passes}`,
      summary: `Pass ${run.counters.passes}: cur = head`,
      explanation: `swapped was true, so pass ${run.counters.passes} starts. swapped is reset to false, prev = null (there is no node before head) and cur = head (${run.v.cur.data}).`,
      watch: watch(condition('swapped', true)),
    });

    while (run.v.cur.next !== run.v.end) {
      run.v.nxt = run.v.cur.next;
      const { cur, nxt } = run.v;
      run.count('comparisons');
      const out = holds(cur.data, ord.out, nxt.data);
      const cond = condition(`${cur.data} ${ord.out} ${nxt.data}`, out);
      run.step({
        line: 'compare',
        relatedLines: ['innerLoop', 'pick'],
        title: out ? 'Out of order' : 'In order',
        summary: `${cur.data} ${ord.out} ${nxt.data} → ${out ? 'swap' : 'keep'}`,
        status: { [cur.id]: 'comparing', [nxt.id]: 'comparing' },
        banner: compareBanner('cur', cur.data, ord.out, 'nxt', nxt.data, out, out ? 'swap the nodes' : 'keep'),
        explanation: out
          ? `cur.next is not end, so nxt = cur.next (${nxt.data}). ${cur.data} ${ord.out} ${nxt.data}: they are out of ${ord.word} order, so the two nodes will swap places.`
          : `cur.next is not end, so nxt = cur.next (${nxt.data}). ${cur.data} ${ord.out} ${nxt.data} is false: this pair is already in order.`,
        watch: watch(cond),
      });

      if (out) {
        const swapping = { [cur.id]: 'swapping', [nxt.id]: 'swapping' };
        runLinks(run, type.links.swapAdjacent({ prev: 'prev', cur: 'cur', nxt: 'nxt', head: 'head', tail: 'tail' }), {
          keys: { curNext: 'relinkCur', nxtNext: 'relinkNxt', head: 'relinkHead', prevNext: 'relinkPrev' },
          texts: {
            curNext: (v) => ({ title: 'Unhook cur', explanation: run.doubly
              ? `cur.next = nxt.next: ${cur.data} now points past ${nxt.data} to ${describe(v.cur.next)}. Walking forward now skips ${nxt.data}; the variable nxt still holds it while the other links are rewritten.`
              : `cur.next = nxt.next: ${cur.data} now points past ${nxt.data} to ${describe(v.cur.next)}. For a moment ${nxt.data} is reachable only through the variable nxt.` }),
            nxtNext: () => ({ title: 'Point nxt back at cur', explanation: `nxt.next = cur: ${nxt.data} now points to ${cur.data}, so the pair reads ${nxt.data} → ${cur.data}.` }),
            head: () => ({ title: 'Update head', explanation: `prev is null (the pair is at the front), so head = nxt: the list now starts ${nxt.data} → ${cur.data}.` }),
            prevNext: (v) => ({ title: 'Link prev to nxt', explanation: `prev.next = nxt: ${v.prev.data} now points to ${nxt.data}. The swap is complete: ${v.prev.data} → ${nxt.data} → ${cur.data}.` }),
          },
          extra: () => ({ status: swapping, watch: watch(null) }),
        });
        run.v.prev = nxt;
        run.swapped = true;
        run.count('swaps');
        run.step({
          line: 'afterSwap',
          title: 'Continue after the swap',
          summary: `prev = nxt, swapped = true`,
          explanation: `prev = nxt (${nxt.data}) and swapped = true. cur still points to ${cur.data}, which has moved one place forward, so it is compared with its new neighbour next.`,
          watch: watch(null),
        });
      } else {
        run.v.prev = cur;
        run.v.cur = nxt;
        run.step({
          line: 'advance',
          title: 'Move forward',
          summary: `prev = cur, cur = nxt → ${nxt.data}`,
          explanation: `No swap: prev = cur (${cur.data}) and cur = nxt (${nxt.data}).`,
          links: { [cur.id]: 'followed' },
          watch: watch(null),
        });
      }
    }

    run.v.end = run.v.cur;
    delete run.v.nxt;
    run.chain('end').forEach((node) => { run.status[node.id] = 'sorted'; });
    run.step({
      line: 'passEnd',
      relatedLines: ['innerLoop'],
      title: `End of pass ${run.counters.passes}`,
      summary: `end = cur → ${run.v.end.data}`,
      explanation: `cur.next is end, so the pass is over. ${run.v.end.data} is the ${extreme} value in the unsorted part and is now in its final place: end = cur, so later passes stop before it.`,
      watch: watch(null),
    });
  }

  run.step({
    line: 'passLoop',
    title: 'No swaps in this pass',
    summary: 'swapped is false → stop',
    explanation: `Pass ${run.counters.passes} made no swap, so every neighbouring pair is in order and the list is sorted. The loop ends${run.counters.passes === 1 ? ' after a single pass: this is the O(n) best case' : ''}.`,
    watch: watch(condition('swapped', false)),
  });
  return finishSort(run, { type, name: 'Bubble Sort', headVar: 'head', extra: ` ${run.counters.swaps} node swap${run.counters.swaps === 1 ? '' : 's'} in ${run.counters.passes} pass${run.counters.passes === 1 ? '' : 'es'}.` });
}

export function bubbleCode(type, lang, values, order) {
  const ord = ORDERS[order];
  const cpp = lang === 'cpp';
  const extreme = order === 'asc' ? 'largest' : 'smallest';
  return buildProgram(lang, type, values, {
    functions(add) {
      if (cpp) {
        add(`// Bubble Sort (${ord.word}) that swaps neighbouring nodes by relinking them`);
        add(listFunction(lang, type, 'bubbleSort'));
        add('    if (head == nullptr) {', 'checkEmpty');
        add(`        ${listReturn(lang, type)}`);
        add('    }');
        add(withComment(lang, '    Node* end = nullptr;', 'nodes from end onward are in their final place'), 'init');
        add('    bool swapped = true;', 'init');
        add('    while (swapped) {', 'passLoop');
        add('        swapped = false;', 'passStart');
        add('        Node* prev = nullptr;', 'passStart');
        add('        Node* cur = head;', 'passStart');
        add('        while (cur->next != end) {', 'innerLoop');
        add('            Node* nxt = cur->next;', 'pick');
        add(withComment(lang, `            if (cur->data ${ord.out} nxt->data) {`, 'out of order: swap the two nodes'), 'compare');
      } else {
        add(listFunction(lang, type, 'bubble_sort'));
        add(`    """Bubble Sort (${ord.word}) that swaps neighbouring nodes by relinking them."""`);
        add('    if head is None:', 'checkEmpty');
        add(`        ${listReturn(lang, type)}`);
        add(withComment(lang, '    end = None', 'nodes from end onward are in their final place'), 'init');
        add('    swapped = True', 'init');
        add('    while swapped:', 'passLoop');
        add('        swapped = False', 'passStart');
        add('        prev = None', 'passStart');
        add('        cur = head', 'passStart');
        add('        while cur.next is not end:', 'innerLoop');
        add('            nxt = cur.next', 'pick');
        add(withComment(lang, `            if cur.data ${ord.out} nxt.data:`, 'out of order: swap the two nodes'), 'compare');
      }
      emitLinks(lang, add, '                ', type.links.swapAdjacent({ prev: 'prev', cur: 'cur', nxt: 'nxt', head: 'head', tail: 'tail' }), {
        keys: { curNext: 'relinkCur', nxtNext: 'relinkNxt', head: 'relinkHead', prevNext: 'relinkPrev' },
      });
      if (cpp) {
        add(withComment(lang, '                prev = nxt;', 'cur moved one place forward'), 'afterSwap');
        add('                swapped = true;', 'afterSwap');
        add('            } else {');
        add('                prev = cur;', 'advance');
        add('                cur = nxt;', 'advance');
        add('            }');
        add('        }');
        add(withComment(lang, '        end = cur;', `the ${extreme} remaining value is in place`), 'passEnd');
        add('    }');
        const ret = listReturn(lang, type, { end: true });
        if (ret) add(`    ${ret}`);
        add('}');
      } else {
        add(withComment(lang, '                prev = nxt', 'cur moved one place forward'), 'afterSwap');
        add('                swapped = True', 'afterSwap');
        add('            else:');
        add('                prev = cur', 'advance');
        add('                cur = nxt', 'advance');
        add(withComment(lang, '        end = cur', `the ${extreme} remaining value is in place`), 'passEnd');
        add(`    ${listReturn(lang, type, { end: true })}`);
      }
    },
    main: sortMain('bubbleSort', 'bubble_sort')(lang, type),
  });
}
