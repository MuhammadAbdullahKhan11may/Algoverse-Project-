/*
 * Shared by the four linked-list sorts: comparison operators for ascending /
 * descending order, the variable strip, and the common ready / complete states.
 * All four sorts relink nodes (no data is copied between nodes), so node identity is
 * preserved: the sorted list is made of the very same node objects.
 */
import { listCall, listReturn, printCall } from '../../code/program.js';
import { runLinks, write } from '../../execution/links.js';
import { listOutput, listText, printed } from '../insertion.js';

export const ORDERS = {
  asc: { word: 'ascending', out: '>', first: '<', keep: '<=', notBefore: '>=' },
  desc: { word: 'descending', out: '<', first: '>', keep: '>=', notBefore: '<=' },
};

/* Evaluates `a op b` for the operators above. */
export function holds(a, op, b) {
  switch (op) {
    case '>': return a > b;
    case '<': return a < b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    default: throw new Error(`unknown operator ${op}`);
  }
}

export function compareBanner(leftLabel, left, op, rightLabel, right, result, verdict) {
  return {
    kind: 'compare', op, tone: result ? 'swap' : 'info',
    left: { label: leftLabel, value: left }, right: { label: rightLabel, value: right }, verdict,
  };
}

export function finishSort(run, { type, name, headVar, extra = '' }) {
  const result = run.list.values(run.v[headVar]);
  const shown = type ? listText(type, result) : printed(result);
  run.output = type ? listOutput(type, run) : printed(result);
  run.chain(headVar).forEach((node) => { run.status[node.id] = 'sorted'; });
  run.step({
    line: 'print',
    relatedLines: ['call'],
    phase: 'complete',
    title: 'Sorting complete',
    summary: 'Sorted',
    outcome: 'complete',
    pointers: ['head'],
    rows: [{ label: null, starts: [run.v[headVar]?.id ?? null] }],
    explanation: `${name} finished. The list is in ${ORDERS[run.order].word} order: ${shown}. ${run.counters.comparisons ?? 0} comparison${run.counters.comparisons === 1 ? '' : 's'} and ${run.list.updates} pointer update${run.list.updates === 1 ? '' : 's'}; every node is the original node, only ${run.doubly ? 'next and prev' : 'next'} pointers changed.${extra}`,
    facts: [
      { label: 'Comparisons', value: run.counters.comparisons ?? 0 },
      { label: 'Pointer updates', value: run.list.updates },
      { label: 'Result', value: shown },
    ],
    result: { values: result, ids: run.chain(headVar).map((node) => node.id) },
  });
  return run.finish();
}

/*
 * A list that keeps a tail (doubly): the sort built its result as sortedHead..sortedTail,
 * so the list's own head and tail are set from them (in place of `return sortedHead`).
 */
export function adoptSorted(run, watch) {
  runLinks(run, [
    write('finishHead', 'head', 'sortedHead', {
      text: (v) => ({ title: 'head = sortedHead', explanation: `The unsorted list is empty, so the sorted list is the whole list: head = sortedHead (${v.head ? v.head.data : 'null'}).` }),
    }),
    write('finishTail', 'tail', 'sortedTail', {
      text: (v) => ({ title: 'tail = sortedTail', explanation: `tail = sortedTail (${v.tail ? v.tail.data : 'null'}): the last sorted node is the list's new last node, so tail stays correct without a walk.` }),
    }),
  ], { extra: () => ({ watch: watch(null) }) });
}

/* The code for adoptSorted, ending the function. */
export function emitAdopt(lang, add, type, sh, st) {
  const end = lang === 'cpp' ? ';' : '';
  add(`    head = ${sh}${end}`, 'finishHead');
  add(`    tail = ${st}${end}`, 'finishTail');
  const ret = listReturn(lang, type, { end: true });
  if (ret) add(`    ${ret}`);
}

/* Program main for every sort: head = sort(head); printList(head); (doubly: sort(head, tail)) */
export function sortMain(fnCpp, fnPy) {
  return (lang, type) => (add, ind) => {
    if (type?.keepsTail) {
      add(`${ind}${listCall(lang, type, lang === 'cpp' ? fnCpp : fnPy)}`, 'call');
      add(`${ind}${printCall(lang, type)}`, 'print');
      return;
    }
    if (lang === 'cpp') {
      add(`${ind}head = ${fnCpp}(head);`, 'call');
      add(`${ind}printList(head);`, 'print');
    } else {
      add(`head = ${fnPy}(head)`, 'call');
      add('print_list(head)', 'print');
    }
  };
}
