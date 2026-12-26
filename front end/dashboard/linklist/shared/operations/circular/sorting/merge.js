/*
 * Merge Sort on a circular list. A ring is handled by its LAST node (tail): tail.next is the
 * first node, so both ends are known from one pointer. That makes every part work on rings:
 *
 *   split   find the middle with slow / fast (the walk ends at the last node or back at head,
 *           there is no null), then two writes turn one ring into two rings
 *   merge   compare the two front nodes (a.next and b.next), move the smaller one from its
 *           ring to the end of the merged ring, and splice in what is left at the end
 *   main    the sorted ring's last node is returned, so head = tail.next: no walk is needed
 *
 * Taking from the left half on ties keeps the sort stable. No array is used; the extra memory
 * is the recursion stack, O(log n) frames.
 *
 * While sorting, the list is several rings. `run.pieces` holds the FIRST node of each, in
 * left-to-right order, and every ring drawn at a settled step is a complete ring. Moving a node
 * from a / b to the merged ring is one procedure (take it off, append it, move tail), and so are
 * the split and the final splice: the steps before the last write are marked linking.
 */
import { Run, condition } from '../../../execution/Run.js';
import { LANG, buildProgram, printCall, withComment } from '../../../code/program.js';
import { branchOnNull, emitLinks, runLinks, write } from '../../../execution/links.js';
import { describe } from '../../../structures/LinkedList.js';
import { ORDERS, compareBanner, finishSort, holds } from '../../sorting/common.js';

const LOCALS = ['head', 'tail', 'slow', 'fast', 'left', 'right', 'a', 'b', 'pick', 'rest', 'first'];

const rowsOf = (pieces, merging, mergedFirst) => [
  { label: merging ? 'rings a, b and the others' : 'rings', starts: pieces.filter(Boolean).map((node) => node.id) },
  ...(merging ? [{ label: 'merged ring', starts: [mergedFirst?.id ?? null] }] : []),
];

const view = (run) => ({
  pointers: LOCALS,
  hideNullPointers: run.list.head !== null, // an empty list still shows head and tail at null
  rows: rowsOf(run.pieces, run.merging, run.mergedFirst),
  vars: [
    { label: 'depth', value: run.depth },
    { label: 'call', value: run.call ?? '—' },
    { label: 'comparisons', value: run.counters.comparisons },
    { label: 'merges', value: run.counters.merges },
  ],
  focus: ['pick', 'a', 'b', 'slow', 'fast', 'tail'].map((k) => run.v[k]).filter(Boolean).map((node) => node.id).slice(0, 2),
});

/* main: head follows the sorted ring's last node (an empty ring keeps head = null). */
const setHead = [branchOnNull('tail', [], [write('setHead', 'head', 'tail.next', {
  comment: 'the first node follows the last one',
  text: (v) => ({ title: 'head = tail.next', explanation: `The node after the last node is the first one, so head = tail.next (${v.head.data}). One step is enough: a linear list would have to walk to its end to find its new tail.` }),
})], 'setHeadIf')];

export function circularMergeStates(type, values, order) {
  const ord = ORDERS[order];
  const run = new Run(values, { operation: 'sorting', variant: 'merge', order, codeCaption: `Merge Sort (${ord.word})` }, view, type);
  Object.assign(run, { order, pieces: [run.v.head], depth: 0, merging: false, mergedFirst: null });
  Object.assign(run.counters, { comparisons: 0, merges: 0, splits: 0 });
  const watch = (cond) => [
    run.ptr(run.merging ? 'a' : 'slow'),
    run.ptr(run.merging ? 'b' : 'fast'),
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  // Rings are named by their last node; these read them from the first.
  const members = (last) => (last ? run.list.chain(last.next) : []);
  const text = (last) => members(last).map((node) => node.data).join(' → ') || 'empty';
  const active = (last) => Object.fromEntries(members(last).map((node) => [node.id, 'active']));

  run.step({
    line: 'build',
    title: `Merge Sort (${ord.word})`,
    summary: 'Ready',
    explanation: `Merge Sort cuts the ring into two rings, sorts each the same way, and merges the two sorted rings into one. A ring is passed around by its last node (tail): tail.next is its first node, so both ends are known without walking. Only ${run.doubly ? 'next and prev' : 'next'} pointers change, and no extra array is needed.`,
    watch: watch(null),
    facts: [{ label: 'Nodes', value: values.length }, { label: 'Order', value: ord.word }],
  });

  const sort = (idx, last) => {
    const frame = {};
    LOCALS.forEach((k) => { if (k in run.v) frame[k] = run.v[k]; delete run.v[k]; });
    run.v.tail = last;
    run.depth += 1;
    run.call = `mergeSort(${text(last)})`;
    const restore = (result) => {
      LOCALS.forEach((k) => delete run.v[k]);
      Object.assign(run.v, frame);
      run.depth -= 1;
      return result;
    };

    const base = last === null || last.next === last;
    run.step({
      line: base ? 'baseReturn' : 'base',
      relatedLines: base ? ['base'] : [],
      title: base ? 'Base case' : `Sort ${text(last)}`,
      summary: base ? `${text(last)} is sorted` : `mergeSort(${text(last)})`,
      status: active(last),
      explanation: base
        ? `${last ? `tail.next is tail: a ring of one node (${last.data})` : 'tail is null: an empty ring'} is already sorted, so this call returns it unchanged.`
        : `This call sorts the ${members(last).length}-node ring ${text(last)}, given by its last node ${last.data} (recursion depth ${run.depth}). tail.next is not tail, so there is more than one node and the ring must be split.`,
      watch: watch(condition('tail == null || tail.next == tail', base)),
    });
    if (base) return restore(last);

    run.v.head = last.next;
    run.v.slow = run.v.head;
    run.v.fast = run.v.head.next;
    const { head } = run.v;
    run.step({
      line: 'midInit',
      title: 'Find the middle',
      summary: 'slow = head, fast = head.next',
      status: active(last),
      explanation: `head = tail.next (${head.data}) is the first node. slow starts there and fast one node ahead. Each round slow moves one node and fast moves two, so when fast has been round the ring, slow is at the end of the first half.`,
      watch: watch(null),
    });
    while (run.v.fast !== head && run.v.fast !== last) {
      const { slow, fast } = run.v;
      run.v.slow = slow.next;
      run.v.fast = fast.next.next;
      run.step({
        line: 'midStep',
        relatedLines: ['midLoop'],
        title: 'Move slow and fast',
        summary: `slow → ${run.v.slow.data}, fast → ${run.v.fast.data}${run.v.fast === head ? ' (head)' : ''}`,
        status: active(last),
        explanation: `fast is neither back at head nor at tail, so slow moves one node (to ${run.v.slow.data}) and fast moves two (to ${run.v.fast.data}${run.v.fast === head ? ', which is head again: it has been all the way round' : ''}).`,
        links: { [slow.id]: 'followed', [fast.id]: 'followed', [fast.next.id]: 'followed' },
        watch: watch(condition('fast != head && fast != tail', true)),
      });
    }
    run.step({
      line: 'midLoop',
      title: 'Middle found',
      summary: `slow = ${run.v.slow.data} ends the first half`,
      status: active(last),
      explanation: `fast is ${run.v.fast === head ? 'back at head' : `at tail (${last.data})`}, so the loop stops. In a ring there is no null to stop at; these two tests take its place. slow (${run.v.slow.data}) is the last node of the first half.`,
      watch: watch(condition('fast != head && fast != tail', false)),
    });

    run.counters.splits += 1;
    const slow = run.v.slow;
    run.pieces.splice(idx + 1, 0, slow.next);
    delete run.v.fast;
    runLinks(run, type.links.splitRing({ slow: 'slow', last: 'tail', head: 'head' }), {
      extra: () => ({ status: Object.fromEntries([...run.list.chain(run.pieces[idx]), ...run.list.chain(run.pieces[idx + 1])].map((node) => [node.id, 'active'])), watch: watch(null) }),
    });

    run.step({
      line: 'recurseLeft',
      title: 'Sort the first ring',
      summary: `left = mergeSort(${text(slow)})`,
      status: active(slow),
      explanation: `slow is the last node of the first ring, so mergeSort(slow) sorts ${text(slow)}.`,
      watch: watch(null),
    });
    run.v.left = sort(idx, slow);
    delete run.v.slow;
    delete run.v.head; // the first ring has been relinked: head is not used again

    run.call = `mergeSort(${text(run.v.left)} | ${text(last)})`;
    run.step({
      line: 'recurseRight',
      title: 'Sort the second ring',
      summary: `right = mergeSort(${text(last)})`,
      status: active(last),
      explanation: `The first ring came back sorted as ${text(run.v.left)}; left is its last node (${run.v.left.data}). tail is the last node of the second ring, so mergeSort(tail) sorts ${text(last)} the same way.`,
      watch: watch(null),
    });
    run.v.right = sort(idx + 1, last);
    delete run.v.tail;

    run.call = `merge(${text(run.v.left)} | ${text(run.v.right)})`;
    run.step({
      line: 'mergeCall',
      title: 'Merge the two rings',
      summary: `merge(${text(run.v.left)}, ${text(run.v.right)})`,
      status: { ...active(run.v.left), ...active(run.v.right) },
      explanation: `Both rings are sorted: ${text(run.v.left)} and ${text(run.v.right)}. merge() receives their last nodes (${run.v.left.data} and ${run.v.right.data}) and combines them into one sorted ring.`,
      watch: watch(null),
    });
    return restore(merge(idx));
  };

  const merge = (idx) => {
    run.v.a = run.v.left;
    run.v.b = run.v.right;
    ['left', 'right'].forEach((k) => delete run.v[k]);
    run.v.tail = null;
    run.merging = true;
    run.mergedFirst = null;
    run.counters.merges += 1;
    run.step({
      line: 'mInit',
      title: 'Start merging',
      summary: 'tail = null',
      status: { ...active(run.v.a), ...active(run.v.b) },
      explanation: `a and b are the last nodes of the two sorted rings, so a.next (${run.v.a.next.data}) and b.next (${run.v.b.next.data}) are their first nodes. tail is the last node of the merged ring, which starts empty (null).`,
      watch: watch(null),
    });

    while (run.v.a !== null && run.v.b !== null) {
      const fa = run.v.a.next;
      const fb = run.v.b.next;
      run.count('comparisons');
      const takeA = holds(fa.data, ord.keep, fb.data);
      const cond = condition(`${fa.data} ${ord.keep} ${fb.data}`, takeA);
      const from = takeA ? 'a' : 'b';
      const pick = takeA ? fa : fb;
      run.v.pick = pick;
      run.step({
        line: takeA ? 'mPickA' : 'mPickB',
        relatedLines: ['mLoop', 'mCmp'],
        title: `Take ${pick.data}`,
        summary: `${fa.data} ${ord.keep} ${fb.data} → take ${pick.data} from ${from}`,
        status: { [fa.id]: 'comparing', [fb.id]: 'comparing', [pick.id]: 'moving' },
        banner: compareBanner('a.next', fa.data, ord.keep, 'b.next', fb.data, !takeA, `take from ${from}`),
        explanation: takeA
          ? `${fa.data} ${ord.keep} ${fb.data}, so a's first node comes first${fa.data === fb.data ? ' (on a tie the left ring wins, which keeps equal values in order)' : ''}: pick = a.next. It is still in ring a and is moved next.`
          : `${fa.data} ${ord.keep} ${fb.data} is false, so b's first node (${fb.data}) comes first: pick = b.next. It is still in ring b and is moved next.`,
        watch: watch(cond),
      });

      // Moving pick is one procedure: off its ring, onto the merged ring, tail follows.
      const status = { [pick.id]: 'moving' };
      const piece = idx + (takeA ? 0 : 1);
      run.pieces[piece] = pick === run.v[from] ? null : pick.next;
      runLinks(run, type.links.takeFront({ front: 'pick', last: from }), {
        keys: takeA ? { takeEmpty: 'mEmptyA', takeSkip: 'mSkipA', takeSkipPrev: 'mSkipPrevA' } : { takeEmpty: 'mEmptyB', takeSkip: 'mSkipB', takeSkipPrev: 'mSkipPrevB' },
        extra: () => ({ status, linking: true, watch: watch(null) }),
      });
      run.mergedFirst ??= pick;
      run.status[pick.id] = 'partial';
      runLinks(run, type.links.appendLast({ node: 'pick', last: 'tail' }), {
        keys: { appendSelf: 'mFirst', appendNext: 'mNext', appendLink: 'mLink', moveLast: 'mTail' },
        texts: {
          moveLast: (v) => ({ title: 'Move tail', explanation: `tail = pick: ${pick.data} is the merged ring's last node, and its next is the first one (${v.tail.next.data}). The merged ring is ${text(v.tail)} → back to ${v.tail.next.data}; ${v[from] ? `ring ${from} is ${text(v[from])}` : `ring ${from} is empty`}.` }),
        },
        extra: (role) => ({ status: role === 'moveLast' ? {} : status, watch: watch(null) }),
      });
      delete run.v.pick;
    }

    const left = run.v.a !== null ? 'a' : 'b';
    run.v.rest = run.v[left];
    run.v.first = run.v.rest.next;
    run.step({
      line: 'mRestPick',
      relatedLines: ['mLoop'],
      title: 'One ring is used up',
      summary: `rest = ${left} → ${run.v.rest.data}, first = ${run.v.first.data}`,
      explanation: `${left === 'a' ? 'b' : 'a'} is null, so the loop ends. rest is the last node of the other ring (${text(run.v.rest)}) and first = rest.next (${run.v.first.data}) is its first node. It is already sorted and every value in it belongs after the merged ones.`,
      watch: watch(condition('a != null && b != null', false)),
    });
    const joined = run.pieces.map((p, i) => (i === idx || i === idx + 1 ? null : p));
    runLinks(run, type.links.spliceRest({ last: 'tail', rest: 'rest', first: 'first' }), {
      keys: { restClose: 'mRestClose', restJoin: 'mRest', restLast: 'mRestTail' },
      extra: (role) => ({ watch: watch(null), ...(!role.startsWith('restClose') ? { rows: rowsOf(joined, true, run.mergedFirst) } : {}) }),
    });

    const last = run.v.tail;
    run.pieces.splice(idx, 2, run.mergedFirst);
    run.merging = false;
    run.mergedFirst = null;
    members(last).forEach((node) => delete run.status[node.id]);
    ['a', 'b', 'rest', 'first'].forEach((k) => delete run.v[k]);
    run.step({
      line: 'mReturn',
      title: 'Merged',
      summary: `merged: ${text(last)}`,
      status: active(last),
      explanation: `merge() returns tail (${last.data}), the last node of the merged ring ${text(last)} → back to ${last.next.data}: one sorted ring made of the same nodes, relinked.`,
      watch: watch(null),
    });
    delete run.v.tail;
    return last;
  };

  const sorted = sort(0, run.v.tail);
  run.call = null;
  run.assignListVariable('tail', sorted);
  run.step({
    line: 'call',
    title: 'Store the new tail',
    summary: `tail = mergeSort(tail) → ${describe(sorted)}`,
    explanation: sorted
      ? `mergeSort returned the last node of the sorted ring and main stores it in tail (${sorted.data}). head still names the node that was first before sorting, so it is set next.`
      : 'mergeSort returned null: the empty list stays empty.',
    changedPointers: ['tail'],
    pointers: ['head', 'tail'],
    ...(sorted ? { linking: true } : {}), // half done: head is set by the next statement
    watch: watch(null),
  });
  runLinks(run, setHead, { extra: () => ({ pointers: ['head', 'tail'], watch: watch(null) }) });
  return finishSort(run, { type, name: 'Merge Sort', headVar: 'head', extra: ` ${run.counters.splits} split${run.counters.splits === 1 ? '' : 's'} and ${run.counters.merges} merge${run.counters.merges === 1 ? '' : 's'}.` });
}

export function circularMergeCode(type, lang, values, order) {
  const ord = ORDERS[order];
  const cpp = lang === 'cpp';
  const L = LANG[lang];
  return buildProgram(lang, type, values, {
    functions(add) {
      const take = (from, key) => emitLinks(lang, add, '            ', type.links.takeFront({ front: 'pick', last: from }), { keys: { takeEmpty: `mEmpty${key}`, takeSkip: `mSkip${key}`, takeSkipPrev: `mSkipPrev${key}` } });
      if (cpp) {
        add(`// Merges two sorted rings (${ord.word}), each given by its last node; returns the merged ring's last node`);
        add('Node* merge(Node* a, Node* b) {');
        add(withComment(lang, '    Node* tail = nullptr;', 'last node of the merged ring'), 'mInit');
        add('    while (a != nullptr && b != nullptr) {', 'mLoop');
        add('        Node* pick = nullptr;');
        add(withComment(lang, `        if (a->next->data ${ord.keep} b->next->data) {`, 'compare the first nodes; ties take from a: stable'), 'mCmp');
        add('            pick = a->next;', 'mPickA');
        take('a', 'A');
        add('        } else {');
        add('            pick = b->next;', 'mPickB');
        take('b', 'B');
        add('        }');
      } else {
        add('def merge(a, b):');
        add(`    """Merges two sorted rings (${ord.word}), each given by its last node; returns the merged ring's last node."""`);
        add(withComment(lang, '    tail = None', 'last node of the merged ring'), 'mInit');
        add('    while a is not None and b is not None:', 'mLoop');
        add(withComment(lang, `        if a.next.data ${ord.keep} b.next.data:`, 'compare the first nodes; ties take from a: stable'), 'mCmp');
        add('            pick = a.next', 'mPickA');
        take('a', 'A');
        add('        else:');
        add('            pick = b.next', 'mPickB');
        take('b', 'B');
      }
      emitLinks(lang, add, '        ', type.links.appendLast({ node: 'pick', last: 'tail' }), { keys: { appendSelf: 'mFirst', appendNext: 'mNext', appendLink: 'mLink', moveLast: 'mTail' } });
      if (cpp) {
        add('    }');
        add(withComment(lang, '    Node* rest = (a != nullptr) ? a : b;', 'one ring still has nodes'), 'mRestPick');
        add('    Node* first = rest->next;', 'mRestPick');
      } else {
        add(withComment(lang, '    rest = a if a is not None else b', 'one ring still has nodes'), 'mRestPick');
        add('    first = rest.next', 'mRestPick');
      }
      emitLinks(lang, add, '    ', type.links.spliceRest({ last: 'tail', rest: 'rest', first: 'first' }), { keys: { restClose: 'mRestClose', restJoin: 'mRest', restLast: 'mRestTail' } });
      add(`    ${L.stmt('return tail')}`, 'mReturn');
      if (cpp) add('}');
      add('');
      if (!cpp) add('');

      if (cpp) {
        add(`// Merge Sort (${ord.word}) of a ring given by its last node; returns the sorted ring's last node`);
        add('Node* mergeSort(Node* tail) {');
        add('    if (tail == nullptr || tail->next == tail) {', 'base');
        add(withComment(lang, '        return tail;', '0 or 1 node: already sorted'), 'baseReturn');
        add('    }');
        add(withComment(lang, '    Node* head = tail->next;', 'the first node follows the last'), 'midInit');
        add(withComment(lang, '    Node* slow = head;', 'find the middle'), 'midInit');
        add('    Node* fast = head->next;', 'midInit');
        add(withComment(lang, '    while (fast != head && fast != tail) {', 'until fast has been round the ring'), 'midLoop');
        add('        slow = slow->next;', 'midStep');
        add('        fast = fast->next->next;', 'midStep');
        add('    }');
        add('    // cut the ring into two rings: head..slow and slow.next..tail');
      } else {
        add('def merge_sort(tail):');
        add(`    """Merge Sort (${ord.word}) of a ring given by its last node; returns the sorted ring's last node."""`);
        add('    if tail is None or tail.next is tail:', 'base');
        add(withComment(lang, '        return tail', '0 or 1 node: already sorted'), 'baseReturn');
        add(withComment(lang, '    head = tail.next', 'the first node follows the last'), 'midInit');
        add(withComment(lang, '    slow = head', 'find the middle'), 'midInit');
        add('    fast = head.next', 'midInit');
        add(withComment(lang, '    while fast is not head and fast is not tail:', 'until fast has been round the ring'), 'midLoop');
        add('        slow = slow.next', 'midStep');
        add('        fast = fast.next.next', 'midStep');
        add('    # cut the ring into two rings: head..slow and slow.next..tail');
      }
      emitLinks(lang, add, '    ', type.links.splitRing({ slow: 'slow', last: 'tail', head: 'head' }));
      const call = cpp ? 'mergeSort' : 'merge_sort';
      const decl = cpp ? 'Node* ' : '';
      add(withComment(lang, `    ${L.stmt(`${decl}left = ${call}(slow)`)}`, 'slow is the last node of the first ring'), 'recurseLeft');
      add(withComment(lang, `    ${L.stmt(`${decl}right = ${call}(tail)`)}`, 'tail is the last node of the second ring'), 'recurseRight');
      add(`    ${L.stmt('return merge(left, right)')}`, 'mergeCall');
      if (cpp) add('}');
    },
    main(add, ind) {
      add(withComment(lang, `${ind}${L.stmt(`tail = ${cpp ? 'mergeSort' : 'merge_sort'}(tail)`)}`, 'the sorted ring\'s last node'), 'call');
      emitLinks(lang, add, ind, setHead);
      add(`${ind}${printCall(lang, type)}`, 'print');
    },
  });
}
