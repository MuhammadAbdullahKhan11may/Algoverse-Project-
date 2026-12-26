import { createRecorder, fmt, plural, rangeText, relation, symbol } from './common.js';

/*
 * Quick Sort with Lomuto partitioning (last element is the pivot), as in the code:
 *
 *   quickSort(low, high):
 *     if low < high:                          'callCheck'
 *       p = partition(low, high)              'partitionCall'
 *       quickSort(low, p - 1)                 'recurseLeft'
 *       quickSort(p + 1, high)                'recurseRight'
 *
 *   partition(low, high):
 *     pivot = arr[high]                       'pivot'
 *     i = low - 1                             'initI'
 *     for j in low .. high-1:                 'forJ'
 *       if arr[j] <= pivot:                   'compare'   (descending: >=)
 *         i += 1                              'incI'
 *         swap(arr[i], arr[j])                'swap'
 *     swap(arr[i + 1], arr[high])             'swapPivot'
 *     return i + 1                            'returnP'
 *
 * Every swap() the code executes is counted, including the swap of an element
 * with itself that Lomuto performs when i == j.
 */
export function generateQuickStates(values, order = 'asc') {
  const r = createRecorder({ algorithm: 'quick', label: 'Quick Sort', values, order });
  const { n, items, counts } = r;
  if (!n) return [];

  const asc = order === 'asc';
  const op = asc ? '<=' : '>=';
  const leftWord = asc ? 'smaller than or equal to' : 'greater than or equal to';
  const rightWord = asc ? 'greater than' : 'smaller than';
  const v = (k) => items[k].v;

  const final = new Set();
  let range = null; // { low, high } being partitioned
  let pivot = null;
  let i = null;
  let j = null;
  let placed = null; // final index of the pivot, once it has been placed
  let decided = false; // the element at j has already been classified (swap step)
  const pending = []; // ranges waiting for their recursive call (top = next)
  let vars = [];

  const cells = ({ compare = null, swap = [] } = {}) => items.map((_, k) => {
    if (swap.includes(k)) return 'swapping';
    if (final.has(k)) return 'sorted';
    if (!range) return 'default';
    if (k < range.low || k > range.high) return 'inactive';
    if (k === compare) return 'comparing';
    if (pivot != null && placed == null && k === range.high) return 'selected';
    return 'active';
  });
  const bands = () => items.map((_, k) => {
    if (final.has(k)) return 'sorted';
    if (!range || pivot == null || k < range.low || k > range.high) return '';
    if (placed != null) return k < placed ? 'left' : 'right';
    if (k === range.high) return 'pivot';
    if (k <= i) return 'left';
    if (j != null && (k < j || (decided && k === j))) return 'right';
    return 'unknown';
  });
  const pointers = () => {
    const list = [];
    if (i != null && range && i >= range.low) list.push({ id: 'i', label: 'i', index: i });
    if (j != null) list.push({ id: 'j', label: 'j', index: j });
    return list;
  };
  const view = () => ({
    range,
    pivot,
    i,
    j,
    pending: pending.filter((p) => p.low <= p.high).map((p) => ({ ...p })),
  });
  const setVars = () => {
    vars = [
      { label: 'low', value: range ? range.low : '—' },
      { label: 'high', value: range ? range.high : '—' },
      { label: 'pivot', value: pivot ?? '—' },
      { label: 'i', value: i ?? '—' },
      { label: 'j', value: j ?? '—' },
    ];
  };
  const push = (f) => {
    setVars();
    return r.push({ cells: cells(f.cellOpts), bands: bands(), pointers: pointers(), view: view(), vars, ...f });
  };

  push({
    phase: 'ready',
    title: 'Ready to Sort',
    explanation:
      `Quick Sort will arrange ${plural(n, 'element')} in ${r.orderWord} order. ` +
      `It picks the last element of a range as the pivot and partitions the range: values ${leftWord} the pivot are moved to its left and the others stay on its right. ` +
      'The pivot then sits in its final position, and the same process is applied recursively to the left and right parts. Press Play or Next Step to begin.',
    summary: `Sort ${fmt(values)}`,
    line: 'call',
    related: ['array', 'size'],
    operation: 'Not started',
    next: n > 1 ? 'Partition the whole array' : 'Check low < high',
  });

  const partition = (low, high) => {
    range = { low, high };
    pivot = v(high);
    i = low - 1;
    j = null;
    placed = null;
    counts.pivots += 1;
    push({
      phase: 'pivot',
      title: `Choose Pivot ${pivot}`,
      explanation:
        `quickSort(${low}, ${high}) works on ${fmt(items.slice(low, high + 1).map((x) => x.v))}. low < high, so the range is partitioned. ` +
        `With Lomuto partitioning the last element, arr[${high}] = ${pivot}, is the pivot. ` +
        `i = ${low - 1} marks the end of the left partition (values ${leftWord} the pivot), which is empty so far; j will scan ${rangeText(low, high - 1)}.`,
      summary: `Pivot = arr[${high}] = ${pivot}`,
      banner: { kind: 'text', text: `Pivot ${pivot}: move every value ${leftWord} ${pivot} to the left of the range ${rangeText(low, high)}.` },
      line: 'pivot',
      related: ['callCheck', 'partitionCall', 'initI'],
      operation: 'Select the pivot',
      indexes: `${low}–${high}`,
      next: low < high ? `Compare arr[${low}] with the pivot` : 'Place the pivot',
    });

    for (let jj = low; jj < high; jj += 1) {
      j = jj;
      const x = v(j);
      const goesLeft = asc ? x <= pivot : x >= pivot;
      counts.comparisons += 1;
      push({
        phase: 'compare',
        title: `Compare ${x} with Pivot ${pivot}`,
        explanation: goesLeft
          ? `The pivot is ${pivot}. The current element is ${x}, which is ${relation(x, pivot)} the pivot, so it belongs in the left partition: i will move forward and ${x} will be swapped into place.`
          : `The pivot is ${pivot}. The current element is ${x}, which is ${rightWord} the pivot, so it remains on the right side. No swap; j moves on.`,
        summary: `${x} ${symbol(x, pivot)} pivot ${pivot} → ${goesLeft ? 'left' : 'right'}`,
        cellOpts: { compare: j },
        banner: {
          kind: 'compare',
          left: { label: `arr[${j}]`, value: x },
          op: symbol(x, pivot),
          right: { label: 'pivot', value: pivot },
          verdict: goesLeft ? 'Belongs left → swap in' : 'Stays on the right',
          tone: goesLeft ? 'swap' : 'keep',
        },
        comparison: { code: `arr[j] ${op} pivot`, text: `${x} ${op} ${pivot}`, result: goesLeft },
        line: 'compare',
        related: ['forJ'],
        operation: 'Compare with the pivot',
        indexes: `${j}`,
        next: goesLeft ? `i = ${i + 1}, swap arr[${i + 1}] and arr[${j}]` : jj + 1 < high ? `Compare arr[${jj + 1}]` : 'Place the pivot',
      });

      if (goesLeft) {
        i += 1;
        const a = v(i);
        r.swap(i, j);
        counts.swaps += 1;
        const same = i === j;
        decided = true;
        push({
          phase: 'swap',
          title: same ? `${x} Stays in Place` : `Swap ${a} and ${x}`,
          explanation: same
            ? `i moves to ${i}. i and j both point to index ${i}, so swap(arr[${i}], arr[${j}]) exchanges ${x} with itself: the array does not change, and ${x} is now part of the left partition (${rangeText(low, i)}).`
            : `i moves to ${i}. swap(arr[${i}], arr[${j}]) exchanges ${a} and ${x}: ${x} joins the left partition (${rangeText(low, i)}), and ${a}, which is ${rightWord} the pivot, moves to index ${j}, still on the right side.`,
          summary: same ? `i = ${i}: swap with itself` : `i = ${i}: swap ${a} ⇄ ${x}`,
          cellOpts: { swap: same ? [i] : [i, j] },
          banner: same
            ? { kind: 'text', text: `i = j = ${i}: ${x} is swapped with itself, so nothing moves.` }
            : { kind: 'swap', left: { label: `arr[${i}]`, value: x }, right: { label: `arr[${j}]`, value: a }, verdict: `${x} joins the left part`, tone: 'swap' },
          line: 'swap',
          related: ['incI'],
          operation: 'Move into the left partition',
          indexes: `${i} and ${j}`,
          action: { label: 'Swap', value: `arr[${i}] ⇄ arr[${j}]${same ? ' (same index)' : ` (${a} ⇄ ${x})`}` },
          next: jj + 1 < high ? `Compare arr[${jj + 1}]` : 'Place the pivot',
        });
        decided = false;
      }
    }

    j = null;
    const p = i + 1;
    const displaced = v(p);
    r.swap(p, high);
    counts.swaps += 1;
    counts.partitions += 1;
    final.add(p);
    placed = p;
    const leftPart = items.slice(low, p).map((x) => x.v);
    const rightPart = items.slice(p + 1, high + 1).map((x) => x.v);
    push({
      phase: 'placePivot',
      title: `Place Pivot ${pivot} at Index ${p}`,
      explanation:
        `The scan is complete. swap(arr[${p}], arr[${high}]) puts the pivot ${pivot} right after the left partition, at index ${p}` +
        (p === high ? ' (it is already there, so it is swapped with itself)' : `; ${displaced} moves to index ${high}`) +
        `. Every value before it (${leftPart.length ? fmt(leftPart) : 'none'}) is ${leftWord} ${pivot} and every value after it (${rightPart.length ? fmt(rightPart) : 'none'}) is ${rightWord} ${pivot}, ` +
        `so ${pivot} is in its final sorted position and will never move again. partition returns ${p}.`,
      summary: `Pivot ${pivot} fixed at index ${p}`,
      cellOpts: { swap: p === high ? [p] : [p, high] },
      banner: p === high
        ? { kind: 'text', tone: 'done', text: `Pivot ${pivot} is already at index ${p}: its final position.` }
        : { kind: 'swap', left: { label: `arr[${p}]`, value: pivot }, right: { label: `arr[${high}]`, value: displaced }, verdict: `Pivot ${pivot} is final`, tone: 'done' },
      line: 'swapPivot',
      related: ['returnP'],
      operation: 'Place the pivot',
      indexes: `${p} and ${high}`,
      action: { label: 'Swap', value: `arr[${p}] ⇄ arr[${high}]${p === high ? ' (same index)' : ` (${displaced} ⇄ ${pivot})`}` },
      next: low <= p - 1 ? `Sort the left part, ${rangeText(low, p - 1)}` : high >= p + 1 ? `Sort the right part, ${rangeText(p + 1, high)}` : 'Return',
    });
    return p;
  };

  const quickSort = (low, high) => {
    if (low < high) {
      const p = partition(low, high);
      pending.push({ low: p + 1, high }); // waits while the left part is sorted
      quickSort(low, p - 1);
      pending.pop();
      quickSort(p + 1, high);
    } else if (low === high) {
      range = { low, high };
      pivot = null;
      placed = null;
      i = null;
      j = null;
      final.add(low);
      push({
        phase: 'single',
        title: `Single Element ${v(low)}`,
        explanation:
          `quickSort(${low}, ${high}) has one element, ${v(low)}. low < high is false, so there is nothing to partition: ` +
          `${v(low)} is already in its final position.`,
        summary: `[${v(low)}] needs no partitioning`,
        banner: { kind: 'text', tone: 'done', text: `quickSort(${low}, ${high}): one element, already in place.` },
        line: 'callCheck',
        related: [],
        operation: 'Base case (one element)',
        indexes: `${low}`,
        next: pending.length ? 'Return to the pending partition' : 'Print the array',
      });
    }
    // low > high: an empty range; the call returns at once and changes nothing.
  };

  quickSort(0, n - 1);
  placed = null;
  range = null;
  pivot = null;
  i = null;
  j = null;
  setVars();
  r.complete({
    text: n > 1
      ? `Quick Sort selected ${plural(counts.pivots, 'pivot')} and completed ${plural(counts.partitions, 'partition')}, using ${plural(counts.comparisons, 'comparison')} and ${plural(counts.swaps, 'swap')}.`
      : 'A one-element array needs no partitioning.',
    vars,
    view: view(),
  });
  return r.finish();
}
