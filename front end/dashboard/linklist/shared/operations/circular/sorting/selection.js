/*
 * Selection Sort on a circular list: each round scans the unsorted ring once (from head
 * until the walk is back at head) for its smallest (descending: largest) node, takes that
 * node off the ring and appends it to the end of a second ring that is always sorted.
 * Choosing only a strictly better node keeps equal values in their original order.
 *
 * Both lists are rings at every settled step. Taking the node off is ONE procedure: unlink
 * it (its predecessor links past it; head / tail move if it was the first / last node; a
 * one-node ring becomes empty), then point it at itself, so it is a ring of one before it is
 * appended. Appending is one procedure too: splice it in after sortedTail and move
 * sortedTail, so the sorted ring's tail is right at every settled step. The steps in between
 * are marked linking (half done). In a doubly ring the adapter adds the prev writes to both.
 */
import { Run, condition } from '../../../execution/Run.js';
import { buildProgram, listFunction, withComment } from '../../../code/program.js';
import { emitLinks, runLinks } from '../../../execution/links.js';
import { describe } from '../../../structures/LinkedList.js';
import { ORDERS, adoptSorted, compareBanner, emitAdopt, finishSort, holds, sortMain } from '../../sorting/common.js';
import { twoRings } from './rows.js';

const names = (order) => (order === 'asc' ? { best: 'minNode', bestPrev: 'minPrev', word: 'smallest' } : { best: 'maxNode', bestPrev: 'maxPrev', word: 'largest' });
const snake = (name) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

const view = (run) => {
  const { best, bestPrev } = names(run.order);
  return {
    pointers: ['head', 'sortedHead', 'sortedTail', bestPrev, best, 'prev', 'cur'],
    rows: 'sortedHead' in run.v
      ? twoRings(run)
      : undefined,
    vars: [
      { label: 'round', value: run.counters.rounds || '—' },
      { label: best, value: best in run.v ? describe(run.v[best]) : '—' },
      { label: 'cur', value: 'cur' in run.v ? describe(run.v.cur) : '—' },
      { label: 'comparisons', value: run.counters.comparisons },
    ],
    focus: [run.v[best], run.v.cur].filter(Boolean).map((node) => node.id),
  };
};

/* The take-off procedure: unlink the chosen node from the unsorted ring, then make it a ring of one. */
const takeOff = (type, best, bestPrev) => [
  ...type.links.unlinkAfter({ prev: bestPrev, target: best, head: 'head', tail: 'tail' }),
  ...type.links.isolate({ node: best }),
];

/* The append procedure: an empty sorted ring starts at the node; otherwise splice it in after sortedTail; then sortedTail = node. */
const append = (type, best, sh = 'sortedHead', st = 'sortedTail') => type.links.linkBack({ node: best, head: sh, tail: st });

/* Code keys of the two procedures' writes (succPrev, isolatePrev, newPrev and headPrev: doubly ring only). */
const TAKE_KEYS = { prevNext: 'unlinkPrev', succPrev: 'unlinkNext', clearHead: 'unlinkEmpty', clearTail: 'unlinkEmpty', headSkip: 'unlinkHead', tailBack: 'unlinkTail', isolatePrev: 'detachPrev', isolate: 'detach' };
const APPEND_KEYS = { emptyHead: 'appendFirst', newNext: 'appendNext', newPrev: 'appendPrev', tailNext: 'appendTail', headPrev: 'appendBack', moveTail: 'moveTail' };

export function circularSelectionStates(type, values, order) {
  const ord = ORDERS[order];
  const { best, bestPrev, word } = names(order);
  const run = new Run(values, { operation: 'sorting', variant: 'selection', order, codeCaption: `Selection Sort (${ord.word})` }, view, type);
  Object.assign(run, { order });
  Object.assign(run.counters, { comparisons: 0, rounds: 0 });
  const watch = (cond) => [
    run.ptr(best),
    run.ptr('cur'),
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  const remaining = () => (run.v.head ? run.list.values(run.v.head).length : 0);

  run.step({
    line: 'build',
    title: `Selection Sort (${ord.word})`,
    summary: 'Ready',
    explanation: `Each round scans the unsorted ring once for its ${word} node, takes that node off the ring and appends it to the end of a second ring that is always sorted. When the unsorted ring is empty, the sorted ring holds every node. Nodes are moved by relinking; their data never changes, and both lists stay rings throughout.`,
    watch: watch(null),
    facts: [{ label: 'Nodes', value: values.length }, { label: 'Order', value: ord.word }],
  });

  run.v.sortedHead = null;
  run.v.sortedTail = null;
  run.step({
    line: 'init',
    title: 'Start an empty sorted ring',
    summary: 'sortedHead = sortedTail = null',
    explanation: 'sortedHead and sortedTail describe the sorted ring, which starts empty. sortedTail lets each selected node be appended in O(1): it goes between sortedTail and sortedHead.',
    watch: watch(null),
  });

  while (run.v.head !== null) {
    run.counters.rounds += 1;
    run.v[bestPrev] = run.v.tail;
    run.v[best] = run.v.head;
    run.v.prev = run.v.head;
    run.v.cur = run.v.head.next;
    run.step({
      line: 'scanStart',
      relatedLines: ['outerLoop'],
      title: `Round ${run.counters.rounds}`,
      summary: `${best} = head → ${run.v.head.data}`,
      status: { [run.v[best].id]: 'selected' },
      explanation: `The unsorted ring is not empty, so round ${run.counters.rounds} begins. The first node (${run.v.head.data}) is the ${word} seen so far: ${best} = head, and ${bestPrev} = tail (${run.v.tail.data}), because in a ring the node before head is the last node. prev and cur start the scan from the second node${run.v.cur === run.v.head ? `, which is head itself: ${run.v.head.data} is the only unsorted node` : ` (${run.v.cur.data})`}.`,
      watch: watch(null),
    });

    while (run.v.cur !== run.v.head) {
      const cur = run.v.cur;
      run.count('comparisons');
      const better = holds(cur.data, ord.first, run.v[best].data);
      const cond = condition(`${cur.data} ${ord.first} ${run.v[best].data}`, better);
      const old = run.v[best];
      if (better) {
        run.v[bestPrev] = run.v.prev;
        run.v[best] = cur;
      }
      run.step({
        line: better ? 'newBest' : 'compare',
        relatedLines: better ? ['compare'] : ['scanLoop'],
        title: better ? `New ${word}` : 'Compare',
        summary: `${cur.data} ${ord.first} ${old.data} → ${better ? `${best} = ${cur.data}` : 'keep'}`,
        status: { [run.v[best].id]: 'selected', [cur.id]: better ? 'selected' : 'comparing' },
        banner: compareBanner('cur', cur.data, ord.first, best, old.data, better, better ? `new ${word}` : 'keep'),
        explanation: better
          ? `${cur.data} ${ord.first} ${old.data}: cur holds a ${word === 'smallest' ? 'smaller' : 'larger'} value, so ${best} = cur and ${bestPrev} = prev (${describe(run.v[bestPrev])}). ${run.doubly ? `${bestPrev} (the node ${best}.prev names) is used to unlink the node later.` : `${bestPrev} is needed to unlink the node later.`}`
          : `${cur.data} ${ord.first} ${old.data} is false, so ${best} stays at ${old.data}.`,
        watch: watch(cond),
      });
      run.v.prev = cur;
      run.v.cur = cur.next;
      const back = run.v.cur === run.v.head;
      run.step({
        line: 'scanAdvance',
        relatedLines: ['scanLoop'],
        title: back ? 'Back at head' : 'Move the scan forward',
        summary: `cur = cur.next → ${run.v.cur.data}${back ? ' (head)' : ''}`,
        status: { [run.v[best].id]: 'selected' },
        explanation: back
          ? `prev = cur and cur = cur.next: cur is head again, so the scan has been all the way round and every unsorted node has been checked.`
          : `prev = cur and cur = cur.next: the scan moves on to ${run.v.cur.data}.`,
        links: { [cur.id]: 'followed' },
        watch: watch(condition('cur != head', !back)),
      });
    }

    const chosen = run.v[best];
    const sel = { [chosen.id]: 'selected' };
    const only = run.v.head === run.v.tail;
    run.step({
      line: 'scanLoop',
      title: `${chosen.data} is the ${word}`,
      summary: `${best} → ${chosen.data}`,
      status: sel,
      explanation: `cur == head, so the scan is over: ${chosen.data} is the ${word} unsorted value${only ? ' (it is the only unsorted node)' : ''}. Now it is taken off the unsorted ring.`,
      watch: watch(condition('cur != head', false)),
    });
    // Taking the node off is ONE procedure (unlink, then point it at itself), and so is
    // appending it (splice after sortedTail, then move sortedTail): steps before the last
    // write of each are marked linking.
    runLinks(run, takeOff(type, best, bestPrev), {
      keys: TAKE_KEYS,
      texts: {
        prevNext: (v) => ({
          title: `Unlink the ${word} node`,
          explanation: run.doubly ? `${bestPrev}.next = ${best}.next: ${v[bestPrev].data} now links past ${chosen.data} to ${v[bestPrev].next.data}. A forward walk skips ${chosen.data}, but ${chosen.next.data} still points back to it, so that link changes next.` : `${bestPrev}.next = ${best}.next: ${v[bestPrev].data} now links past ${chosen.data} to ${v[bestPrev].next.data}. No unsorted node points to ${chosen.data} any more, but it still points to ${chosen.next.data}, and ${chosen === v.head || chosen === v.tail ? `${chosen === v.head ? 'head' : 'tail'} still names it` : 'the next step points it at itself'}.`,
        }),
        isolate: (v, b, old) => ({
          title: `${chosen.data} is on its own`,
          explanation: `${best}.next = ${best}: ${old && old !== chosen ? `${chosen.data} no longer points to ${old.data}; it` : chosen.data} points to itself, a ring of one. Taking it off is complete: the unsorted ring is ${v.head ? `${run.list.values(v.head).join(' → ')} → back to ${v.head.data}` : 'empty (head and tail are null)'}.`,
        }),
      },
      extra: () => ({ status: sel, watch: watch(null) }),
    });
    runLinks(run, append(type, best), {
      keys: APPEND_KEYS,
      texts: {
        ...(run.doubly ? { headPrev: () => ({ title: 'Point sortedHead back', explanation: `sortedHead.prev = ${best}: ${run.v.sortedHead.data}, the first sorted node, now points back to ${chosen.data}, which is about to become the last one.` }) } : {}),
        emptyHead: () => ({ title: 'Start the sorted ring', explanation: `sortedTail is null, so the sorted ring is empty: sortedHead = ${best}. ${chosen.data} already points to itself, so it is a ring of one.` }),
        newNext: (v) => ({ title: `Point ${chosen.data} at sortedHead`, explanation: `${best}.next = sortedHead: ${chosen.data} now points to ${v.sortedHead.data}, the first sorted node. The sorted ring does not pass through it yet: sortedTail (${v.sortedTail.data}) still points to ${v.sortedHead.data}.` }),
        tailNext: (v) => ({ title: 'Append to the sorted ring', explanation: `sortedTail.next = ${best}: ${v.sortedTail.data} now points to ${chosen.data}, so the sorted ring passes through it: … → ${v.sortedTail.data} → ${chosen.data} → ${v.sortedHead.data}.` }),
        moveTail: (v) => ({ title: 'Move sortedTail', explanation: `sortedTail = ${best}: ${chosen.data} is the last sorted node, and its next is sortedHead (${v.sortedHead.data}). The sorted ring is ${run.list.values(v.sortedHead).join(' → ')} → back to ${v.sortedHead.data}; ${remaining() ? `${remaining()} node${remaining() === 1 ? '' : 's'} remain unsorted` : 'the unsorted ring is now empty'}.` }),
      },
      extra: (role) => ({ status: role === 'moveTail' ? { [chosen.id]: 'sorted' } : sel, watch: watch(null) }),
    });
    run.status[chosen.id] = 'sorted';
    ['prev', 'cur', best, bestPrev].forEach((k) => delete run.v[k]);
  }

  run.step({
    line: 'outerLoop',
    title: 'Unsorted ring is empty',
    summary: 'head == null → done',
    explanation: values.length
      ? 'head is null: every node has been moved into the sorted ring, so the loop ends and head and tail are taken from sortedHead and sortedTail.'
      : 'head is null from the start (empty list), so the loop never runs and the list stays empty.',
    watch: watch(condition('head != null', false)),
  });
  adoptSorted(run, watch);
  return finishSort(run, { type, name: 'Selection Sort', headVar: 'head' });
}

export function circularSelectionCode(type, lang, values, order) {
  const ord = ORDERS[order];
  const cpp = lang === 'cpp';
  const { best, bestPrev, word } = names(order);
  const b = cpp ? best : snake(best);
  const bp = cpp ? bestPrev : snake(bestPrev);
  const sh = cpp ? 'sortedHead' : 'sorted_head';
  const st = cpp ? 'sortedTail' : 'sorted_tail';
  return buildProgram(lang, type, values, {
    functions(add) {
      if (cpp) {
        add(`// Selection Sort (${ord.word}) of a circular list: move the ${word} remaining node to the end of a sorted ring`);
        add(listFunction(lang, type, 'selectionSort'));
        add(`    Node* ${sh} = nullptr;`, 'init');
        add(`    Node* ${st} = nullptr;`, 'init');
        add('    while (head != nullptr) {', 'outerLoop');
        add(withComment(lang, `        Node* ${bp} = tail;`, `node before the ${word} node (before head: tail)`), 'scanStart');
        add(`        Node* ${b} = head;`, 'scanStart');
        add('        Node* prev = head;', 'scanStart');
        add('        Node* cur = head->next;', 'scanStart');
        add(withComment(lang, '        while (cur != head) {', 'one full round of the ring'), 'scanLoop');
        add(`            if (cur->data ${ord.first} ${b}->data) {`, 'compare');
        add(`                ${bp} = prev;`, 'newBest');
        add(`                ${b} = cur;`, 'newBest');
        add('            }');
        add('            prev = cur;', 'scanAdvance');
        add('            cur = cur->next;', 'scanAdvance');
        add('        }');
        add(`        // take the ${word} node off the unsorted ring: unlink it, then point it at itself`);
      } else {
        add(listFunction(lang, type, 'selection_sort'));
        add(`    """Selection Sort (${ord.word}) of a circular list: move the ${word} remaining node to the end of a sorted ring."""`);
        add(`    ${sh} = None`, 'init');
        add(`    ${st} = None`, 'init');
        add('    while head is not None:', 'outerLoop');
        add(withComment(lang, `        ${bp} = tail`, `node before the ${word} node (before head: tail)`), 'scanStart');
        add(`        ${b} = head`, 'scanStart');
        add('        prev = head', 'scanStart');
        add('        cur = head.next', 'scanStart');
        add(withComment(lang, '        while cur is not head:', 'one full round of the ring'), 'scanLoop');
        add(`            if cur.data ${ord.first} ${b}.data:`, 'compare');
        add(`                ${bp} = prev`, 'newBest');
        add(`                ${b} = cur`, 'newBest');
        add('            prev = cur', 'scanAdvance');
        add('            cur = cur.next', 'scanAdvance');
        add(`        # take the ${word} node off the unsorted ring: unlink it, then point it at itself`);
      }
      emitLinks(lang, add, '        ', takeOff(type, b, bp), { keys: TAKE_KEYS });
      add(cpp ? '        // append it to the sorted ring' : '        # append it to the sorted ring');
      emitLinks(lang, add, '        ', append(type, b, sh, st), { keys: APPEND_KEYS });
      if (cpp) {
        add('    }');
        emitAdopt(lang, add, type, sh, st);
        add('}');
      } else {
        emitAdopt(lang, add, type, sh, st);
      }
    },
    main: sortMain('selectionSort', 'selection_sort')(lang, type),
  });
}
