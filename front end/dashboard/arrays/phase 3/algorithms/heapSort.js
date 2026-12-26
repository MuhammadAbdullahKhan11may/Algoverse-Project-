import { createRecorder, fmt, plural, rangeText, relation, symbol } from './common.js';

/*
 * Heap Sort with an iterative heapify, as in the C++ / Python code (ascending
 * builds a max heap; descending a min heap and uses `smallest` for `largest`):
 *
 *   heapify(n, i):
 *     while true:
 *       largest = i                            'assume'
 *       left = 2i + 1, right = 2i + 2          'children'
 *       if left < n and arr[left] > arr[largest]: largest = left     'cmpLeft' / 'setLeft'
 *       if right < n and arr[right] > arr[largest]: largest = right  'cmpRight' / 'setRight'
 *       if largest == i: break                 'checkLargest' / 'stop'
 *       swap(arr[i], arr[largest])             'swapHeap'
 *       i = largest                            'descend'
 *
 *   for i = n/2 - 1 down to 0: heapify(n, i)   'buildLoop' / 'buildCall'
 *   for i = n - 1 down to 1:                   'extractLoop'
 *     swap(arr[0], arr[i])                     'extractSwap'
 *     heapify(i, 0)                            'extractHeapify'
 *
 * Heapify operations count heapify calls (one per parent while building, one
 * per extraction); one call can sift a value down several levels. When a value
 * moves down onto a leaf, the next loop iteration only finds that it has no
 * children and stops; that is described in the swap step instead of a step of its own.
 */
export function generateHeapStates(values, order = 'asc') {
  const r = createRecorder({ algorithm: 'heap', label: 'Heap Sort', values, order });
  const { n, items, counts } = r;
  if (!n) return [];

  const asc = order === 'asc';
  const heapName = asc ? 'max heap' : 'min heap';
  const Heap = asc ? 'Max Heap' : 'Min Heap';
  const big = asc ? 'largest' : 'smallest';
  const bigger = asc ? 'larger' : 'smaller';
  const rule = asc ? '≥' : '≤';
  const op = asc ? '>' : '<';
  const best = asc ? 'largest' : 'smallest';
  const v = (k) => items[k].v;

  let size = n; // active heap: indexes 0 .. size-1
  let stage = 'ready';
  let parent = null;
  let left = null;
  let right = null;
  let winner = null; // current `largest` / `smallest`

  const cells = ({ compare = [], swap = [] } = {}) => items.map((_, k) => {
    if (swap.includes(k)) return 'swapping';
    if (k >= size) return 'sorted';
    if (compare.includes(k)) return 'comparing';
    if (k === winner) return 'selected';
    return stage === 'ready' ? 'default' : 'active';
  });
  const bands = () => items.map((_, k) => (k >= size ? 'sorted' : 'heap'));
  const pointers = () => {
    const list = [];
    if (parent != null) list.push({ id: 'i', label: 'i', index: parent });
    if (left != null && left < size) list.push({ id: 'l', label: 'L', index: left });
    if (right != null && right < size) list.push({ id: 'r', label: 'R', index: right });
    return list;
  };
  const vars = () => [
    { label: 'heap size', value: size },
    { label: 'i', value: parent ?? '—' },
    { label: 'left', value: left ?? '—' },
    { label: 'right', value: right ?? '—' },
    { label: best, value: winner ?? '—' },
  ];
  const view = () => ({ size, stage, parent, left, right, winner });
  const push = (f) => r.push({ cells: cells(f.cellOpts), bands: bands(), pointers: pointers(), view: view(), vars: vars(), ...f });
  const clearFocus = () => { parent = null; left = null; right = null; winner = null; };

  push({
    phase: 'ready',
    title: 'Ready to Sort',
    explanation:
      `Heap Sort will arrange ${plural(n, 'element')} in ${r.orderWord} order. It treats the array as a binary tree: ` +
      'the children of index i are at 2i + 1 and 2i + 2, and its parent is at ⌊(i − 1) / 2⌋. ' +
      `First it builds a ${heapName}, where every parent is ${rule} its children, so the ${big} value is at the root. ` +
      'Then it repeatedly swaps the root to the end of the heap and shrinks the heap by one. Press Play or Next Step to begin.',
    summary: `Sort ${fmt(values)}`,
    line: 'call',
    related: ['array', 'size'],
    operation: 'Not started',
    next: n > 1 ? `Build a ${heapName}` : 'Check the loops',
  });

  /* Records the steps of one heapify(sz, i) call; `continued` marks a later loop iteration. */
  const heapify = (sz, i, continued = false) => {
    if (!continued) counts.heapifies += 1;
    parent = i;
    winner = i;
    left = 2 * i + 1;
    right = 2 * i + 2;
    const hasL = left < sz;
    const hasR = right < sz;
    if (!hasL && continued) return; // moved onto a leaf: described by the swap step

    const children = hasL
      ? hasR
        ? `: the left child is ${v(left)} and the right child is ${v(right)}.`
        : `: only the left child, ${v(left)}, is inside the heap (index ${right} is not, because the heap size is ${sz}).`
      : `, but both are outside the heap (size ${sz}), so index ${i} is a leaf and already a valid heap: largest == i, so the loop stops.`;
    push({
      phase: 'heapify',
      title: continued ? `Continue at Index ${i}` : `Heapify at Index ${i}`,
      explanation:
        (continued
          ? `The loop continues one level down, at index ${i} (value ${v(i)}), to check the subtree the value moved into. `
          : `heapify(arr, ${sz}, ${i}) checks the subtree rooted at index ${i} (value ${v(i)}). `) +
        `Its children would be at 2·${i} + 1 = ${left} and 2·${i} + 2 = ${right}${children}` +
        (hasL ? ` ${best} starts as the parent itself, index ${i}.` : ''),
      summary: `heapify(size ${sz}, i = ${i})`,
      banner: { kind: 'text', text: hasL ? `Is ${v(i)} ${rule} its children? Parent i = ${i}, left = ${left}${hasR ? `, right = ${right}` : ''}.` : `Index ${i} has no children in the heap.` },
      line: 'assume',
      related: hasL ? ['children'] : ['children', 'checkLargest', 'stop'],
      operation: 'Heapify',
      indexes: hasL ? `${i} (children ${left}${hasR ? `, ${right}` : ''})` : `${i}`,
      next: hasL ? `Compare the left child ${v(left)} with ${v(i)}` : 'Return',
    });
    if (!hasL) return;

    const compareChild = (child, side) => {
      const a = v(child);
      const prev = winner;
      const b = v(prev);
      const wins = asc ? a > b : a < b;
      counts.comparisons += 1;
      if (wins) winner = child;
      const Side = side === 'left' ? 'Left' : 'Right';
      const nextText = side === 'left' && hasR ? `Compare the right child ${v(right)}` : winner !== i ? `Swap the parent with the ${bigger} child` : 'Return (heap rule holds)';
      push({
        phase: 'heapCompare',
        title: `Compare ${Side} Child ${a}`,
        explanation: wins
          ? `The ${side} child ${a} (index ${child}) is ${relation(a, b)} the current ${best}, ${b} (index ${prev}), so ${best} = ${child}.`
          : `The ${side} child ${a} (index ${child}) is ${relation(a, b)} the current ${best}, ${b} (index ${prev}), so ${best} stays ${prev}.`,
        summary: `${side} ${a} ${symbol(a, b)} ${b} → ${best} = ${winner}`,
        cellOpts: { compare: [child, prev] },
        banner: {
          kind: 'compare',
          left: { label: `${side} arr[${child}]`, value: a },
          op: symbol(a, b),
          right: { label: `${best} arr[${prev}]`, value: b },
          verdict: wins ? `${asc ? 'Larger' : 'Smaller'} → ${best} = ${child}` : `Not ${bigger} → keep ${prev}`,
          tone: wins ? 'swap' : 'keep',
        },
        comparison: { code: `arr[${side}] ${op} arr[${best}]`, text: `${a} ${op} ${b}`, result: wins },
        line: wins ? (side === 'left' ? 'setLeft' : 'setRight') : side === 'left' ? 'cmpLeft' : 'cmpRight',
        related: wins ? [side === 'left' ? 'cmpLeft' : 'cmpRight'] : [],
        operation: `Compare the ${side} child`,
        indexes: `${child} and ${prev}`,
        next: nextText,
      });
    };

    compareChild(left, 'left');
    if (hasR) compareChild(right, 'right');

    if (winner !== i) {
      const pv = v(i);
      const cv = v(winner);
      const to = winner;
      r.swap(i, to);
      counts.swaps += 1;
      const leafBelow = 2 * to + 1 >= sz;
      push({
        phase: 'heapSwap',
        title: `Swap ${pv} and ${cv}`,
        explanation:
          `The ${bigger} child ${cv} is ${relation(cv, pv)} its parent ${pv}, which breaks the ${heapName} rule. ` +
          `They are swapped: ${cv} moves up to index ${i} and ${pv} moves down to index ${to}. Then i = ${to}, so the loop checks ${pv}'s new subtree` +
          (leafBelow ? `; index ${to} has no children inside the heap, so the loop stops there.` : '.'),
        summary: `Swap ${pv} ⇄ ${cv}`,
        cellOpts: { swap: [i, to] },
        banner: { kind: 'swap', left: { label: `arr[${i}]`, value: cv }, right: { label: `arr[${to}]`, value: pv }, verdict: `${cv} moves up`, tone: 'swap' },
        line: 'swapHeap',
        related: ['checkLargest', 'descend'],
        operation: 'Swap parent and child',
        indexes: `${i} and ${to}`,
        action: { label: 'Swap', value: `arr[${i}] ⇄ arr[${to}] (${pv} ⇄ ${cv})` },
        next: leafBelow ? 'Return' : `Continue at index ${to}`,
      });
      heapify(sz, to, true);
    } else {
      push({
        phase: 'heapOk',
        title: 'Heap Rule Holds',
        explanation:
          `${best} is still ${i}: the parent ${v(i)} is ${rule} its ${hasR ? 'children' : 'child'}, so this subtree already satisfies the ${heapName} property. ${best} == i, so break ends the loop and heapify returns.`,
        summary: `${v(i)} ${rule} children → done`,
        banner: { kind: 'text', tone: 'done', text: `${v(i)} is ${rule} its ${hasR ? 'children' : 'child'}: nothing to fix.` },
        line: 'checkLargest',
        related: ['stop'],
        operation: 'Heap property holds',
        indexes: `${i}`,
        next: 'Return',
      });
    }
  };

  if (n === 1) {
    stage = 'done';
    push({
      phase: 'build',
      title: 'Only One Element',
      explanation:
        'The build loop starts at n / 2 - 1 = -1, so it does not run, and the extraction loop runs while i > 0, which is false for i = 0. A single element is already a heap and already sorted.',
      summary: 'Loops do not run (n = 1)',
      banner: { kind: 'text', text: 'One element is always sorted.' },
      line: 'buildLoop',
      operation: 'Nothing to do',
      next: 'Print the array',
    });
  } else {
    stage = 'build';
    const lastParent = Math.floor(n / 2) - 1;
    push({
      phase: 'build',
      title: `Build a ${Heap}`,
      explanation:
        `Phase 1: turn the array into a ${heapName}. Leaves (${rangeText(lastParent + 1, n - 1)}) have no children, so each is already a heap of one element. ` +
        `heapify is applied to every parent, from the last one (index ⌊${n} / 2⌋ − 1 = ${lastParent}) back to the root, so each subtree is fixed before its parent is checked.`,
      summary: `Build the ${heapName}`,
      banner: { kind: 'text', text: `Build a ${heapName}: heapify indexes ${lastParent} down to 0.` },
      line: 'buildLoop',
      operation: `Start building the ${heapName}`,
      indexes: `${lastParent} … 0`,
      next: `Heapify at index ${lastParent}`,
    });
    for (let i = lastParent; i >= 0; i -= 1) heapify(n, i);

    clearFocus();
    stage = 'extract';
    push({
      phase: 'built',
      title: `${Heap} Built`,
      explanation:
        `Every parent is now ${rule} its children, so the root, arr[0] = ${v(0)}, is the ${big} value. ` +
        'Phase 2: repeatedly move the root to the end of the heap, shrink the heap by one, and heapify the new root.',
      summary: `${heapName} ready: root ${v(0)}`,
      banner: { kind: 'text', tone: 'done', text: `${Heap} ready: the root ${v(0)} is the ${big} value.` },
      line: 'extractLoop',
      related: ['buildLoop'],
      operation: `${Heap} complete`,
      next: `Move ${v(0)} to index ${n - 1}`,
    });

    for (let end = n - 1; end > 0; end -= 1) {
      clearFocus();
      const root = v(0);
      const last = v(end);
      r.swap(0, end);
      counts.swaps += 1;
      counts.extractions += 1;
      size = end;
      push({
        phase: 'extract',
        title: `Move ${root} to Index ${end}`,
        explanation:
          `The root contains the ${big} value in the ${heapName}, ${root}. It is exchanged with the final element in the active heap, arr[${end}] = ${last}. ` +
          `${root} is now in its final sorted position at index ${end}, and the heap shrinks to ${plural(end, 'element')} (${rangeText(0, end - 1)}).` +
          (end > 1 ? ` ${last} is now at the root and may break the heap rule, so heapify(arr, ${end}, 0) restores it.` : ' The heap now holds a single element, which is also in place.'),
        summary: `Extract ${root} → index ${end}`,
        cellOpts: { swap: [0, end] },
        banner: { kind: 'swap', left: { label: 'arr[0]', value: last }, right: { label: `arr[${end}]`, value: root }, verdict: `${root} is final`, tone: 'done' },
        line: 'extractSwap',
        related: ['extractLoop', 'extractHeapify'],
        operation: 'Extract the root',
        indexes: `0 and ${end}`,
        action: { label: 'Swap', value: `arr[0] ⇄ arr[${end}] (${root} ⇄ ${last})` },
        next: `Heapify the root (heap size ${end})`,
      });
      heapify(end, 0);
    }
    stage = 'done';
  }

  clearFocus();
  size = 0;
  r.complete({
    text: n > 1
      ? `Heap Sort built the ${heapName} and performed ${plural(counts.extractions, 'extraction')}, with ${plural(counts.heapifies, 'heapify call')}, ${plural(counts.comparisons, 'comparison')} and ${plural(counts.swaps, 'swap')}.`
      : 'A one-element array is already a heap and already sorted.',
    vars: vars(),
    view: view(),
  });
  return r.finish();
}
