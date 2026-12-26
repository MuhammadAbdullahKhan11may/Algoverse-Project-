/*
 * Selection Sort on a linked list: repeatedly find the smallest (or, descending, the
 * largest) remaining node, unlink it from the unsorted list and append it to the tail
 * of a second, sorted list. Nodes move between the two lists; no data is copied.
 * Choosing only a strictly better node keeps equal values in their original order.
 *
 * Doubly: unlinking the node and clearing its own next and prev are one procedure, so the
 * node is fully detached (next and prev null) at the first settled step after it leaves the
 * unsorted list; the steps in between are marked linking and explained as half done.
 */
import { Run, condition } from '../../execution/Run.js';
import { buildProgram, listFunction, withComment } from '../../code/program.js';
import { emitLinks, runLinks } from '../../execution/links.js';
import { describe } from '../../structures/LinkedList.js';
import { ORDERS, adoptSorted, compareBanner, emitAdopt, finishSort, holds, sortMain } from './common.js';

const names = (order) => (order === 'asc' ? { best: 'minNode', bestPrev: 'minPrev', word: 'smallest' } : { best: 'maxNode', bestPrev: 'maxPrev', word: 'largest' });

/* Doubly: what the unlinked node still points to, said where the unlink ends (the half-done state). */
const stillLinked = (node) => {
  const out = [node.next && `next → ${node.next.data}`, node.prev && `prev → ${node.prev.data}`].filter(Boolean);
  return out.length
    ? ` Not finished yet: ${node.data} still points into the unsorted list (${out.join(', ')}), although no unsorted node points to it any more. The next two steps clear its next and prev.`
    : '';
};

/* Appends note(v) to the adapter's explanation of the write(s) that end a procedure (the last write on each branch path). */
const noteLast = (writes, note) => writes.map((w, i) => {
  if (i < writes.length - 1) return w;
  if (w.branch) return { ...w, ifNull: noteLast(w.ifNull, note), otherwise: noteLast(w.otherwise, note) };
  if (!w.text) return w;
  return { ...w, text: (v, b, old) => { const t = w.text(v, b, old); return { ...t, explanation: `${t.explanation}${note(v)}` }; } };
});

const view = (run) => {
  const { best, bestPrev } = names(run.order);
  return {
    pointers: ['head', 'sortedHead', 'sortedTail', bestPrev, best, 'prev', 'cur'],
    rows: 'sortedHead' in run.v
      ? [{ label: 'unsorted', starts: [run.v.head?.id ?? null] }, { label: 'sorted', starts: [run.v.sortedHead?.id ?? null] }]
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

export function selectionStates(type, values, order) {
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

  run.step({
    line: 'build',
    title: `Selection Sort (${ord.word})`,
    summary: 'Ready',
    explanation: `Each round scans the unsorted list for its ${word} node, unlinks that node and appends it to the end of a second list that is always sorted. When the unsorted list is empty, the sorted list holds every node. Nodes are moved by relinking; their data never changes.`,
    watch: watch(null),
    facts: [{ label: 'Nodes', value: values.length }, { label: 'Order', value: ord.word }],
  });

  run.v.sortedHead = null;
  run.v.sortedTail = null;
  run.step({
    line: 'init',
    title: 'Start an empty sorted list',
    summary: 'sortedHead = sortedTail = null',
    explanation: 'sortedHead and sortedTail describe the sorted list, which starts empty. sortedTail lets each selected node be appended in O(1) without walking the sorted list.',
    watch: watch(null),
  });

  while (run.v.head !== null) {
    run.counters.rounds += 1;
    run.v[bestPrev] = null;
    run.v[best] = run.v.head;
    run.v.prev = run.v.head;
    run.v.cur = run.v.head.next;
    run.step({
      line: 'scanStart',
      relatedLines: ['outerLoop'],
      title: `Round ${run.counters.rounds}`,
      summary: `${best} = head → ${run.v.head.data}`,
      status: { [run.v[best].id]: 'selected' },
      explanation: `The unsorted list is not empty, so round ${run.counters.rounds} begins. The first node (${run.v.head.data}) is the ${word} seen so far: ${best} = head, ${bestPrev} = null (nothing is before it). prev and cur start the scan from the second node.`,
      watch: watch(null),
    });

    while (run.v.cur !== null) {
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
          ? `${cur.data} ${ord.first} ${old.data}: cur holds a ${word === 'smallest' ? 'smaller' : 'larger'} value, so ${best} = cur and ${bestPrev} = prev (${describe(run.v[bestPrev])}). ${bestPrev} is needed to unlink the node later.`
          : `${cur.data} ${ord.first} ${old.data} is false, so ${best} stays at ${old.data}.`,
        watch: watch(cond),
      });
      run.v.prev = cur;
      run.v.cur = cur.next;
      run.step({
        line: 'scanAdvance',
        title: 'Move the scan forward',
        summary: `cur = cur.next → ${describe(run.v.cur)}`,
        status: { [run.v[best].id]: 'selected' },
        explanation: run.v.cur ? `prev = cur and cur = cur.next: the scan moves on to ${run.v.cur.data}.` : `prev = cur and cur = cur.next: cur is null, so every unsorted node has been checked.`,
        links: { [cur.id]: 'followed' },
        watch: watch(null),
      });
    }

    const chosen = run.v[best];
    const sel = { [chosen.id]: 'selected' };
    const unlink = run.v[bestPrev] === null
      ? type.links.unlinkFront({ head: 'head', tail: 'tail' })
      : type.links.unlinkAfter({ prev: bestPrev, target: best, tail: 'tail' });
    const detach = [...type.links.terminate({ node: best }), ...(type.links.clearPrev?.({ node: best }) ?? [])];
    // Taking the node off is ONE procedure: unlink it, then clear its own next (and prev).
    // Doubly: the steps before the last write are marked linking (half done), because until
    // then the node still points into the unsorted list although no unsorted node points to
    // it; the end of the unlink says so. A singly list records exactly the same steps as before.
    runLinks(run, [...(run.doubly ? noteLast(unlink, (v) => stillLinked(v[best])) : unlink), ...detach], {
      keys: { head: 'unlinkHead', prevNext: 'unlinkPrev', next: 'detach', clearPrev: 'detachPrev' },
      texts: {
        head: (v) => ({ title: `Unlink the ${word} node`, explanation: `cur is null, so ${chosen.data} is the ${word} remaining value. It is the first unsorted node, so head = ${best}.next: the unsorted list now starts at ${describe(v.head)}.` }),
        prevNext: (v) => ({ title: `Unlink the ${word} node`, explanation: `cur is null, so ${chosen.data} is the ${word} remaining value. ${bestPrev}.next = ${best}.next: ${v[bestPrev].data} now links past it to ${describe(v[bestPrev].next)}.` }),
        next: run.doubly
          ? (v, b, old) => ({
            title: `Detach ${chosen.data}: clear next`,
            explanation: `${best}.next = null: ${old ? `${chosen.data} no longer points forward to ${old.data}` : `it was already null, because ${chosen.data} was the last unsorted node`}. ${v[best].prev ? `Its prev still points back to ${v[best].prev.data}, so that is cleared next.` : 'Its prev is already null as well.'}`,
          })
          : () => ({ title: 'Detach the node', explanation: `${best}.next = null: ${chosen.data} no longer points into the unsorted list. It is on its own, ready to be appended.` }),
        clearPrev: (v, b, old) => ({
          title: `Detach ${chosen.data}: clear prev`,
          explanation: `${best}.prev = null: ${old ? `${chosen.data} no longer points back to ${old.data}` : `it was already null, because ${chosen.data} was the first unsorted node`}. ${chosen.data} is now fully detached: its next and prev are both null, so no link joins it to the unsorted list in either direction. Taking it off is complete, and it is ready to be appended.`,
        }),
      },
      extra: () => ({ status: sel, watch: watch(null) }),
    });
    runLinks(run, run.v.sortedTail === null
      ? [{ role: 'sortedHead', target: 'sortedHead', value: best }]
      : type.links.linkTail({ tail: 'sortedTail', node: best }), {
      keys: { sortedHead: 'appendFirst', tailNext: 'appendTail' },
      texts: {
        sortedHead: () => ({ title: 'Start the sorted list', explanation: `The sorted list is empty, so sortedHead = ${best}: ${chosen.data} is its first node.` }),
        tailNext: (v) => ({ title: 'Append to the sorted list', explanation: `sortedTail.next = ${best}: ${chosen.data} is linked after ${v.sortedTail.data}, the end of the sorted list.` }),
      },
      extra: () => ({ status: sel, watch: watch(null) }),
    });
    run.v.sortedTail = chosen;
    run.status[chosen.id] = 'sorted';
    ['prev', 'cur', best, bestPrev].forEach((k) => delete run.v[k]);
    run.step({
      line: 'moveTail',
      title: 'Move sortedTail',
      summary: `sortedTail → ${chosen.data}`,
      explanation: `sortedTail = ${chosen.data}. The sorted list is ${run.list.values(run.v.sortedHead).join(' → ')}; ${run.v.head ? `${run.list.values(run.v.head).length} node${run.list.values(run.v.head).length === 1 ? '' : 's'} remain unsorted` : 'the unsorted list is now empty'}.`,
      watch: watch(null),
    });
  }

  run.step({
    line: 'outerLoop',
    title: 'Unsorted list is empty',
    summary: 'head == null → done',
    explanation: values.length
      ? `head is null: every node has been moved into the sorted list, so the loop ends and ${run.doubly ? 'head and tail are taken from sortedHead and sortedTail' : 'sortedHead is returned as the new head'}.`
      : 'head is null from the start (empty list), so the loop never runs and the empty sorted list is returned.',
    watch: watch(condition('head != null', false)),
  });
  if (run.doubly) adoptSorted(run, watch);
  else run.v.head = run.v.sortedHead; // return sortedHead; main stores it in head
  return finishSort(run, { type, name: 'Selection Sort', headVar: 'head' });
}

export function selectionCode(type, lang, values, order) {
  const ord = ORDERS[order];
  const cpp = lang === 'cpp';
  const { best, bestPrev, word } = names(order);
  const b = cpp ? best : best.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
  const bp = cpp ? bestPrev : bestPrev.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
  // Doubly: taking the node off also clears its own next and prev.
  const off = type.links.clearPrev ? `take the ${word} node off the unsorted list: unlink it, then clear its own links` : `unlink the ${word} node from the unsorted list`;
  const sh = cpp ? 'sortedHead' : 'sorted_head';
  const st = cpp ? 'sortedTail' : 'sorted_tail';
  return buildProgram(lang, type, values, {
    functions(add) {
      if (cpp) {
        add(`// Selection Sort (${ord.word}): move the ${word} remaining node to the end of a sorted list`);
        add(listFunction(lang, type, 'selectionSort'));
        add(`    Node* ${sh} = nullptr;`, 'init');
        add(`    Node* ${st} = nullptr;`, 'init');
        add('    while (head != nullptr) {', 'outerLoop');
        add(withComment(lang, `        Node* ${bp} = nullptr;`, `node before the ${word} node`), 'scanStart');
        add(`        Node* ${b} = head;`, 'scanStart');
        add('        Node* prev = head;', 'scanStart');
        add('        Node* cur = head->next;', 'scanStart');
        add('        while (cur != nullptr) {', 'scanLoop');
        add(`            if (cur->data ${ord.first} ${b}->data) {`, 'compare');
        add(`                ${bp} = prev;`, 'newBest');
        add(`                ${b} = cur;`, 'newBest');
        add('            }');
        add('            prev = cur;', 'scanAdvance');
        add('            cur = cur->next;', 'scanAdvance');
        add('        }');
        add(`        // ${off}`);
      } else {
        add(listFunction(lang, type, 'selection_sort'));
        add(`    """Selection Sort (${ord.word}): move the ${word} remaining node to the end of a sorted list."""`);
        add(`    ${sh} = None`, 'init');
        add(`    ${st} = None`, 'init');
        add('    while head is not None:', 'outerLoop');
        add(withComment(lang, `        ${bp} = None`, `node before the ${word} node`), 'scanStart');
        add(`        ${b} = head`, 'scanStart');
        add('        prev = head', 'scanStart');
        add('        cur = head.next', 'scanStart');
        add('        while cur is not None:', 'scanLoop');
        add(`            if cur.data ${ord.first} ${b}.data:`, 'compare');
        add(`                ${bp} = prev`, 'newBest');
        add(`                ${b} = cur`, 'newBest');
        add('            prev = cur', 'scanAdvance');
        add('            cur = cur.next', 'scanAdvance');
        add(`        # ${off}`);
      }
      emitLinks(lang, add, '        ', [{
        branch: bp,
        ifNull: type.links.unlinkFront({ head: 'head', tail: 'tail' }),
        otherwise: type.links.unlinkAfter({ prev: bp, target: b, tail: 'tail' }),
      }], { keys: { head: 'unlinkHead', prevNext: 'unlinkPrev' } });
      // Doubly: the node is fully detached (next and prev null) before it is appended.
      const detachComments = type.links.clearPrev
        ? { next: 'it no longer points forward into the unsorted list', clearPrev: 'nor back: it is fully detached' }
        : {};
      emitLinks(lang, add, '        ', type.links.terminate({ node: b }), { keys: { next: 'detach' }, comments: detachComments });
      emitLinks(lang, add, '        ', type.links.clearPrev?.({ node: b }) ?? [], { keys: { clearPrev: 'detachPrev' }, comments: detachComments });
      add(cpp ? '        // append it to the sorted list' : '        # append it to the sorted list');
      emitLinks(lang, add, '        ', [{
        branch: st,
        ifNull: [{ role: 'sortedHead', target: sh, value: b }],
        otherwise: type.links.linkTail({ tail: st, node: b }),
      }], { keys: { sortedHead: 'appendFirst', tailNext: 'appendTail' } });
      if (cpp) {
        add(`        ${st} = ${b};`, 'moveTail');
        add('    }');
        if (type.keepsTail) emitAdopt(lang, add, type, sh, st);
        else add(`    return ${sh};`);
        add('}');
      } else {
        add(`        ${st} = ${b}`, 'moveTail');
        if (type.keepsTail) emitAdopt(lang, add, type, sh, st);
        else add(`    return ${sh}`);
      }
    },
    main: sortMain('selectionSort', 'selection_sort')(lang, type),
  });
}
