/*
 * Merge Sort on a linked list (top-down). Find the middle with slow / fast pointers,
 * cut the list in two, sort each half recursively, then merge the two sorted halves by
 * relinking their nodes. No auxiliary array is needed: the extra memory is the
 * recursion stack, O(log n) frames. Taking from the left half on ties keeps it stable.
 *
 * For the visualization the run keeps `pieces`: the sublists that currently exist, in
 * left-to-right order, shown side by side on the first row. While two of them are being
 * merged, the merged list grows on a second row.
 *
 * Doubly linked lists: every sublist stays a valid doubly list (the second half's first
 * node and the node left at the front of a or b get prev = null). The node taken off a or b
 * also gets next = null in the same step, so it is fully detached and the merged list always
 * ends in null. Merging writes prev as it appends, and main walks once to the new tail
 * after sorting.
 */
import { Run, condition } from '../../execution/Run.js';
import { LANG, buildProgram, printCall, withComment } from '../../code/program.js';
import { emitLinks, runLinks } from '../../execution/links.js';
import { describe } from '../../structures/LinkedList.js';
import { ORDERS, compareBanner, finishSort, holds, sortMain } from './common.js';

const LOCALS = ['head', 'slow', 'fast', 'left', 'right', 'a', 'b', 'merged', 'tail', 'pick', 'rest'];

const view = (run) => ({
  pointers: LOCALS,
  hideNullPointers: true,
  rows: [
    { label: 'sublists', starts: run.pieces.map((p) => p?.id ?? null).filter(Boolean) },
    ...(run.merging ? [{ label: 'merged', starts: [run.v.merged?.id ?? null] }] : []),
  ],
  vars: [
    { label: 'depth', value: run.depth },
    { label: 'call', value: run.call ?? '—' },
    { label: 'comparisons', value: run.counters.comparisons },
    { label: 'merges', value: run.counters.merges },
  ],
  focus: ['a', 'b', 'tail', 'slow', 'fast', 'head'].map((k) => run.v[k]).filter(Boolean).map((node) => node.id).slice(0, 2),
});

const text = (run, node) => run.list.values(node).join(' → ') || 'empty';

export function mergeStates(type, values, order) {
  const ord = ORDERS[order];
  const run = new Run(values, { operation: 'sorting', variant: 'merge', order, codeCaption: `Merge Sort (${ord.word})` }, view, type);
  Object.assign(run, { order, pieces: [run.v.head], depth: 0, merging: false });
  Object.assign(run.counters, { comparisons: 0, merges: 0, splits: 0 });
  const watch = (cond) => [
    run.ptr(run.merging ? 'a' : 'slow'),
    run.ptr(run.merging ? 'b' : 'fast'),
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];
  const active = (node) => Object.fromEntries(run.list.chain(node).map((x) => [x.id, 'active']));

  run.step({
    line: 'build',
    title: `Merge Sort (${ord.word})`,
    summary: 'Ready',
    explanation: 'Merge Sort cuts the list in half, sorts each half the same way, and merges the two sorted halves. On a linked list the middle is found with two pointers (slow moves one node, fast moves two), and merging only relinks nodes, so no extra array is needed.',
    watch: watch(null),
    facts: [{ label: 'Nodes', value: values.length }, { label: 'Order', value: ord.word }],
  });

  const sort = (idx) => {
    const frame = {};
    LOCALS.forEach((k) => { if (k in run.v) frame[k] = run.v[k]; delete run.v[k]; });
    run.v.head = run.pieces[idx];
    run.depth += 1;
    run.call = `mergeSort(${text(run, run.v.head)})`;
    const restore = (result) => {
      LOCALS.forEach((k) => delete run.v[k]);
      Object.assign(run.v, frame);
      run.depth -= 1;
      return result;
    };

    const head = run.v.head;
    const base = head === null || head.next === null;
    run.step({
      line: base ? 'baseReturn' : 'base',
      relatedLines: base ? ['base'] : [],
      title: base ? 'Base case' : `Sort ${text(run, head)}`,
      summary: base ? `${text(run, head)} is sorted` : `mergeSort(${text(run, head)})`,
      status: active(head),
      explanation: base
        ? `${head ? `A list of one node (${head.data})` : 'An empty list'} is already sorted, so this call returns it unchanged.`
        : `This call sorts the ${run.list.values(head).length}-node list ${text(run, head)} (recursion depth ${run.depth}). It has more than one node, so it must be split.`,
      watch: watch(condition('head == null || head.next == null', base)),
    });
    if (base) return restore(head);

    run.v.slow = head;
    run.v.fast = head.next;
    run.step({
      line: 'midInit',
      title: 'Find the middle',
      summary: 'slow = head, fast = head.next',
      status: active(head),
      explanation: `slow starts at the first node and fast at the second. Each round slow moves one node and fast moves two, so when fast runs out, slow is at the end of the first half.`,
      watch: watch(null),
    });
    while (run.v.fast !== null && run.v.fast.next !== null) {
      const { slow, fast } = run.v;
      run.v.slow = slow.next;
      run.v.fast = fast.next.next;
      run.step({
        line: 'midStep',
        relatedLines: ['midLoop'],
        title: 'Move slow and fast',
        summary: `slow → ${run.v.slow.data}, fast → ${describe(run.v.fast)}`,
        status: active(head),
        explanation: `fast and fast.next are not null, so slow moves one node (to ${run.v.slow.data}) and fast moves two (to ${describe(run.v.fast)}).`,
        links: { [slow.id]: 'followed', [fast.id]: 'followed' },
        watch: watch(condition('fast != null && fast.next != null', true)),
      });
    }
    run.step({
      line: 'midLoop',
      title: 'Middle found',
      summary: `slow = ${run.v.slow.data} ends the first half`,
      status: active(head),
      explanation: `${run.v.fast === null ? 'fast is null' : 'fast.next is null'}, so the loop stops. slow (${run.v.slow.data}) is the last node of the first half.`,
      watch: watch(condition('fast != null && fast.next != null', false)),
    });

    run.v.right = run.v.slow.next;
    run.step({
      line: 'splitRight',
      title: 'Second half starts after slow',
      summary: `right = slow.next → ${run.v.right.data}`,
      status: active(head),
      explanation: `right = slow.next: the second half starts at ${run.v.right.data}.`,
      watch: watch(null),
    });
    run.counters.splits += 1;
    run.pieces.splice(idx + 1, 0, run.v.right);
    runLinks(run, [...type.links.terminate({ node: 'slow' }), ...(type.links.clearPrev?.({ node: 'right' }) ?? [])], {
      keys: { next: 'split', clearPrev: 'splitPrev' },
      texts: {
        next: (v) => ({
          title: 'Cut the list in two',
          explanation: run.doubly
            ? `slow.next = null: ${text(run, v.head)} now ends at slow. ${v.right.data} still points back to slow, so its prev is cleared next.`
            : `slow.next = null: ${text(run, v.head)} and ${text(run, v.right)} are now two separate lists.`,
        }),
        clearPrev: (v) => ({ title: 'Cut the list in two', explanation: `right.prev = null: ${text(run, v.head)} and ${text(run, v.right)} are now two separate doubly linked lists, each with null at both ends.` }),
      },
      extra: () => ({ status: { ...active(run.v.head), ...active(run.v.right) }, watch: watch(null) }),
    });
    delete run.v.slow;
    delete run.v.fast;

    run.step({
      line: 'recurseLeft',
      title: 'Sort the first half',
      summary: `mergeSort(${text(run, run.v.head)})`,
      status: active(run.v.head),
      explanation: `The first half ${text(run, run.v.head)} is sorted by a recursive call.`,
      watch: watch(null),
    });
    run.v.left = sort(idx);
    run.call = `mergeSort(${text(run, run.v.left)} | ${text(run, run.pieces[idx + 1])})`;

    run.step({
      line: 'recurseRight',
      title: 'Sort the second half',
      summary: `mergeSort(${text(run, run.v.right)})`,
      status: active(run.v.right),
      explanation: `The first half came back sorted as ${text(run, run.v.left)}. Now the second half ${text(run, run.v.right)} is sorted the same way.`,
      watch: watch(null),
    });
    run.v.right = sort(idx + 1);

    run.step({
      line: 'mergeCall',
      title: 'Merge the two halves',
      summary: `merge(${text(run, run.v.left)}, ${text(run, run.v.right)})`,
      status: { ...active(run.v.left), ...active(run.v.right) },
      explanation: `Both halves are sorted: ${text(run, run.v.left)} and ${text(run, run.v.right)}. merge() combines them into one sorted list.`,
      watch: watch(null),
    });
    const merged = merge(idx);
    return restore(merged);
  };

  const merge = (idx) => {
    const frame = { left: run.v.left, right: run.v.right, head: run.v.head };
    ['head', 'left', 'right'].forEach((k) => delete run.v[k]);
    run.v.a = run.pieces[idx];
    run.v.b = run.pieces[idx + 1];
    run.v.merged = null;
    run.v.tail = null;
    run.merging = true;
    run.counters.merges += 1;
    run.step({
      line: 'mInit',
      title: 'Start merging',
      summary: 'merged = null, tail = null',
      status: { ...active(run.v.a), ...active(run.v.b) },
      explanation: `a and b are the fronts of the two sorted lists. merged / tail describe the merged list, which starts empty. Each round the smaller front node is unlinked from its list and appended after tail.`,
      watch: watch(null),
    });

    while (run.v.a !== null && run.v.b !== null) {
      const { a, b } = run.v;
      run.count('comparisons');
      const takeA = holds(a.data, ord.keep, b.data);
      const cond = condition(`${a.data} ${ord.keep} ${b.data}`, takeA);
      run.v.pick = takeA ? a : b;
      if (takeA) run.v.a = a.next;
      else run.v.b = b.next;
      run.pieces[idx] = run.v.a;
      run.pieces[idx + 1] = run.v.b;
      const pick = run.v.pick;
      run.step({
        line: takeA ? 'mPickA' : 'mPickB',
        relatedLines: ['mLoop', 'mCmp'],
        title: `Take ${pick.data}`,
        summary: `${a.data} ${ord.keep} ${b.data} → take ${pick.data} from ${takeA ? 'a' : 'b'}`,
        status: { [a.id]: 'comparing', [b.id]: 'comparing', [pick.id]: 'moving' },
        // doubly: taking pick off the front of a / b is finished by clearing the new front's prev
        ...(run.doubly && run.v[takeA ? 'a' : 'b'] ? { linking: true } : {}),
        banner: compareBanner('a', a.data, ord.keep, 'b', b.data, !takeA, `take ${takeA ? 'a' : 'b'}`),
        explanation: takeA
          ? `${a.data} ${ord.keep} ${b.data}, so a's front node comes first${a.data === b.data ? ' (on a tie the left list wins, which keeps equal values in order)' : ''}: pick = a, and a moves on to ${describe(run.v.a)}.`
          : `${a.data} ${ord.keep} ${b.data} is false, so b's front node (${b.data}) comes first: pick = b, and b moves on to ${describe(run.v.b)}.`,
        watch: watch(cond),
      });
      const status = { [pick.id]: 'moving' };
      const from = takeA ? 'a' : 'b';
      runLinks(run, type.links.clearPrev?.({ node: from, maybeNull: true, detach: 'pick' }) ?? [], {
        keys: { clearPrev: takeA ? 'mPrevA' : 'mPrevB', detach: takeA ? 'mDetachA' : 'mDetachB' },
        texts: {
          clearPrev: (v) => ({ title: `${v[from].data} is the front of ${from} now`, explanation: `${from}.prev = null: ${v[from].data} is now the first node of ${from}, so it no longer points back to ${pick.data}, which is moving to the merged list.` }),
          detach: (v) => ({ title: `${pick.data} leaves ${from}`, explanation: `pick.next = null: ${pick.data} no longer points to ${v[from].data}. It is now off ${from} in both directions, so when it is appended the merged list still ends in null.` }),
        },
        extra: () => ({ status, watch: watch(null) }),
      });
      if (run.v.tail === null) {
        runLinks(run, [{ role: 'merged', target: 'merged', value: 'pick' }], {
          keys: { merged: 'mFirst' },
          texts: { merged: () => ({ title: 'First merged node', explanation: `tail is null, so the merged list is empty: merged = pick (${pick.data}).` }) },
          extra: () => ({ status, watch: watch(null) }),
        });
      } else {
        runLinks(run, type.links.linkTail({ tail: 'tail', node: 'pick' }), {
          keys: { tailNext: 'mLink', nodePrev: 'mLinkPrev' },
          texts: { tailNext: (v) => ({ title: 'Append to the merged list', explanation: `tail.next = pick: ${v.tail.data} now points to ${pick.data}.` }) },
          extra: () => ({ status, watch: watch(null) }),
        });
      }
      run.v.tail = pick;
      delete run.v.pick;
      run.status[pick.id] = 'partial';
      run.step({
        line: 'mTail',
        title: 'Move tail',
        summary: `tail → ${pick.data}`,
        explanation: `tail = pick: the merged list is ${text(run, run.v.merged).split(' → ').slice(0, run.list.chain(run.v.merged).indexOf(pick) + 1).join(' → ')} so far. ${run.doubly ? `${pick.data}.next is null, so the merged list is a valid doubly linked list that ends here.` : `${pick.data}'s next still points into its old list; it is overwritten when the next node is appended.`}`,
        changedPointers: ['tail'],
        watch: watch(null),
      });
    }

    run.v.rest = run.v.a !== null ? run.v.a : run.v.b;
    run.step({
      line: 'mRestPick',
      relatedLines: ['mLoop'],
      title: 'One list is used up',
      summary: `rest = ${run.v.a !== null ? 'a' : 'b'} → ${describe(run.v.rest)}`,
      explanation: `${run.v.a === null ? 'a' : 'b'} is null, so the loop ends. The other list (${text(run, run.v.rest)}) is already sorted and every value in it belongs after the merged ones.`,
      watch: watch(condition('a != null && b != null', false)),
    });
    runLinks(run, type.links.linkTail({ tail: 'tail', node: 'rest' }), {
      keys: { tailNext: 'mRest', nodePrev: 'mRestPrev' },
      texts: {
        tailNext: (v) => ({
          title: 'Attach the rest',
          explanation: run.doubly
            ? `tail.next = rest: ${v.tail.data} now points to ${v.rest.data}, so all of ${text(run, v.rest)} joins the merged list at once; one more write links it back.`
            : `tail.next = rest: ${v.tail.data} now points to ${v.rest.data}, so all of ${text(run, v.rest)} joins the merged list in one pointer update.`,
        }),
      },
      extra: () => ({ watch: watch(null) }),
    });

    const merged = run.v.merged;
    run.pieces.splice(idx, 2, merged);
    run.merging = false;
    run.list.chain(merged).forEach((node) => delete run.status[node.id]);
    ['a', 'b', 'tail', 'rest'].forEach((k) => delete run.v[k]);
    run.step({
      line: 'mReturn',
      title: 'Merged',
      summary: `merged: ${text(run, merged)}`,
      status: active(merged),
      explanation: `merge() returns ${text(run, merged)}: one sorted list made of the same nodes, relinked.`,
      watch: watch(null),
    });
    delete run.v.merged;
    Object.assign(run.v, frame);
    return merged;
  };

  const sorted = sort(0);
  run.v.head = sorted;
  run.call = null;
  if (run.doubly) findTail(run, watch);
  return finishSort(run, { type, name: 'Merge Sort', headVar: 'head', extra: ` ${run.counters.splits} split${run.counters.splits === 1 ? '' : 's'} and ${run.counters.merges} merge${run.counters.merges === 1 ? '' : 's'}.` });
}

/*
 * Doubly lists: mergeSort returns the new head, and the node that was last before sorting
 * is usually not last any more, so main walks once from head to the new last node.
 */
function findTail(run, watch) {
  const old = run.v.tail;
  run.step({
    line: 'call',
    title: 'Store the sorted list',
    summary: `head = mergeSort(head) → ${describe(run.v.head)}`,
    explanation: `mergeSort returned the sorted list and main stores it in head (${describe(run.v.head)}). The nodes were relinked, so tail still points to ${describe(old)}, the node that was last before sorting${old && old.next ? ', which is no longer last' : ''}.`,
    pointers: ['head', 'tail'],
    watch: watch(null),
  });
  run.assignListVariable('tail', run.v.head);
  run.step({
    line: 'findTail',
    title: 'Find the new tail',
    summary: `tail = head → ${describe(run.v.tail)}`,
    explanation: run.v.tail ? `tail = head: tail walks from the first node to the last one.` : 'tail = head: the list is empty, so tail is null too.',
    changedPointers: ['tail'],
    pointers: ['head', 'tail'],
    watch: watch(null),
  });
  while (run.v.tail !== null && run.v.tail.next !== null) {
    const from = run.v.tail;
    run.v.tail = from.next;
    run.count('traversed');
    run.step({
      line: 'findStep',
      relatedLines: ['findLoop'],
      title: 'Move tail forward',
      summary: `tail = tail.next → ${run.v.tail.data}`,
      explanation: `${from.data}.next is not null, so ${from.data} is not the last node: tail moves on to ${run.v.tail.data}.`,
      links: { [from.id]: 'followed' },
      pointers: ['head', 'tail'],
      watch: watch(null),
    });
  }
  run.step({
    line: 'findLoop',
    title: 'tail is the last node',
    summary: `tail.next is null → tail = ${describe(run.v.tail)}`,
    explanation: run.v.tail ? `tail.next is null, so tail (${run.v.tail.data}) is the last node. One O(n) walk after an O(n log n) sort does not change the total.` : 'The list is empty, so there is nothing to walk.',
    pointers: ['head', 'tail'],
    watch: watch(null),
  });
}

export function mergeCode(type, lang, values, order) {
  const ord = ORDERS[order];
  const cpp = lang === 'cpp';
  return buildProgram(lang, type, values, {
    functions(add) {
      if (cpp) {
        add(`// Merges two sorted lists (${ord.word}) by relinking their nodes; returns the merged head`);
        add('Node* merge(Node* a, Node* b) {');
        add('    Node* merged = nullptr;', 'mInit');
        add(withComment(lang, '    Node* tail = nullptr;', 'last node of the merged list'), 'mInit');
        add('    while (a != nullptr && b != nullptr) {', 'mLoop');
        add('        Node* pick = nullptr;');
        add(withComment(lang, `        if (a->data ${ord.keep} b->data) {`, 'ties take from a: stable'), 'mCmp');
        add('            pick = a;', 'mPickA');
        add('            a = a->next;', 'mPickA');
        emitLinks(lang, add, '            ', type.links.clearPrev?.({ node: 'a', maybeNull: true, detach: 'pick' }) ?? [], { keys: { clearPrev: 'mPrevA', detach: 'mDetachA' } });
        add('        } else {');
        add('            pick = b;', 'mPickB');
        add('            b = b->next;', 'mPickB');
        emitLinks(lang, add, '            ', type.links.clearPrev?.({ node: 'b', maybeNull: true, detach: 'pick' }) ?? [], { keys: { clearPrev: 'mPrevB', detach: 'mDetachB' } });
        add('        }');
      } else {
        add('def merge(a, b):');
        add(`    """Merges two sorted lists (${ord.word}) by relinking their nodes; returns the merged head."""`);
        add('    merged = None', 'mInit');
        add(withComment(lang, '    tail = None', 'last node of the merged list'), 'mInit');
        add('    while a is not None and b is not None:', 'mLoop');
        add(withComment(lang, `        if a.data ${ord.keep} b.data:`, 'ties take from a: stable'), 'mCmp');
        add('            pick = a', 'mPickA');
        add('            a = a.next', 'mPickA');
        emitLinks(lang, add, '            ', type.links.clearPrev?.({ node: 'a', maybeNull: true, detach: 'pick' }) ?? [], { keys: { clearPrev: 'mPrevA', detach: 'mDetachA' } });
        add('        else:');
        add('            pick = b', 'mPickB');
        add('            b = b.next', 'mPickB');
        emitLinks(lang, add, '            ', type.links.clearPrev?.({ node: 'b', maybeNull: true, detach: 'pick' }) ?? [], { keys: { clearPrev: 'mPrevB', detach: 'mDetachB' } });
      }
      emitLinks(lang, add, '        ', [{
        branch: 'tail',
        ifNull: [{ role: 'merged', target: 'merged', value: 'pick' }],
        otherwise: type.links.linkTail({ tail: 'tail', node: 'pick' }),
      }], { keys: { merged: 'mFirst', tailNext: 'mLink', nodePrev: 'mLinkPrev' } });
      if (cpp) {
        add('        tail = pick;', 'mTail');
        add('    }');
        add(withComment(lang, '    Node* rest = (a != nullptr) ? a : b;', 'one list still has nodes'), 'mRestPick');
      } else {
        add('        tail = pick', 'mTail');
        add(withComment(lang, '    rest = a if a is not None else b', 'one list still has nodes'), 'mRestPick');
      }
      emitLinks(lang, add, '    ', type.links.linkTail({ tail: 'tail', node: 'rest' }), { keys: { tailNext: 'mRest', nodePrev: 'mRestPrev' } });
      add(cpp ? '    return merged;' : '    return merged', 'mReturn');
      if (cpp) add('}');
      add('');
      if (!cpp) add('');
      if (cpp) {
        add(`// Merge Sort (${ord.word}): split in half, sort both halves, merge them`);
        add('Node* mergeSort(Node* head) {');
        add('    if (head == nullptr || head->next == nullptr) {', 'base');
        add(withComment(lang, '        return head;', '0 or 1 node: already sorted'), 'baseReturn');
        add('    }');
        add(withComment(lang, '    Node* slow = head;', 'find the middle'), 'midInit');
        add('    Node* fast = head->next;', 'midInit');
        add('    while (fast != nullptr && fast->next != nullptr) {', 'midLoop');
        add('        slow = slow->next;', 'midStep');
        add('        fast = fast->next->next;', 'midStep');
        add('    }');
        add(withComment(lang, '    Node* right = slow->next;', 'second half'), 'splitRight');
      } else {
        add('def merge_sort(head):');
        add(`    """Merge Sort (${ord.word}): split in half, sort both halves, merge them."""`);
        add('    if head is None or head.next is None:', 'base');
        add(withComment(lang, '        return head', '0 or 1 node: already sorted'), 'baseReturn');
        add(withComment(lang, '    slow = head', 'find the middle'), 'midInit');
        add('    fast = head.next', 'midInit');
        add('    while fast is not None and fast.next is not None:', 'midLoop');
        add('        slow = slow.next', 'midStep');
        add('        fast = fast.next.next', 'midStep');
        add(withComment(lang, '    right = slow.next', 'second half'), 'splitRight');
      }
      emitLinks(lang, add, '    ', type.links.terminate({ node: 'slow' }), { keys: { next: 'split' }, comments: { next: 'cut the list in two' } });
      emitLinks(lang, add, '    ', type.links.clearPrev?.({ node: 'right' }) ?? [], { keys: { clearPrev: 'splitPrev' } });
      if (cpp) {
        add('    Node* left = mergeSort(head);', 'recurseLeft');
        add('    right = mergeSort(right);', 'recurseRight');
        add('    return merge(left, right);', 'mergeCall');
        add('}');
      } else {
        add('    left = merge_sort(head)', 'recurseLeft');
        add('    right = merge_sort(right)', 'recurseRight');
        add('    return merge(left, right)', 'mergeCall');
      }
    },
    main: type.keepsTail ? mainFindingTail(lang, type) : sortMain('mergeSort', 'merge_sort')(lang),
  });
}

/* main for a list with a tail: sort, then walk once to the new last node. */
function mainFindingTail(lang, type) {
  const L = LANG[lang];
  const cpp = lang === 'cpp';
  return (add, ind) => {
    add(`${ind}${cpp ? 'head = mergeSort(head);' : 'head = merge_sort(head)'}`, 'call');
    add(`${ind}${L.stmt('tail = head')}`, 'findTail');
    const cond = `${L.notNull('tail')} ${cpp ? '&&' : 'and'} ${L.notNull(L.field('tail', 'next'))}`;
    add(withComment(lang, cpp ? `${ind}while (${cond}) {` : `${ind}while ${cond}:`, 'walk to the new last node'), 'findLoop');
    add(`${ind}    ${L.stmt(`tail = ${L.field('tail', 'next')}`)}`, 'findStep');
    if (cpp) add(`${ind}}`);
    add(`${ind}${printCall(lang, type)}`, 'print');
  };
}
