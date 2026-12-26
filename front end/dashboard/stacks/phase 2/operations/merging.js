/*
 * Merge sort on the nodes themselves. The list is taken out of the stack, cut in two by
 * setting one next to null, both halves are sorted the same way, and merge relinks their
 * nodes into one list. No value is copied and no list node is created or freed.
 *
 * From the first line until the last, the nodes are in temporary lists and s is empty, so
 * those states are pending. Each temporary list is a proper linked stack of its own.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { LinkedRun, nodeText, plural, topText, watchCondition } from './LinkedRun.js';
import { chain } from '../stackLinkedList.js';

const OP = { asc: '>=', desc: '<=' };
const before = { asc: (a, b) => a >= b, desc: (a, b) => a <= b };
const valuesOf = (nodes) => nodes.map((n) => n.data.value).join(', ');

export function mergeStates(values, _params, order) {
  const label = 'Merge Sort';
  const n = values.length;
  let names = {}; // node variables of the running function, for the variables row
  let cmp = null;
  const first = order === 'asc' ? 'larger' : 'smaller';
  const run = new LinkedRun(values, { operation: 'sorting', variant: 'merge', order, codeCaption: `${label}, ${order === 'asc' ? 'ascending' : 'descending'}` }, (r, f) => {
    const list = Object.entries(names).map(([k, v]) => ({ label: k, value: typeof v === 'string' ? v : nodeText(v) }));
    return { vars: [{ label: 'top', value: topText(r.main) }, ...(list.length ? list : [{ label: 'head', value: '—' }])], watch: [...(list.length ? list : [{ label: 'top', value: topText(r.main) }]), watchCondition(f.cond ?? cmp)] };
  });
  const s = run.main;
  Object.assign(run.counters, { splits: 0, merges: 0, links: 0 });
  // The pointers drawn in the diagram are the node variables; "dummy" has no box there.
  const point = (vars) => { names = vars; run.pointers = Object.fromEntries(Object.entries(vars).filter(([, v]) => v && typeof v !== 'string')); };
  const setNext = (node, next) => { node.next = next; run.count('links'); };

  run.step({
    line: 'build',
    title: label,
    summary: 'Ready',
    explanation: `The list is cut in two until every part has one node, then the parts are merged by relinking nodes. No auxiliary stack and no array are needed. ${order === 'asc' ? 'Ascending: the smallest value ends at the bottom and the largest on top.' : 'Descending: the largest value ends at the bottom and the smallest on top.'}`,
    facts: [{ label: 'Nodes', value: n }, { label: 'Order', value: order === 'asc' ? 'ascending' : 'descending' }],
  });

  const head = s.top;
  s.top = null;
  run.runs = n ? [{ at: 0, nodes: chain(head) }] : [];
  point({ head });
  run.step({
    line: 'detach',
    relatedLines: ['call'],
    title: 'Take the list out of the stack',
    summary: 'head = top, top = null',
    explanation: n
      ? `head now points to the first node (${head.data.value}) and the stack is empty. While the links are being changed, nobody can reach a half-sorted list through top.`
      : 'The stack is empty, so head is null.',
    facts: [{ label: 'head', value: nodeText(head) }, { label: 'top', value: 'null' }],
  });

  const sorted = mergeSort(run.runs[0] ?? { at: 0, nodes: [] });

  s.top = sorted;
  run.runs = null;
  point({});
  s.snapshot().items.forEach((el) => { run.status[el.id] = 'partial'; });
  run.step({
    line: 'attach',
    title: 'Put the sorted list back',
    summary: `top = ${n ? nodeText(s.top) : 'null'}`,
    explanation: n ? `top points to the first node of the sorted list (${s.top.data.value}). The nodes are on the stack again.` : 'top stays null.',
    facts: [{ label: 'top', value: topText(s) }],
  });

  s.snapshot().items.forEach((el) => { run.status[el.id] = 'sorted'; });
  run.output = run.printed();
  const c = run.counters;
  run.step({
    line: 'print',
    phase: 'complete',
    title: `${label} complete`,
    summary: 'Stack sorted',
    explanation: `The same ${plural(n, 'node')} ${n === 1 ? 'is' : 'are'} on the stack again, linked in order. It took ${plural(c.comparisons, 'comparison')} and ${plural(c.links, 'link write')}. No node was created or freed.`,
    facts: [{ label: 'Comparisons', value: c.comparisons }, { label: 'Splits / merges', value: `${c.splits} / ${c.merges}` }, { label: 'Links written', value: c.links }, { label: 'New nodes', value: 0 }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();

  /* Sorts one sub-list in place in run.runs and returns its first node. */
  function mergeSort(part) {
    const head = part.nodes[0] ?? null;
    if (head === null || head.next === null) {
      point({ head });
      if (head) run.status[head.data.id] = 'partial';
      run.step({
        line: 'base', relatedLines: ['baseReturn'], cond: condition(head ? 'head->next == null' : 'head == null', true),
        title: head ? `${head.data.value} is sorted` : 'Nothing to sort', summary: head ? 'one node → return it' : 'head is null → return it',
        explanation: head ? `The part holds one node, ${head.data.value}. One node is always in order, so it is returned as it is.` : 'An empty list is already sorted.',
        status: head ? { [head.data.id]: 'current' } : {},
        facts: [{ label: 'Nodes in this part', value: part.nodes.length }],
      });
      return head;
    }

    // Split: slow moves one node at a time, fast two
    let slow = head;
    let fast = head.next;
    const size = part.nodes.length;
    const look = () => { point({ head, slow, fast }); run.pointers = { slow, ...(fast && { fast }) }; };
    look();
    const marks = () => ({ [slow.data.id]: 'selected', ...(fast && { [fast.data.id]: 'moving' }) });
    run.step({
      line: 'slowInit', title: `Split ${plural(size, 'node')}`, summary: `slow → ${slow.data.value}, fast → ${fast.data.value}`,
      explanation: `This part is ${valuesOf(part.nodes)} (from its top). slow starts at its first node and fast at the second. fast moves twice as far, so slow stops in the middle.`,
      status: marks(),
      facts: [{ label: 'slow', value: nodeText(slow) }, { label: 'fast', value: nodeText(fast) }],
    });
    while (fast !== null && fast.next !== null) {
      slow = slow.next;
      fast = fast.next.next;
      look();
      run.step({
        line: 'walk', relatedLines: ['walkLoop'], cond: condition('fast != null && fast->next != null', true),
        title: 'Move slow by one and fast by two', summary: `slow ${nodeText(slow)}, fast ${fast ? nodeText(fast) : '= null'}`,
        explanation: `slow is at ${slow.data.value}. ${fast === null || fast.next === null ? `fast ${fast ? 'is at the last node' : 'ran past the end'}, so slow marks the end of the upper half.` : `fast is at ${fast.data.value} and can still move.`}`,
        status: marks(),
        facts: [{ label: 'slow', value: nodeText(slow) }, { label: 'fast', value: nodeText(fast) }],
      });
    }
    const half = slow.next;
    setNext(slow, null);
    run.count('splits');
    const k = part.nodes.indexOf(slow) + 1;
    const upper = { at: part.at, nodes: part.nodes.slice(0, k) };
    const lower = { at: part.at + k, nodes: part.nodes.slice(k) };
    run.runs.splice(run.runs.indexOf(part), 1, upper, lower);
    point({ head, half });
    run.step({
      line: 'cut', title: `Cut below ${slow.data.value}`, summary: `half → ${half.data.value}, slow->next = null`,
      explanation: `half keeps the address of ${half.data.value}, then the next pointer of ${slow.data.value} is set to null. The part is now two separate lists: ${valuesOf(upper.nodes)} and ${valuesOf(lower.nodes)}.`,
      facts: [{ label: 'Upper part', value: valuesOf(upper.nodes) }, { label: 'Lower part', value: valuesOf(lower.nodes) }],
    });

    const a = mergeSort(upper);
    // mergeSort replaced the runs it worked on, so look them up by their rows
    const b = mergeSort(lower);
    return merge(run.runs.find((r) => r.at === upper.at), run.runs.find((r) => r.at === lower.at), a, b);
  }

  /* Merges two sorted runs that lie directly below each other in the diagram. */
  function merge(runA, runB, headA, headB) {
    let a = headA;
    let b = headB;
    let tail = 'dummy';
    const at = runA.at;
    run.merged = { at, nodes: [] };
    const take = (part) => { const node = part.nodes.shift(); part.at += 1; run.merged.nodes.push(node); return node; };
    point({ a, b, tail });
    run.step({
      line: 'mergeInit', relatedLines: ['callMerge'], title: `Merge ${plural(runA.nodes.length, 'node')} with ${runB.nodes.length}`, summary: `a → ${a.data.value}, b → ${b.data.value}`,
      explanation: `Both lists are sorted: ${valuesOf(runA.nodes)} and ${valuesOf(runB.nodes)}. merge always takes the ${first} of their two top nodes. tail starts at a dummy node, so the first link needs no special case.`,
      facts: [{ label: 'a', value: nodeText(a) }, { label: 'b', value: nodeText(b) }],
    });
    while (a !== null && b !== null) {
      const useA = before[order](a.data.value, b.data.value);
      const cond = condition(`${a.data.value} ${OP[order]} ${b.data.value}`, useA);
      run.count('comparisons');
      cmp = cond;
      run.step({
        line: 'compare', relatedLines: ['mergeLoop'], cond, title: `Compare ${a.data.value} and ${b.data.value}`, summary: `${cond.text} is ${useA} → take ${useA ? 'a' : 'b'}`,
        explanation: useA ? `${a.data.value} is ${a.data.value === b.data.value ? 'equal to' : `${first} than`} ${b.data.value}, so the node of list a comes next.` : `${b.data.value} is ${first} than ${a.data.value}, so the node of list b comes next.`,
        status: { [a.data.id]: 'comparing', [b.data.id]: 'comparing' },
        banner: { kind: 'compare', op: useA ? (order === 'asc' ? '≥' : '≤') : (order === 'asc' ? '<' : '>'), tone: 'info', left: { label: 'a', value: a.data.value }, right: { label: 'b', value: b.data.value }, verdict: useA ? 'take a' : 'take b' },
        facts: [{ label: 'Comparison', value: `${cond.text} is ${useA}`, tone: cond.tone }],
      });
      const pick = take(useA ? runA : runB);
      const from = typeof tail === 'string' ? 'the dummy node' : tail.data.value;
      const same = typeof tail !== 'string' && tail.next === pick;
      if (typeof tail === 'string') run.count('links'); // dummy.next
      else setNext(tail, pick);
      if (useA) a = a.next; else b = b.next;
      tail = pick;
      point({ a, b, tail });
      run.step({
        line: useA ? 'takeA' : 'takeB', relatedLines: ['advance'], title: `Link ${pick.data.value} to the merged list`, summary: `tail->next = ${useA ? 'a' : 'b'} → ${pick.data.value}`,
        explanation: `The next pointer of ${from} ${same ? 'already led' : 'now leads'} to ${pick.data.value}. ${useA ? 'a' : 'b'} moves on to ${pick.next ? pick.next.data.value : 'null'} and tail to ${pick.data.value}.${pick.next ? ` ${pick.data.value} still points into its old list until the next link is written.` : ''}`,
        status: { [pick.data.id]: 'inserted' },
        facts: [{ label: 'Merged so far', value: valuesOf(run.merged.nodes) }],
      });
    }
    cmp = null;
    const [rest, part, name] = a !== null ? [a, runA, 'a'] : [b, runB, 'b'];
    const moved = part.nodes.length;
    const linked = tail.next === rest;
    setNext(tail, rest);
    while (part.nodes.length) take(part);
    point({ tail });
    run.step({
      line: 'rest', title: `Attach the rest of ${name}`, summary: `tail->next = ${name} → ${rest.data.value}`,
      explanation: `The other list is empty. The remaining ${plural(moved, 'node')} (${valuesOf(run.merged.nodes.slice(-moved))}) ${moved === 1 ? 'is' : 'are'} already in order, so one link attaches ${moved === 1 ? 'it' : 'them all'}${linked ? '; it was already in place' : ''}.`,
      facts: [{ label: 'Merged', value: valuesOf(run.merged.nodes) }],
    });

    const { nodes } = run.merged;
    run.runs = run.runs.filter((r) => r !== runA && r !== runB);
    run.runs.push({ at, nodes });
    run.runs.sort((x, y) => x.at - y.at);
    run.merged = null;
    run.count('merges');
    nodes.forEach((node) => { run.status[node.data.id] = 'partial'; });
    point({ head: nodes[0] });
    run.step({
      line: 'mergeReturn', title: `${plural(nodes.length, 'node')} merged`, summary: `return dummy.next → ${nodes[0].data.value}`,
      explanation: `merge returns the first node of the merged list, which is one sorted list now: ${valuesOf(nodes)}.`,
      facts: [{ label: 'Sorted part', value: valuesOf(nodes) }, { label: 'Merges so far', value: run.counters.merges }],
    });
    return nodes[0];
  }
}

export const MERGE_SORT_CLASS = (order) => ({
  cpp: [
    [`    // Sorts the stack: ${order === 'asc' ? 'largest on top, smallest at the bottom' : 'smallest on top, largest at the bottom'}`],
    ['    void sort() {'],
    ['        Node* head = top;', 'detach'],
    ['        top = nullptr;', 'detach'],
    ['        top = mergeSort(head);', 'attach'],
    ['    }'],
    [''],
    ['    static Node* mergeSort(Node* head) {'],
    ['        if (head == nullptr || head->next == nullptr) {', 'base'],
    ['            return head;  // 0 or 1 node: sorted', 'baseReturn'],
    ['        }'],
    ['        Node* slow = head;', 'slowInit'],
    ['        Node* fast = head->next;', 'slowInit'],
    ['        while (fast != nullptr && fast->next != nullptr) {', 'walkLoop'],
    ['            slow = slow->next;', 'walk'],
    ['            fast = fast->next->next;', 'walk'],
    ['        }'],
    ['        Node* half = slow->next;', 'cut'],
    ['        slow->next = nullptr;  // cut the list in two', 'cut'],
    ['        head = mergeSort(head);'],
    ['        half = mergeSort(half);'],
    ['        return merge(head, half);', 'callMerge'],
    ['    }'],
    [''],
    ['    // Relinks the nodes of two sorted lists into one'],
    ['    static Node* merge(Node* a, Node* b) {'],
    ['        Node dummy{0, nullptr};  // stands before the first node', 'mergeInit'],
    ['        Node* tail = &dummy;', 'mergeInit'],
    ['        while (a != nullptr && b != nullptr) {', 'mergeLoop'],
    [`            if (a->data ${OP[order]} b->data) {`, 'compare'],
    ['                tail->next = a;', 'takeA'],
    ['                a = a->next;', 'takeA'],
    ['            } else {'],
    ['                tail->next = b;', 'takeB'],
    ['                b = b->next;', 'takeB'],
    ['            }'],
    ['            tail = tail->next;', 'advance'],
    ['        }'],
    ['        tail->next = (a != nullptr) ? a : b;  // the rest', 'rest'],
    ['        return dummy.next;', 'mergeReturn'],
    ['    }'],
  ],
  python: [
    [`    # Sorts the stack: ${order === 'asc' ? 'largest on top, smallest at the bottom' : 'smallest on top, largest at the bottom'}`],
    ['    def sort(self):'],
    ['        head = self.top', 'detach'],
    ['        self.top = None', 'detach'],
    ['        self.top = self.merge_sort(head)', 'attach'],
    [''],
    ['    def merge_sort(self, head):'],
    ['        if head is None or head.next is None:', 'base'],
    ['            return head  # 0 or 1 node: sorted', 'baseReturn'],
    ['        slow = head', 'slowInit'],
    ['        fast = head.next', 'slowInit'],
    ['        while fast is not None and fast.next is not None:', 'walkLoop'],
    ['            slow = slow.next', 'walk'],
    ['            fast = fast.next.next', 'walk'],
    ['        half = slow.next', 'cut'],
    ['        slow.next = None  # cut the list in two', 'cut'],
    ['        head = self.merge_sort(head)'],
    ['        half = self.merge_sort(half)'],
    ['        return self.merge(head, half)', 'callMerge'],
    [''],
    ['    # Relinks the nodes of two sorted lists into one'],
    ['    def merge(self, a, b):'],
    ['        dummy = Node()  # stands before the first node', 'mergeInit'],
    ['        tail = dummy', 'mergeInit'],
    ['        while a is not None and b is not None:', 'mergeLoop'],
    [`            if a.data ${OP[order]} b.data:`, 'compare'],
    ['                tail.next = a', 'takeA'],
    ['                a = a.next', 'takeA'],
    ['            else:'],
    ['                tail.next = b', 'takeB'],
    ['                b = b.next', 'takeB'],
    ['            tail = tail.next', 'advance'],
    ['        tail.next = a if a is not None else b  # the rest', 'rest'],
    ['        return dummy.next', 'mergeReturn'],
  ],
});
